"use client";

import React, { Suspense, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

function PublicNavbarAndTracker() {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");
  const lastTrackedRef = useRef<string>("");

  useEffect(() => {
    if (isAdminRoute || lastTrackedRef.current === pathname) return;
    lastTrackedRef.current = pathname;
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      }),
    }).catch(() => {});
  }, [pathname, isAdminRoute]);

  if (isAdminRoute) return null;
  return <Navbar />;
}

function PublicFooterGate() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return <Footer />;
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <PublicNavbarAndTracker />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Suspense fallback={null}>
        <PublicFooterGate />
      </Suspense>
    </>
  );
}
