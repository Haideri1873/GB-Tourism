import React, { Suspense } from "react";
import type { Metadata } from "next";
import { CheckoutClient } from "@/components/CheckoutClient";

export const metadata: Metadata = {
  title: "Payment Checkout | ExploreGB",
  robots: { index: false, follow: false },
};

async function CheckoutLoader({
  params,
}: {
  params: Promise<{ referenceCode: string }>;
}) {
  const { referenceCode } = await params;
  return <CheckoutClient referenceCode={decodeURIComponent(referenceCode)} />;
}

export default function CheckoutPage({
  params,
}: {
  params: Promise<{ referenceCode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f9f7] flex items-center justify-center text-sm font-semibold text-[#0b4635]">
          Loading secure checkout...
        </div>
      }
    >
      <CheckoutLoader params={params} />
    </Suspense>
  );
}
