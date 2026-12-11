import React, { Suspense } from "react";
import { connection } from "next/server";
import { HomeClient } from "@/components/HomeClient";
import {
  getLiveCmsSettings,
  getLiveDestinations,
  getLiveHotels,
  getLiveTestimonials,
  getLiveTours,
} from "@/lib/publicData";

async function LiveHomeLoader() {
  await connection();
  const [cms, liveDestinations, liveHotels, liveTours, liveTestimonials] =
    await Promise.all([
      getLiveCmsSettings(),
      getLiveDestinations(),
      getLiveHotels(),
      getLiveTours(),
      getLiveTestimonials(),
    ]);

  return (
    <HomeClient
      cms={cms}
      liveDestinations={liveDestinations}
      liveHotels={liveHotels}
      liveTours={liveTours}
      liveTestimonials={liveTestimonials}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeClient />}>
      <LiveHomeLoader />
    </Suspense>
  );
}
