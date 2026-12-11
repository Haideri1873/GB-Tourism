import React, { Suspense } from "react";
import { queryPlaces } from "@/data/gbPlaces";
import { PlacesDirectoryClient } from "@/components/PlacesDirectoryClient";

export default function PlacesDirectoryPage() {
  const initial = queryPlaces({ limit: 24, offset: 0 });
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading Gilgit-Baltistan places database...
        </div>
      }
    >
      <PlacesDirectoryClient
        initialItems={initial.items}
        initialTotal={initial.total}
      />
    </Suspense>
  );
}
