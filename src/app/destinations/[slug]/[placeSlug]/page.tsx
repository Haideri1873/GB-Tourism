import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getLivePlaceDetail } from "@/lib/publicData";
import { DestinationPlaceDetailClient } from "@/components/DestinationPlaceDetailClient";

async function PlaceDetailLoader({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; placeSlug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  await connection();
  const { slug, placeSlug } = await params;
  const query = await searchParams;

  let includeDrafts = false;
  if (query.preview === "1") {
    const admin = await getCurrentAdmin();
    if (admin) {
      includeDrafts = true;
    }
  }

  const bundle = await getLivePlaceDetail(slug, placeSlug, { includeDrafts });
  if (!bundle) {
    notFound();
  }

  const { destination, place, nearbyPlaces, relatedPlaces, hotels, tours } =
    bundle;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: place.name,
    description: place.shortIntro || place.description,
    image: place.gallery.length > 0 ? place.gallery : [place.featuredImage],
    address: {
      "@type": "PostalAddress",
      addressLocality: destination.name,
      addressRegion: destination.region,
      addressCountry: "PK",
    },
    ...(place.latitude !== null && place.longitude !== null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: place.latitude,
            longitude: place.longitude,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DestinationPlaceDetailClient
        destination={destination}
        place={place}
        nearbyPlaces={nearbyPlaces}
        relatedPlaces={relatedPlaces}
        hotels={hotels}
        tours={tours}
        isDraftPreview={place.status === "Draft"}
      />
    </>
  );
}

export default function TouristPlaceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; placeSlug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading tourist place guide...
        </div>
      }
    >
      <PlaceDetailLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
