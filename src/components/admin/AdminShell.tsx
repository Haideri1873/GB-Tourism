"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  MapPin,
  Landmark,
  CalendarCheck,
  Users,
  CreditCard,
  Globe,
  FileText,
  Star,
  MessageSquare,
  Image as ImageIcon,
  BarChart3,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  Shield,
  Settings,
  Menu,
  X,
  ExternalLink,
  CheckCheck,
} from "lucide-react";

export type AdminTabId =
  | "overview"
  | "tours"
  | "destinations"
  | "places"
  | "bookings"
  | "customers"
  | "payments"
  | "cms"
  | "blogs"
  | "reviews"
  | "inquiries"
  | "media"
  | "analytics"
  | "seo"
  | "users"
  | "security"
  | "profile";

export interface AdminSessionUser {
  id: string;
  email: string;
  full_name: string;
  role_id: string;
  role_name: string;
  permissions: string[];
  two_factor_enabled: boolean;
}

export interface AdminNotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: number;
  created_at: string;
}

export const NAV_SECTIONS: {
  group: string;
  items: {
    id: AdminTabId;
    label: string;
    perm: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    group: "Core",
    items: [
      { id: "overview", label: "Dashboard Overview", perm: "overview:read", icon: LayoutDashboard },
      { id: "analytics", label: "Reports & Analytics", perm: "reports:read", icon: BarChart3 },
    ],
  },
  {
    group: "Operations",
    items: [
      { id: "bookings", label: "Bookings", perm: "bookings:read", icon: CalendarCheck },
      { id: "customers", label: "Customers", perm: "customers:read", icon: Users },
      { id: "payments", label: "Payments & Revenue", perm: "payments:read", icon: CreditCard },
      { id: "inquiries", label: "Contact Inquiries", perm: "inquiries:read", icon: MessageSquare },
    ],
  },
  {
    group: "Catalog & Content",
    items: [
      { id: "tours", label: "Tours & Packages", perm: "tours:read", icon: Compass },
      { id: "destinations", label: "Destinations", perm: "destinations:read", icon: MapPin },
      { id: "places", label: "Places & Attractions", perm: "destinations:read", icon: Landmark },
      { id: "cms", label: "Website CMS", perm: "cms:read", icon: Globe },
      { id: "blogs", label: "Blog Posts", perm: "blogs:read", icon: FileText },
      { id: "reviews", label: "Reviews & Testimonials", perm: "reviews:read", icon: Star },
      { id: "media", label: "Media Library", perm: "media:read", icon: ImageIcon },
      { id: "seo", label: "SEO & Sitemap", perm: "seo:write", icon: Search },
    ],
  },
  {
    group: "Governance",
    items: [
      { id: "users", label: "Users & Roles", perm: "users:read", icon: Shield },
      { id: "security", label: "Security & Audit Logs", perm: "users:read", icon: Shield },
      { id: "profile", label: "Profile & 2FA Settings", perm: "overview:read", icon: Settings },
    ],
  },
];

export function canAccessPerm(permissions: string[], req: string): boolean {
  if (permissions.includes("*")) return true;
  if (permissions.includes(req)) return true;
  const [domain] = req.split(":");
  return permissions.includes(`${domain}:write`) && req.endsWith(":read");
}

export function AdminShell({
  admin,
  activeTab,
  onSelectTab,
  darkMode,
  onToggleDark,
  globalQuery,
  onGlobalQueryChange,
  children,
}: {
  admin: AdminSessionUser;
  activeTab: AdminTabId;
  onSelectTab: (tab: AdminTabId) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  globalQuery: string;
  onGlobalQueryChange: (q: string) => void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadNotifications();
    }, 0);
    const id = setInterval(() => {
      void loadNotifications();
    }, 20000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, [loadNotifications]);

  const markAllRead = async () => {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    loadNotifications();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const bgShell = darkMode ? "bg-[#0b1311] text-slate-100" : "bg-[#f4f7f5] text-[#0f241d]";
  const bgSurface = darkMode ? "bg-[#111c19] border-white/10" : "bg-white border-emerald-950/10";

  return (
    <div className={`min-h-screen flex ${bgShell}`}>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-68 shrink-0 flex flex-col border-r transition-transform duration-200 ${bgSurface} ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-inherit">
          <button
            type="button"
            onClick={() => onSelectTab("overview")}
            className="text-left cursor-pointer"
          >
            <div className="text-base font-extrabold tracking-tight">
              Explore<span className="text-[#38b058]">GB</span>{" "}
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#0b4635] text-[#9ee84b] ml-1">
                ADMIN
              </span>
            </div>
            <div className="text-[11px] text-slate-400">Admin Console</div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_SECTIONS.map((sec) => {
            const visibleItems = sec.items.filter((it) =>
              canAccessPerm(admin.permissions, it.perm)
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={sec.group}>
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {sec.group}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                          active
                            ? "bg-[#0b4635] text-white shadow-sm"
                            : darkMode
                              ? "text-slate-300 hover:bg-white/5"
                              : "text-slate-600 hover:bg-[#eef4f0] hover:text-[#0b4635]"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-[#9ee84b]" : ""
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-inherit space-y-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border border-inherit hover:border-[#38b058] transition"
          >
            <span>View Live Website</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#38b058]" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-500/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header
          className={`sticky top-0 z-30 h-16 px-4 sm:px-6 border-b flex items-center justify-between gap-4 ${bgSurface}`}
        >
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-xl border border-inherit cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => onGlobalQueryChange(e.target.value)}
                placeholder="Quick filter active module..."
                className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-[#0b4635] ${
                  darkMode
                    ? "bg-white/5 border-white/10 text-white placeholder:text-slate-500"
                    : "bg-[#f7f9f7] border-slate-200 text-slate-800"
                }`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle dark mode"
              className="p-2 rounded-xl border border-inherit hover:border-[#38b058] transition cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Notifications"
                className="relative p-2 rounded-xl border border-inherit hover:border-[#38b058] transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className={`absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border shadow-2xl overflow-hidden z-50 ${bgSurface}`}
                >
                  <div className="px-4 py-3 border-b border-inherit flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#38b058] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-inherit">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No notifications yet. Live bookings, inquiries, and alerts appear here.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs ${
                            n.is_read === 0
                              ? darkMode
                                ? "bg-emerald-950/30"
                                : "bg-emerald-50/70"
                              : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">{n.title}</span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(n.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-slate-400 mt-1 leading-relaxed">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile */}
            <button
              type="button"
              onClick={() => onSelectTab("profile")}
              className="hidden sm:flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-xl border border-inherit hover:border-[#38b058] transition cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-[#0b4635] text-[#9ee84b] font-extrabold text-xs flex items-center justify-center">
                {admin.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="text-left leading-tight">
                <div className="text-xs font-bold">{admin.full_name}</div>
                <div className="text-[10px] text-slate-400">{admin.role_name}</div>
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
