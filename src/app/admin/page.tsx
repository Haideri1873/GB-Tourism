import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { getCurrentAdmin } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Dashboard | ExploreGB",
  robots: { index: false, follow: false },
};

async function AdminGate({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  const params = await searchParams;
  return <AdminDashboardClient initialAdmin={admin} initialTab={params.tab} />;
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center text-sm font-medium">
          Loading ExploreGB Admin Console...
        </div>
      }
    >
      <AdminGate searchParams={searchParams} />
    </Suspense>
  );
}
