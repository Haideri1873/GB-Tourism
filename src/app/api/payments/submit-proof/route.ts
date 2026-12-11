import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createNotification, getClientIp, recordAuditLog } from "@/lib/auth";
import {
  ALLOWED_UPLOAD_MIME,
  checkRateLimit,
  sanitizeText,
  verifyFileMagicBytes,
} from "@/lib/security";

const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`pay-proof:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let referenceCode = "";
  let gateway = "";
  let senderAccount = "";
  let transactionId = "";
  let receiptFile: File | null = null;

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    referenceCode = sanitizeText(form.get("referenceCode"), 40);
    gateway = sanitizeText(form.get("gateway"), 40);
    senderAccount = sanitizeText(form.get("senderAccount"), 80);
    transactionId = sanitizeText(form.get("transactionId"), 100);
    const f = form.get("receipt");
    if (f instanceof File && f.size > 0) {
      receiptFile = f;
    }
  } else {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }
    referenceCode = sanitizeText(body.referenceCode, 40);
    gateway = sanitizeText(body.gateway, 40);
    senderAccount = sanitizeText(body.senderAccount, 80);
    transactionId = sanitizeText(body.transactionId, 100);
  }

  const methodMap: Record<string, { label: string; provider: string }> = {
    bank_transfer: { label: "Bank Transfer (IBFT)", provider: "Bank Transfer" },
    jazzcash: { label: "JazzCash Mobile Wallet", provider: "JazzCash" },
    easypaisa: { label: "Easypaisa Mobile Wallet", provider: "Easypaisa" },
  };
  const methodInfo = methodMap[gateway];

  if (!referenceCode || !methodInfo || !transactionId || !senderAccount) {
    return NextResponse.json(
      {
        error:
          "Booking reference, payment channel, sender account/phone, and transaction TID are required.",
      },
      { status: 400 }
    );
  }

  const db = getDb();
  const booking = db
    .prepare(
      `
      SELECT b.id as booking_id, b.item_title, b.total_price, b.booking_status,
             p.id as payment_id, p.payment_status
      FROM bookings b
      JOIN payments p ON p.booking_id = b.id
      WHERE b.reference_code = ?
      LIMIT 1
    `
    )
    .get(referenceCode) as
    | {
        booking_id: string;
        item_title: string;
        total_price: number;
        booking_status: string;
        payment_id: string;
        payment_status: string;
      }
    | undefined;

  if (!booking) {
    return NextResponse.json({ error: "Booking reference not found." }, { status: 404 });
  }
  if (booking.booking_status === "Cancelled") {
    return NextResponse.json(
      { error: "Cannot submit payment proof for a cancelled booking." },
      { status: 400 }
    );
  }
  if (booking.payment_status === "Paid") {
    return NextResponse.json(
      { error: "This booking is already marked Paid." },
      { status: 409 }
    );
  }

  let proofUrl: string | null = null;
  if (receiptFile) {
    const ext = ALLOWED_UPLOAD_MIME.has(receiptFile.type)
      ? MIME_TO_EXT[receiptFile.type]
      : undefined;
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported receipt format. Allowed: JPG, PNG, WEBP, PDF." },
        { status: 400 }
      );
    }
    if (receiptFile.size > MAX_RECEIPT_BYTES) {
      return NextResponse.json(
        { error: "Receipt file exceeds maximum 4 MB size limit." },
        { status: 400 }
      );
    }
    const buf = Buffer.from(await receiptFile.arrayBuffer());
    if (!verifyFileMagicBytes(buf, receiptFile.type)) {
      return NextResponse.json(
        { error: "Receipt binary content does not match declared file type." },
        { status: 400 }
      );
    }

    const receiptDir = path.join(process.cwd(), "public", "uploads", "receipts");
    if (!fs.existsSync(receiptDir)) {
      fs.mkdirSync(receiptDir, { recursive: true });
    }
    const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    fs.writeFileSync(path.join(receiptDir, fileName), buf);
    proofUrl = `/uploads/receipts/${fileName}`;
  }

  db.prepare(
    `
    UPDATE payments
    SET payment_method = ?,
        gateway_provider = ?,
        sender_account = ?,
        customer_reference = ?,
        proof_url = COALESCE(?, proof_url),
        verification_status = 'Submitted'
    WHERE id = ?
  `
  ).run(
    methodInfo.label,
    methodInfo.provider,
    senderAccount,
    transactionId,
    proofUrl,
    booking.payment_id
  );

  createNotification({
    type: "payment_proof",
    title: "Payment Proof Submitted",
    message: `${referenceCode} (${methodInfo.provider}) TID: ${transactionId} — PKR ${booking.total_price.toLocaleString("en-US")}.`,
    link: "/admin?tab=payments",
  });

  recordAuditLog({
    action: "SUBMIT_PAYMENT_PROOF",
    resourceType: "payment",
    resourceId: booking.payment_id,
    details: { referenceCode, gateway, transactionId },
    request,
  });

  return NextResponse.json({
    ok: true,
    verificationStatus: "Submitted",
    proofUrl,
  });
}
