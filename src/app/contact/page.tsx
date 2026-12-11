import React, { Suspense } from "react";
import { connection } from "next/server";
import { ContactClient } from "@/components/ContactClient";
import { getLiveCmsSettings } from "@/lib/publicData";

async function LiveContactLoader() {
  await connection();
  const cms = await getLiveCmsSettings();
  return <ContactClient cms={cms} />;
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading contact desk...
        </div>
      }
    >
      <LiveContactLoader />
    </Suspense>
  );
}
