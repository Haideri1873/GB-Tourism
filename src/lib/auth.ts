import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "./db";
import { hashToken, isValidUuid } from "./security";

export const ADMIN_COOKIE_NAME = "exploregb_admin_session";
const SESSION_TTL_HOURS = 12;

export interface AdminUserRecord {
  id: string;
  email: string;
  full_name: string;
  role_id: "super_admin" | "manager" | "editor" | "support_staff";
  role_name: string;
  permissions: string[];
  is_active: boolean;
  email_verified: boolean;
  two_factor_enabled: boolean;
  last_login_at: string | null;
}

export function getClientIp(request?: NextRequest): string {
  if (!request) return "unknown";
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return request.headers.get("x-real-ip")?.slice(0, 64) || "127.0.0.1";
}

export function getUserAgent(request?: NextRequest): string {
  if (!request) return "unknown";
  return (request.headers.get("user-agent") || "unknown").slice(0, 240);
}

export function hasPermission(
  permissions: string[],
  required: string
): boolean {
  if (permissions.includes("*")) return true;
  if (permissions.includes(required)) return true;
  const [domain] = required.split(":");
  if (permissions.includes(`${domain}:write`) && required.endsWith(":read")) {
    return true;
  }
  return false;
}

export async function hasAnyAdminUser(): Promise<boolean> {
  const db = await getDb();
  const row = await db.queryOne<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM public.admin_users`
  );
  return (row?.c ?? 0) > 0;
}

export async function getCurrentAdmin(
  request?: NextRequest
): Promise<AdminUserRecord | null> {
  const cookieStore = await cookies();
  const rawToken =
    request?.cookies.get(ADMIN_COOKIE_NAME)?.value ??
    cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const db = await getDb();
  const tokenHash = hashToken(rawToken);

  const row = await db.queryOne<{
    id: string;
    email: string;
    full_name: string;
    role_id: AdminUserRecord["role_id"];
    is_active: boolean;
    email_verified: boolean;
    two_factor_enabled: boolean;
    last_login_at: string | null;
    role_name: string;
    permissions_json: unknown;
    expires_at: string;
    revoked: boolean;
  }>(
    `
      SELECT
        u.id, u.email, u.full_name, u.role_id, u.is_active,
        u.email_verified, u.two_factor_enabled, u.last_login_at,
        r.name AS role_name, r.permissions_json,
        s.expires_at, s.revoked
      FROM public.admin_sessions s
      JOIN public.admin_users u ON u.id = s.admin_id
      JOIN public.roles r ON r.id = u.role_id
      WHERE s.token_hash = $1
      LIMIT 1
    `,
    [tokenHash]
  );

  if (!row || row.revoked || !row.is_active) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  let permissions: string[] = [];
  if (Array.isArray(row.permissions_json)) {
    permissions = row.permissions_json.map(String);
  } else if (typeof row.permissions_json === "string") {
    try {
      const parsed = JSON.parse(row.permissions_json);
      permissions = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      permissions = [];
    }
  }

  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role_id: row.role_id,
    role_name: row.role_name,
    permissions,
    is_active: Boolean(row.is_active),
    email_verified: Boolean(row.email_verified),
    two_factor_enabled: Boolean(row.two_factor_enabled),
    last_login_at: row.last_login_at,
  };
}

export function verifyCsrfOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return true;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export async function requireAdmin(
  request: NextRequest,
  requiredPermission?: string
): Promise<
  | { ok: true; admin: AdminUserRecord }
  | { ok: false; response: NextResponse }
> {
  if (!verifyCsrfOrigin(request)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "CSRF origin validation failed" },
        { status: 403 }
      ),
    };
  }

  const admin = await getCurrentAdmin(request);
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  if (requiredPermission && !hasPermission(admin.permissions, requiredPermission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Forbidden: requires permission '${requiredPermission}'` },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin };
}

export async function createAdminSession(
  adminId: string,
  rawToken: string,
  request?: NextRequest
): Promise<string> {
  const db = await getDb();
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000
  ).toISOString();

  await db.execute(
    `
    INSERT INTO public.admin_sessions (id, admin_id, token_hash, ip_address, user_agent, expires_at, revoked, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)
  `,
    [
      crypto.randomUUID(),
      adminId,
      hashToken(rawToken),
      getClientIp(request),
      getUserAgent(request),
      expiresAt,
      now.toISOString(),
    ]
  );

  return expiresAt;
}

export function attachSessionCookie(
  response: NextResponse,
  rawToken: string,
  expiresAtIso: string
) {
  response.cookies.set(ADMIN_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.NODE_ENV === "production" ||
      process.env.FORCE_HTTPS === "true",
    path: "/",
    expires: new Date(expiresAtIso),
  });
}

export async function recordAuditLog({
  adminId,
  adminEmail,
  action,
  resourceType,
  resourceId,
  details,
  request,
}: {
  adminId?: string | null;
  adminEmail?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  details?: Record<string, unknown>;
  request?: NextRequest;
}): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      `
      INSERT INTO public.audit_logs (id, admin_id, admin_email, action, resource_type, resource_id, details_json, ip_address, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
    `,
      [
        crypto.randomUUID(),
        adminId && isValidUuid(adminId) ? adminId : null,
        adminEmail ?? null,
        action,
        resourceType,
        resourceId ?? null,
        details ? JSON.stringify(details) : null,
        getClientIp(request),
        new Date().toISOString(),
      ]
    );
  } catch (err) {
    console.warn("[recordAuditLog] failed:", err);
  }
}

export async function createNotification({
  type,
  title,
  message,
  link,
}: {
  type: string;
  title: string;
  message: string;
  link?: string;
}): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      `
      INSERT INTO public.notifications (id, type, title, message, link, is_read, created_at)
      VALUES ($1, $2, $3, $4, $5, FALSE, $6)
    `,
      [
        crypto.randomUUID(),
        type,
        title,
        message,
        link ?? null,
        new Date().toISOString(),
      ]
    );
  } catch (err) {
    console.warn("[createNotification] failed:", err);
  }
}
