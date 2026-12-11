import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { destinations } from "@/data/tourismData";
import { getLiveDestinationBundle } from "@/lib/publicData";
import { DestinationDetailClient } from "@/components/DestinationDetailClient";

const MAIN_DESTINATION_SLUGS = [
  "khaplu",
  "skardu",
  "shigar",
  "gilgit",
  "hunza",
  "nagar",
  "astore",
  "ghizer",
  "ghanche",
  "diamer",
  "other-destinations",
];

export function generateStaticParams() {
  const slugs = Array.from(
    new Set([...MAIN_DESTINATION_SLUGS, ...destinations.map((d) => d.slug)])
  );
  return slugs.map((slug) => ({ slug }));
}

async function DestinationDetailLoader({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  await connection();
  const { slug } = await params;
  const query = await searchParams;
  const bundle = await getLiveDestinationBundle(slug);

  if (!bundle.destination) {
    notFound();
  }

  const dest = bundle.destination;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: dest.name,
    description: dest.description,
    touristType: dest.tagline,
    geo: {
      "@type": "GeoCoordinates",
      addressCountry: dest.country || "PK",
      addressRegion: dest.region,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DestinationDetailClient
        destination={dest}
        places={bundle.places}
        hotels={bundle.hotels}
        tours={bundle.tours}
        relatedDestinations={bundle.relatedDestinations}
        initialCategory={query.category || "All"}
      />
    </>
  );
}

export default function DestinationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading destination guide...
        </div>
      }
    >
      <DestinationDetailLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
