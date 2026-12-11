import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  gbPlaces,
  getPlaceBySlug,
  getNearbyPlaces,
  getNearbyHotelsForDistrict,
} from "@/data/gbPlaces";
import { PlaceDetailClient } from "@/components/PlaceDetailClient";

export function generateStaticParams() {
  // Prerender top 100 featured/photographed places at build time; remaining 1,181 render on demand
  return gbPlaces.slice(0, 100).map((p) => ({ slug: p.slug }));
}

async function PlaceDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const place = getPlaceBySlug(slug);
  if (!place) notFound();

  const nearbyPlaces = getNearbyPlaces(place, 6);
  const nearbyHotels = getNearbyHotelsForDistrict(place.district);

  return (
    <PlaceDetailClient
      place={place}
      nearbyPlaces={nearbyPlaces}
      nearbyHotels={nearbyHotels}
    />
  );
}

export default function PlaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading location details...
        </div>
      }
    >
      <PlaceDetailLoader params={params} />
    </Suspense>
  );
}
