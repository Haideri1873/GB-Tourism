import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { tourPackages } from "@/data/tourismData";
import { getLiveTourBySlug, incrementTourView } from "@/lib/publicData";
import { PackageDetailClient } from "@/components/PackageDetailClient";

export function generateStaticParams() {
  return tourPackages.map((p) => ({ slug: p.slug }));
}

async function LivePackageDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const liveTour = await getLiveTourBySlug(slug);
  if (!liveTour) {
    const fallback = tourPackages.find((p) => p.slug === slug);
    if (!fallback) notFound();
    return <PackageDetailClient pkg={fallback} />;
  }

  await incrementTourView(slug);
  return <PackageDetailClient pkg={liveTour} />;
}

export default function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading tour itinerary...
        </div>
      }
    >
      <LivePackageDetailLoader params={params} />
    </Suspense>
  );
}
