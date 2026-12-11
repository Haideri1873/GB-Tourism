import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { getDb } from "./db";

export interface MailDispatchResult {
  sent: boolean;
  status: "sent" | "logged_unconfigured" | "failed";
  provider: string;
  error?: string;
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getMailCapabilities() {
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
  const resendConfigured = Boolean(process.env.RESEND_API_KEY);
  return {
    smtpConfigured,
    resendConfigured,
    mailReady: smtpConfigured || resendConfigured,
  };
}

async function recordEmailLog(entry: {
  recipientEmail: string;
  subject: string;
  templateType: string;
  relatedRef?: string;
  status: "sent" | "logged_unconfigured" | "failed";
  provider: string;
  errorMessage?: string;
  htmlPreview: string;
}): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      `
      INSERT INTO public.email_logs (
        id, recipient_email, subject, template_type, related_ref, status, provider, error_message, html_preview, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `,
      [
        crypto.randomUUID(),
        entry.recipientEmail,
        entry.subject,
        entry.templateType,
        entry.relatedRef || null,
        entry.status,
        entry.provider,
        entry.errorMessage || null,
        entry.htmlPreview,
        new Date().toISOString(),
      ]
    );
  } catch {
    // non-fatal logging failure
  }
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  templateType: string;
  relatedRef?: string;
  text: string;
  html: string;
}): Promise<MailDispatchResult> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const resendKey = process.env.RESEND_API_KEY;
  const fromAddress =
    process.env.MAIL_FROM ||
    process.env.SMTP_FROM ||
    (smtpUser ? `ExploreGB <${smtpUser}>` : "ExploreGB <no-reply@exploregb.pk>");

  // Provider A: SMTP via Nodemailer
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT) || 587;
      const secure =
        process.env.SMTP_SECURE === "true" || port === 465;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: fromAddress,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });

      await recordEmailLog({
        recipientEmail: params.to,
        subject: params.subject,
        templateType: params.templateType,
        relatedRef: params.relatedRef,
        status: "sent",
        provider: "smtp",
        htmlPreview: params.html,
      });
      return { sent: true, status: "sent", provider: "smtp" };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "SMTP delivery failed";
      await recordEmailLog({
        recipientEmail: params.to,
        subject: params.subject,
        templateType: params.templateType,
        relatedRef: params.relatedRef,
        status: "failed",
        provider: "smtp",
        errorMessage: message,
        htmlPreview: params.html,
      });
      return { sent: false, status: "failed", provider: "smtp", error: message };
    }
  }

  // Provider B: Resend HTTPS API
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        await recordEmailLog({
          recipientEmail: params.to,
          subject: params.subject,
          templateType: params.templateType,
          relatedRef: params.relatedRef,
          status: "failed",
          provider: "resend",
          errorMessage: errBody.slice(0, 300),
          htmlPreview: params.html,
        });
        return {
          sent: false,
          status: "failed",
          provider: "resend",
          error: errBody.slice(0, 300),
        };
      }
      await recordEmailLog({
        recipientEmail: params.to,
        subject: params.subject,
        templateType: params.templateType,
        relatedRef: params.relatedRef,
        status: "sent",
        provider: "resend",
        htmlPreview: params.html,
      });
      return { sent: true, status: "sent", provider: "resend" };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Resend delivery failed";
      await recordEmailLog({
        recipientEmail: params.to,
        subject: params.subject,
        templateType: params.templateType,
        relatedRef: params.relatedRef,
        status: "failed",
        provider: "resend",
        errorMessage: message,
        htmlPreview: params.html,
      });
      return { sent: false, status: "failed", provider: "resend", error: message };
    }
  }

  // Neither SMTP nor Resend is configured yet -> log locally without pretending delivery
  await recordEmailLog({
    recipientEmail: params.to,
    subject: params.subject,
    templateType: params.templateType,
    relatedRef: params.relatedRef,
    status: "logged_unconfigured",
    provider: "none",
    errorMessage:
      "Configure SMTP_HOST, SMTP_USER, SMTP_PASS (or RESEND_API_KEY) in Vercel environment variables for live inbox delivery.",
    htmlPreview: params.html,
  });

  return {
    sent: false,
    status: "logged_unconfigured",
    provider: "none",
  };
}

