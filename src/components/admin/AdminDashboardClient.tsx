"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  AdminShell,
  AdminSessionUser,
  AdminTabId,
  canAccessPerm,
  NAV_SECTIONS,
} from "@/components/admin/AdminShell";
import { OverviewModule } from "@/components/admin/OverviewModule";
import { ToursModule, DestinationsModule } from "@/components/admin/CatalogModules";
import { PlacesModule } from "@/components/admin/PlacesModule";
import {
  BookingsModule,
  CustomersModule,
  PaymentsModule,
} from "@/components/admin/OperationsModules";
import {
  CmsModule,
  BlogsModule,
  ReviewsModule,
  InquiriesModule,
  MediaLibraryModule,
} from "@/components/admin/ContentModules";
import {
  UsersModule,
  SecurityAuditModule,
  ProfileSettingsModule,
} from "@/components/admin/SecurityAndUsersModule";
import { ShieldAlert } from "lucide-react";

const VALID_TABS = new Set<AdminTabId>([
  "overview",
  "tours",
  "destinations",
  "places",
  "bookings",
  "customers",
  "payments",
  "cms",
  "blogs",
  "reviews",
  "inquiries",
  "media",
  "analytics",
  "seo",
  "users",
  "security",
  "profile",
]);

export function AdminDashboardClient({
  initialAdmin,
  initialTab,
}: {
  initialAdmin: AdminSessionUser;
  initialTab?: string;
}) {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminSessionUser>(initialAdmin);
  const [activeTab, setActiveTab] = useState<AdminTabId>(() => {
    if (initialTab && VALID_TABS.has(initialTab as AdminTabId)) {
      return initialTab as AdminTabId;
    }
    return "overview";
  });
  const [darkMode, setDarkMode] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [placesFilterDestId, setPlacesFilterDestId] = useState("all");

  useEffect(() => {
    const savedTheme =
      typeof window !== "undefined" ? window.sessionStorage.getItem("exploregb_admin_theme") : null;
    if (savedTheme !== "dark") return;
    const t = setTimeout(() => setDarkMode(true), 0);
    return () => clearTimeout(t);
  }, []);

  const handleToggleDark = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("exploregb_admin_theme", next ? "dark" : "light");
      }
      return next;
    });
  };

  const handleSelectTab = (tab: AdminTabId) => {
    setActiveTab(tab);
    router.replace(`/admin?tab=${tab}`, { scroll: false });
  };

  const refreshAdmin = async () => {
    const res = await fetch("/api/admin/auth/me");
    if (res.ok) {
      const data = await res.json();
      if (data.admin) setAdmin(data.admin);
    }
  };

  // Verify permission for active tab
  const navItem = NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.id === activeTab);
  const allowed = navItem ? canAccessPerm(admin.permissions, navItem.perm) : true;

  const renderModule = () => {
    if (!allowed) {
      return (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-8 text-center max-w-lg mx-auto mt-12">
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold">Permission Restricted</h2>
          <p className="text-sm text-slate-400 mt-1">
            Your current role ({admin.role_name}) does not include permission{" "}
            <code className="font-mono">{navItem?.perm}</code>.
          </p>
        </div>
      );
    }

    switch (activeTab) {
      case "overview":
        return <OverviewModule darkMode={darkMode} mode="overview" />;
      case "analytics":
        return <OverviewModule darkMode={darkMode} mode="analytics" />;
      case "tours":
        return <ToursModule darkMode={darkMode} globalQuery={globalQuery} />;
      case "destinations":
        return (
          <DestinationsModule
            darkMode={darkMode}
            globalQuery={globalQuery}
            onManagePlaces={(destinationId) => {
              setPlacesFilterDestId(destinationId);
              handleSelectTab("places");
            }}
          />
        );
      case "places":
        return (
          <PlacesModule
            darkMode={darkMode}
            globalQuery={globalQuery}
            initialDestinationId={placesFilterDestId}
          />
        );
      case "bookings":
        return <BookingsModule darkMode={darkMode} globalQuery={globalQuery} />;
      case "customers":
        return <CustomersModule darkMode={darkMode} globalQuery={globalQuery} />;
      case "payments":
        return <PaymentsModule darkMode={darkMode} />;
      case "cms":
        return <CmsModule darkMode={darkMode} mode="cms" />;
      case "seo":
        return <CmsModule darkMode={darkMode} mode="seo" />;
      case "blogs":
        return <BlogsModule darkMode={darkMode} globalQuery={globalQuery} />;
      case "reviews":
        return <ReviewsModule darkMode={darkMode} />;
      case "inquiries":
        return <InquiriesModule darkMode={darkMode} globalQuery={globalQuery} />;
      case "media":
        return <MediaLibraryModule darkMode={darkMode} globalQuery={globalQuery} />;
      case "users":
        return <UsersModule darkMode={darkMode} currentAdminId={admin.id} />;
      case "security":
        return <SecurityAuditModule darkMode={darkMode} />;
      case "profile":
        return (
          <ProfileSettingsModule
            darkMode={darkMode}
            admin={admin}
            onAdminUpdated={refreshAdmin}
          />
        );
      default:
        return <OverviewModule darkMode={darkMode} mode="overview" />;
    }
  };

  return (
    <AdminShell
      admin={admin}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      darkMode={darkMode}
      onToggleDark={handleToggleDark}
      globalQuery={globalQuery}
      onGlobalQueryChange={setGlobalQuery}
    >
      {renderModule()}
    </AdminShell>
  );
}
