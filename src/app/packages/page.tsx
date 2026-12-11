import React, { Suspense } from "react";
import { connection } from "next/server";
import { getLiveTours } from "@/lib/publicData";
import { PackagesClient } from "@/components/PackagesClient";

async function LivePackagesLoader() {
  await connection();
  const tours = await getLiveTours({ includeUnpublished: false });
  return <PackagesClient initialPackages={tours} />;
}

export default function PackagesPage() {
  return (
    <Suspense fallback={<PackagesClient />}>
      <LivePackagesLoader />
    </Suspense>
  );
}
