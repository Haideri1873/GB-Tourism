import React, { Suspense } from "react";
import { connection } from "next/server";
import { HotelsClient } from "@/components/HotelsClient";
import { getLiveHotels } from "@/lib/publicData";

async function LiveHotelsLoader() {
  await connection();
  const liveHotels = await getLiveHotels();
  return <HotelsClient liveHotels={liveHotels} />;
}

export default function HotelsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading Gilgit-Baltistan hotels...
        </div>
      }
    >
      <LiveHotelsLoader />
    </Suspense>
  );
}
