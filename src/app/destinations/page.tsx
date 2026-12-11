import React, { Suspense } from "react";
import { connection } from "next/server";
import { getLiveDestinations, getLivePlaces } from "@/lib/publicData";
import { DestinationsHubClient } from "@/components/DestinationsHubClient";

async function DestinationsHubLoader({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; district?: string }>;
}) {
  await connection();
  const [params, destinations, places] = await Promise.all([
    searchParams,
    getLiveDestinations({ includeUnpublished: false }),
    getLivePlaces({ includeDrafts: false }),
  ]);
  const initialSearch = params.q?.trim() || params.district?.trim() || "";

  return (
    <DestinationsHubClient
      destinations={destinations}
      places={places}
      initialSearch={initialSearch}
    />
  );
}

export default function DestinationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; district?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading Gilgit-Baltistan destinations...
        </div>
      }
    >
      <DestinationsHubLoader searchParams={searchParams} />
    </Suspense>
  );
}
