import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import {
  getLiveDestinations,
  getLiveDestinationBundle,
  getLivePlaces,
} from "@/lib/publicData";

export async function GET(req: NextRequest) {
  await connection();
  try {
    const slug = req.nextUrl.searchParams.get("slug");
    if (slug && slug.trim()) {
      const bundle = await getLiveDestinationBundle(slug.trim());
      if (!bundle.destination) {
        return NextResponse.json(
          { error: "Destination not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        ok: true,
        ...bundle,
      });
    }

    const search =
      req.nextUrl.searchParams.get("search")?.trim().toLowerCase() ?? "";
    const includePlaces = req.nextUrl.searchParams.get("includePlaces") === "1";

    let destinations = await getLiveDestinations({ includeUnpublished: false });
    if (search) {
      destinations = destinations.filter(
        (d) =>
          d.name.toLowerCase().includes(search) ||
          d.region.toLowerCase().includes(search) ||
          d.tagline.toLowerCase().includes(search) ||
          d.shortIntro.toLowerCase().includes(search)
      );
    }

    const places = includePlaces
      ? await getLivePlaces({ includeDrafts: false, search })
      : undefined;

    return NextResponse.json({
      ok: true,
      destinations,
      ...(places ? { places } : {}),
    });
  } catch (err) {
    console.error("[GET /api/destinations] error:", err);
    return NextResponse.json(
      { error: "Failed to load destinations." },
      { status: 500 }
    );
  }
}
