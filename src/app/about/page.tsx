import React, { Suspense } from "react";
import { connection } from "next/server";
import { AboutClient } from "@/components/AboutClient";
import { getLiveCmsSettings } from "@/lib/publicData";

async function LiveAboutLoader() {
  await connection();
  const cms = await getLiveCmsSettings();
  return <AboutClient cms={cms} />;
}

export default function AboutPage() {
  return (
    <Suspense fallback={<AboutClient />}>
      <LiveAboutLoader />
    </Suspense>
  );
}
