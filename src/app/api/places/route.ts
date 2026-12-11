import { NextRequest, NextResponse } from "next/server";
import { queryPlaces } from "@/data/gbPlaces";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const district = searchParams.get("district") || "All";
  const category = searchParams.get("category") || "All";
  const q = searchParams.get("q") || "";
  const photosOnly = searchParams.get("photosOnly") === "true";
  const offset = Number.parseInt(searchParams.get("offset") || "0", 10) || 0;
  const limit = Number.parseInt(searchParams.get("limit") || "24", 10) || 24;

  const result = queryPlaces({
    district,
    category,
    q,
    photosOnly,
    offset,
    limit,
  });

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
