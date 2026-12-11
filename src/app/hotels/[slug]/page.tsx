import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hotels } from "@/data/tourismData";
import { getLiveHotels } from "@/lib/publicData";
import { HotelDetailClient } from "@/components/HotelDetailClient";

export function generateStaticParams() {
  return hotels.map((h) => ({ slug: h.slug }));
}

async function HotelDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const liveHotels = await getLiveHotels({ includeUnpublished: false });
  const hotel = liveHotels.find((h) => h.slug === slug);
  if (!hotel) notFound();

  return <HotelDetailClient hotel={hotel} />;
}

export default function HotelDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading hotel rooms &amp; availability...
        </div>
      }
    >
      <HotelDetailLoader params={params} />
    </Suspense>
  );
}