export async function sendBookingConfirmationEmail(params: {
  to: string;
  customerName: string;
  referenceCode: string;
  itemTitle: string;
  travelDate: string;
  guests: number;
  nights: number;
  bookingType: "hotel" | "tour";
  totalPrice: number;
  paymentMethod: string;
  checkoutUrl: string;
}): Promise<MailDispatchResult> {
  const safeName = escapeHtml(params.customerName);
  const safeRef = escapeHtml(params.referenceCode);
  const safeItem = escapeHtml(params.itemTitle);
  const safeMethod = escapeHtml(params.paymentMethod);
  const safeUrl = escapeHtml(params.checkoutUrl);
  const formattedTotal = `PKR ${params.totalPrice.toLocaleString("en-US")}`;

  const subject = `Booking Received (${params.referenceCode}) — ${params.itemTitle} | ExploreGB`;
  const text = [
    `Hello ${params.customerName},`,
    "",
    `Your reservation request on ExploreGB has been recorded.`,
    `Booking Reference: ${params.referenceCode}`,
    `Item: ${params.itemTitle}`,
    `Check-in Date: ${params.travelDate}`,
    `Guests: ${params.guests}${params.bookingType === "hotel" ? ` | Nights: ${params.nights}` : ""}`,
    `Payment Method: ${params.paymentMethod}`,
    `Total Payable: ${formattedTotal}`,
    "",
    `Complete or view payment details: ${params.checkoutUrl}`,
    "",
    "ExploreGB Concierge",
  ].join("\n");

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;background:#f7f9f7;padding:24px;border-radius:16px;color:#0f241d;">
    <div style="background:#0b4635;color:#ffffff;padding:20px 24px;border-radius:12px;">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#9ee84b;font-weight:700;">ExploreGB Reservation</div>
      <h1 style="margin:6px 0 0;font-size:20px;">Booking Received: ${safeRef}</h1>
    </div>
    <div style="background:#ffffff;padding:24px;border-radius:12px;margin-top:16px;border:1px solid #e2e8f0;">
      <p style="margin-top:0;">Hello <strong>${safeName}</strong>,</p>
      <p>Thank you for submitting your reservation form on <strong>ExploreGB</strong>. Here are your booking details:</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0;">
        <tr><td style="padding:8px 0;color:#64748b;">Booking Reference</td><td style="padding:8px 0;font-weight:700;text-align:right;font-family:monospace;">${safeRef}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Reservation</td><td style="padding:8px 0;font-weight:700;text-align:right;">${safeItem}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Check-in Date</td><td style="padding:8px 0;text-align:right;">${escapeHtml(params.travelDate)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Guests${params.bookingType === "hotel" ? " / Nights" : ""}</td><td style="padding:8px 0;text-align:right;">${params.guests}${params.bookingType === "hotel" ? ` · ${params.nights} night(s)` : ""}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Payment Method</td><td style="padding:8px 0;text-align:right;">${safeMethod}</td></tr>
        <tr style="border-top:1px solid #e2e8f0;"><td style="padding:12px 0 0;font-weight:700;">Total Payable</td><td style="padding:12px 0 0;font-weight:800;font-size:16px;color:#0b4635;text-align:right;">${formattedTotal}</td></tr>
      </table>
      <p style="margin:20px 0 0;">
        <a href="${safeUrl}" style="display:inline-block;background:#0b4635;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;font-size:14px;">Proceed to Payment / View Status</a>
      </p>
    </div>
  </div>`;

  return sendTransactionalEmail({
    to: params.to,
    subject,
    templateType: "booking_confirmation",
    relatedRef: params.referenceCode,
    text,
    html,
  });
}

export async function sendInquiryConfirmationEmail(params: {
  to: string;
  name: string;
  subject: string;
  inquiryType: string;
}): Promise<MailDispatchResult> {
  const safeName = escapeHtml(params.name);
  const safeSubject = escapeHtml(params.subject);
  const subject = `We received your inquiry: ${params.subject} | ExploreGB`;
  const text = [
    `Hello ${params.name},`,
    "",
    `Thank you for contacting ExploreGB (${params.inquiryType === "partner" ? "Partner Onboarding" : "Traveler Desk"}).`,
    `Subject: ${params.subject}`,
    "",
    "Our Gilgit & Skardu team has received your submission and will reply shortly.",
    "",
    "ExploreGB Concierge",
  ].join("\n");

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;background:#f7f9f7;padding:24px;border-radius:16px;color:#0f241d;">
    <div style="background:#0b4635;color:#ffffff;padding:20px 24px;border-radius:12px;">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#9ee84b;font-weight:700;">ExploreGB Support</div>
      <h1 style="margin:6px 0 0;font-size:20px;">Message Received</h1>
    </div>
    <div style="background:#ffffff;padding:24px;border-radius:12px;margin-top:16px;border:1px solid #e2e8f0;">
      <p style="margin-top:0;">Hello <strong>${safeName}</strong>,</p>
      <p>We received your form submission regarding <strong>${safeSubject}</strong>.</p>
      <p>Our regional concierge desk in Gilgit and Skardu will follow up with you soon.</p>
    </div>
  </div>`;

  return sendTransactionalEmail({
    to: params.to,
    subject,
    templateType: "inquiry_confirmation",
    text,
    html,
  });
}

export async function sendPaymentReceiptEmail(params: {
  to: string;
  customerName: string;
  referenceCode: string;
  transactionRef: string;
  itemTitle: string;
  amount: number;
  paymentMethod: string;
  paidAt: string;
  receiptUrl: string;
}): Promise<MailDispatchResult> {
  const safeName = escapeHtml(params.customerName);
  const safeRef = escapeHtml(params.referenceCode);
  const safeTxn = escapeHtml(params.transactionRef);
  const safeItem = escapeHtml(params.itemTitle);
  const safeMethod = escapeHtml(params.paymentMethod);
  const safeUrl = escapeHtml(params.receiptUrl);
  const formattedAmount = `PKR ${params.amount.toLocaleString("en-US")}`;

  const subject = `Payment Receipt (${params.referenceCode}) — ${formattedAmount} Paid | ExploreGB`;
  const text = [
    `Hello ${params.customerName},`,
    "",
    `Your payment on ExploreGB is confirmed.`,
    `Booking Reference: ${params.referenceCode}`,
    `Transaction Reference: ${params.transactionRef}`,
    `Reservation: ${params.itemTitle}`,
    `Method: ${params.paymentMethod}`,
    `Amount Paid: ${formattedAmount}`,
    `Paid At: ${params.paidAt}`,
    "",
    `View printable receipt: ${params.receiptUrl}`,
    "",
    "ExploreGB Finance Team",
  ].join("\n");

  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;background:#f7f9f7;padding:24px;border-radius:16px;color:#0f241d;">
    <div style="background:#0b4635;color:#ffffff;padding:20px 24px;border-radius:12px;">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#9ee84b;font-weight:700;">Official Payment Receipt</div>
      <h1 style="margin:6px 0 0;font-size:20px;">Payment Confirmed: ${formattedAmount}</h1>
    </div>
    <div style="background:#ffffff;padding:24px;border-radius:12px;margin-top:16px;border:1px solid #e2e8f0;">
      <p style="margin-top:0;">Hello <strong>${safeName}</strong>,</p>
      <p>Your payment has been verified and your ExploreGB reservation is confirmed.</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0;">
        <tr><td style="padding:8px 0;color:#64748b;">Booking Reference</td><td style="padding:8px 0;font-weight:700;text-align:right;font-family:monospace;">${safeRef}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Transaction Ref</td><td style="padding:8px 0;text-align:right;font-family:monospace;">${safeTxn}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Reservation</td><td style="padding:8px 0;font-weight:700;text-align:right;">${safeItem}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Payment Method</td><td style="padding:8px 0;text-align:right;">${safeMethod}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Paid Date</td><td style="padding:8px 0;text-align:right;">${escapeHtml(new Date(params.paidAt).toLocaleString())}</td></tr>
        <tr style="border-top:1px solid #e2e8f0;"><td style="padding:12px 0 0;font-weight:700;">Amount Paid</td><td style="padding:12px 0 0;font-weight:800;font-size:16px;color:#0b4635;text-align:right;">${formattedAmount}</td></tr>
      </table>
      <p style="margin:20px 0 0;">
        <a href="${safeUrl}" style="display:inline-block;background:#0b4635;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;font-size:14px;">Open Printable Receipt</a>
      </p>
    </div>
  </div>`;

  return sendTransactionalEmail({
    to: params.to,
    subject,
    templateType: "payment_receipt",
    relatedRef: params.referenceCode,
    text,
    html,
  });
}
