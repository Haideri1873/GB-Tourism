"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Shield,
  UserPlus,
  Trash2,
  Download,
  KeyRound,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Copy,
  RefreshCw,
  MonitorSmartphone,
} from "lucide-react";
import type { AdminSessionUser } from "@/components/admin/AdminShell";

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  role_id: string;
  role_name: string;
  is_active: number;
  email_verified: number;
  two_factor_enabled: number;
  last_login_at: string | null;
  created_at: string;
}

interface RoleRow {
  id: string;
  name: string;
  permissions_json: string;
}

interface AuditLogRow {
  id: string;
  admin_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details_json: string | null;
  ip_address: string | null;
  created_at: string;
}

interface LoginHistoryRow {
  id: string;
  email: string;
  success: number;
  suspicious: number;
  ip_address: string | null;
  user_agent: string | null;
  reason: string | null;
  created_at: string;
}

interface ActiveSessionRow {
  id: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export function UsersModule({
  darkMode,
  currentAdminId,
}: {
  darkMode: boolean;
  currentAdminId: string;
}) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("editor");
  const [requireEmailVerification, setRequireEmailVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load admin users");
      setUsers(data.users || []);
      setRoles(data.roles || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          roleId,
          requireEmailVerification,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create admin user");
      setFullName("");
      setEmail("");
      setPassword("");
      setFeedback("Administrator account created.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateUser = async (
    id: string,
    updates: { roleId?: string; isActive?: boolean }
  ) => {
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updates }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Update failed");
      return;
    }
    setFeedback("User permissions updated.");
    await loadData();
  };

  const handleDeleteUser = async (id: string) => {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Delete failed");
      return;
    }
    setFeedback("Admin user removed.");
    await loadData();
  };

  const cardBg = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200";
  const inputBg = darkMode
    ? "bg-slate-800 border-slate-700 text-slate-100"
    : "bg-slate-50 border-slate-200 text-slate-900";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Users & Role-Based Access</h1>
          <p className={`text-sm ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
            Manage Super Admins, Managers, Editors, and Support Staff accounts.
          </p>
        </div>
        <button
          onClick={loadData}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${cardBg}`}
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-500 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-500 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {feedback}
        </div>
      )}

      {/* Create Admin Form */}
      <form onSubmit={handleCreate} className={`rounded-2xl border p-6 space-y-4 ${cardBg}`}>
        <div className="flex items-center gap-2 font-bold text-sm">
          <UserPlus className="w-4 h-4 text-emerald-500" /> Invite New Admin Staff
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-sm outline-none ${inputBg}`}
          />
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-sm outline-none ${inputBg}`}
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Temporary Password (8+ chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-sm outline-none ${inputBg}`}
          />
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-sm outline-none ${inputBg}`}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={requireEmailVerification}
              onChange={(e) => setRequireEmailVerification(e.target.checked)}
              className="rounded"
            />
            Require email verification before activation
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create Admin User"}
          </button>
        </div>
      </form>

      {/* Users Table */}
      <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={darkMode ? "bg-slate-800/60" : "bg-slate-50"}>
              <tr className="text-xs uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3">Administrator</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">2FA</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Loading administrators...
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentAdminId;
                  return (
                    <tr key={u.id} className="hover:bg-emerald-500/5">
                      <td className="px-4 py-3">
                        <div className="font-semibold flex items-center gap-2">
                          {u.full_name}
                          {isSelf && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">{u.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={isSelf}
                          value={u.role_id}
                          onChange={(e) => handleUpdateUser(u.id, { roleId: e.target.value })}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${inputBg} disabled:opacity-60`}
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {u.two_factor_enabled ? (
                          <span className="px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-500 font-semibold">
                            Enabled
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full bg-amber-500/15 text-amber-500 font-semibold">
                            Off
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <button
                          disabled={isSelf}
                          onClick={() => handleUpdateUser(u.id, { isActive: !u.is_active })}
                          className={`px-2.5 py-1 rounded-full font-semibold disabled:opacity-60 ${
                            u.is_active
                              ? "bg-emerald-500/15 text-emerald-500"
                              : "bg-red-500/15 text-red-500"
                          }`}
                        >
                          {u.is_active ? "Active" : "Suspended"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        {u.last_login_at
                          ? new Date(u.last_login_at).toLocaleString()
                          : "Never"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!isSelf && (
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                            title="Delete administrator"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Permissions Matrix */}
      <div className={`rounded-2xl border p-6 ${cardBg}`}>
        <h2 className="font-bold text-sm mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-500" /> RBAC Permissions Matrix
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {roles.map((r) => {
            let perms: string[] = [];
            try {
              perms = JSON.parse(r.permissions_json);
            } catch {
              perms = [];
            }
            return (
              <div
                key={r.id}
                className={`rounded-xl border p-4 ${
                  darkMode ? "border-slate-800 bg-slate-800/40" : "border-slate-100 bg-slate-50"
                }`}
              >
                <div className="font-bold text-sm mb-2">{r.name}</div>
                <div className="flex flex-wrap gap-1.5">
                  {perms.map((p) => (
                    <span
                      key={p}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 font-mono"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SecurityAuditModule({ darkMode }: { darkMode: boolean }) {
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryRow[]>([]);
  const [filterText, setFilterText] = useState("");
  const [loading, setLoading] = useState(true);

  const loadSecurityData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.auditLogs || []);
        setLoginHistory(data.loginHistory || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSecurityData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadSecurityData]);

  const cardBg = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200";
  const inputBg = darkMode
    ? "bg-slate-800 border-slate-700 text-slate-100"
    : "bg-slate-50 border-slate-200 text-slate-900";

  const q = filterText.trim().toLowerCase();
  const filteredAudits = auditLogs.filter(
    (a) =>
      !q ||
      a.action.toLowerCase().includes(q) ||
      (a.admin_email || "").toLowerCase().includes(q) ||
      a.resource_type.toLowerCase().includes(q)
  );
  const suspiciousCount = loginHistory.filter((l) => l.suspicious === 1 || l.success === 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Security, Audit Logs & Backups</h1>
          <p className={`text-sm ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
            Track administrative actions, authentication attempts, and export full database snapshots.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadSecurityData}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${cardBg}`}
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <a
            href="/api/admin/users?backup=json"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <Download className="w-4 h-4" /> Download Database Backup (.json)
          </a>
        </div>
      </div>

      {/* Security Controls Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`rounded-2xl border p-4 ${cardBg}`}>
          <div className="text-xs text-slate-400 font-semibold">Audit Trail Events</div>
          <div className="text-2xl font-extrabold mt-1">{auditLogs.length}</div>
        </div>
        <div className={`rounded-2xl border p-4 ${cardBg}`}>
          <div className="text-xs text-slate-400 font-semibold">Failed / Flagged Logins</div>
          <div className={`text-2xl font-extrabold mt-1 ${suspiciousCount > 0 ? "text-amber-500" : ""}`}>
            {suspiciousCount}
          </div>
        </div>
        <div className={`rounded-2xl border p-4 ${cardBg}`}>
          <div className="text-xs text-slate-400 font-semibold">Active Protections</div>
          <div className="text-xs font-semibold text-emerald-500 mt-2">
            scrypt + HMAC Cookies + CSRF Origin + TOTP 2FA + Brute-force Lockout
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={`rounded-2xl border p-4 ${cardBg}`}>
        <input
          type="search"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter audit events by admin email, action, or resource..."
          className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none ${inputBg}`}
        />
      </div>

      {/* Audit Logs */}
      <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
        <div className="px-5 py-3.5 border-b border-slate-200/10 font-bold text-sm">
          Admin Action Audit Log
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className={darkMode ? "bg-slate-800/60" : "bg-slate-50"}>
              <tr className="uppercase tracking-wider text-slate-400">
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Admin</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Resource</th>
                <th className="px-4 py-2.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                    Loading logs...
                  </td>
                </tr>
              ) : filteredAudits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                    No matching audit events recorded yet.
                  </td>
                </tr>
              ) : (
                filteredAudits.map((log) => (
                  <tr key={log.id} className="hover:bg-emerald-500/5">
                    <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-medium">{log.admin_email || "system"}</td>
                    <td className="px-4 py-2.5 font-mono font-bold text-emerald-500">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5">
                      {log.resource_type}
                      {log.resource_id ? ` (${log.resource_id.slice(0, 8)}...)` : ""}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">{log.ip_address || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Login History */}
      <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
        <div className="px-5 py-3.5 border-b border-slate-200/10 font-bold text-sm">
          Recent Authentication History
        </div>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left text-xs">
            <thead className={darkMode ? "bg-slate-800/60" : "bg-slate-50"}>
              <tr className="uppercase tracking-wider text-slate-400">
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Outcome</th>
                <th className="px-4 py-2.5">IP Address</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/10">
              {loginHistory.map((item) => (
                <tr key={item.id} className="hover:bg-emerald-500/5">
                  <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                    {new Date(item.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{item.email}</td>
                  <td className="px-4 py-2.5">
                    {item.success ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-semibold">
                        Success
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-500 font-semibold">
                        {item.suspicious ? "Suspicious / Locked" : "Failed"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-400">{item.ip_address || "-"}</td>
                  <td className="px-4 py-2.5 text-slate-400">{item.reason || "Authenticated"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ProfileSettingsModule({
  darkMode,
  admin,
  onAdminUpdated,
}: {
  darkMode: boolean;
  admin: AdminSessionUser;
  onAdminUpdated?: () => void;
}) {
  const [fullName, setFullName] = useState(admin.full_name);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(admin.two_factor_enabled);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [otpAuthUri, setOtpAuthUri] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [sessions, setSessions] = useState<ActiveSessionRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadMe = useCallback(async () => {
    const res = await fetch("/api/admin/auth/me");
    if (res.ok) {
      const data = await res.json();
      setSessions(data.sessions || []);
      if (data.admin) {
        setFullName(data.admin.full_name);
        setTwoFactorEnabled(Boolean(data.admin.two_factor_enabled));
      }
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadMe();
    }, 0);
    return () => clearTimeout(t);
  }, [loadMe]);

  const cardBg = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200";
  const inputBg = darkMode
    ? "bg-slate-800 border-slate-700 text-slate-100"
    : "bg-slate-50 border-slate-200 text-slate-900";

  const callAction = async (payload: Record<string, unknown>) => {
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/admin/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Action failed");
      return null;
    }
    return data;
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await callAction({ action: "update_profile", fullName });
    if (res) {
      setMsg("Profile display name saved.");
      onAdminUpdated?.();
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await callAction({
      action: "change_password",
      currentPassword,
      newPassword,
    });
    if (res) {
      setCurrentPassword("");
      setNewPassword("");
      setMsg("Password updated securely.");
    }
  };

  const handleInit2FA = async () => {
    const res = await callAction({ action: "init_2fa" });
    if (res) {
      setTotpSecret(res.secret);
      setOtpAuthUri(res.otpAuthUri);
      setMsg("Scan or enter the secret key in your authenticator app, then verify the 6-digit code.");
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await callAction({ action: "enable_2fa", code: totpCode });
    if (res) {
      setTwoFactorEnabled(true);
      setTotpSecret(null);
      setOtpAuthUri(null);
      setTotpCode("");
      setMsg("Two-Factor Authentication (TOTP) is now enabled on your account.");
      onAdminUpdated?.();
    }
  };

  const handleDisable2FA = async () => {
    const res = await callAction({ action: "disable_2fa" });
    if (res) {
      setTwoFactorEnabled(false);
      setMsg("Two-Factor Authentication has been disabled.");
      onAdminUpdated?.();
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    const res = await callAction({ action: "revoke_session", sessionId });
    if (res) {
      setMsg("Session revoked.");
      await loadMe();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Profile, Password & 2FA Settings</h1>
        <p className={`text-sm ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
          Signed in as <span className="font-semibold">{admin.email}</span> ({admin.role_name})
        </p>
      </div>

      {err && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-500 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {err}
        </div>
      )}
      {msg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-500 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Info */}
        <form onSubmit={handleSaveProfile} className={`rounded-2xl border p-6 space-y-4 ${cardBg}`}>
          <h2 className="font-bold text-sm">Administrator Profile</h2>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputBg}`}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Email (read-only)</label>
            <input
              type="text"
              disabled
              value={admin.email}
              className={`w-full rounded-xl border px-3 py-2 text-sm opacity-60 ${inputBg}`}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            Save Profile
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className={`rounded-2xl border p-6 space-y-4 ${cardBg}`}>
          <h2 className="font-bold text-sm flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-500" /> Change Password
          </h2>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputBg}`}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">New Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputBg}`}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            Update Password
          </button>
        </form>
      </div>

      {/* Two-Factor Authentication */}
      <div className={`rounded-2xl border p-6 space-y-4 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-sm flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-500" /> Two-Factor Authentication (RFC 6238 TOTP)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Protect your admin login with Google Authenticator, 1Password, or Authy.
            </p>
          </div>
          {twoFactorEnabled ? (
            <button
              onClick={handleDisable2FA}
              className="px-4 py-2 rounded-xl border border-red-500/40 text-red-500 hover:bg-red-500/10 text-xs font-bold"
            >
              Disable 2FA
            </button>
          ) : (
            <button
              onClick={handleInit2FA}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              Setup 2FA Authenticator
            </button>
          )}
        </div>

        {totpSecret && (
          <form onSubmit={handleEnable2FA} className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
            <div className="text-xs font-semibold">
              1. Add this setup key to your Authenticator App:
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="px-3 py-1.5 rounded-lg bg-slate-950 text-emerald-400 font-mono text-xs select-all">
                {totpSecret}
              </code>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(totpSecret)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-500/30 text-xs flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Key
              </button>
            </div>
            {otpAuthUri && (
              <div className="text-[11px] text-slate-400 break-all font-mono">
                URI: {otpAuthUri}
              </div>
            )}
            <div className="text-xs font-semibold pt-1">
              2. Enter the 6-digit verification code from your app:
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                required
                maxLength={6}
                placeholder="123456"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className={`w-40 rounded-xl border px-3 py-2 text-sm font-mono tracking-widest outline-none ${inputBg}`}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Verify & Activate 2FA
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Active Sessions */}
      <div className={`rounded-2xl border p-6 space-y-3 ${cardBg}`}>
        <h2 className="font-bold text-sm flex items-center gap-2">
          <MonitorSmartphone className="w-4 h-4 text-emerald-500" /> Active Admin Sessions
        </h2>
        <div className="space-y-2">
          {sessions.map((s) => (
            <div
              key={s.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                darkMode ? "border-slate-800 bg-slate-800/40" : "border-slate-100 bg-slate-50"
              }`}
            >
              <div>
                <div className="font-semibold flex items-center gap-2">
                  IP: {s.ipAddress || "unknown"}
                  {s.isCurrent && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                      Current Session
                    </span>
                  )}
                </div>
                <div className="text-slate-400 mt-0.5 truncate max-w-xl">{s.userAgent}</div>
                <div className="text-slate-400 text-[11px]">
                  Created {new Date(s.createdAt).toLocaleString()} · Expires{" "}
                  {new Date(s.expiresAt).toLocaleDateString()}
                </div>
              </div>
              {!s.isCurrent && (
                <button
                  onClick={() => handleRevokeSession(s.id)}
                  className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 font-semibold"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
