import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getLivePlaceById } from "@/lib/publicData";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, "destinations:read");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const place = await getLivePlaceById(id);
  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, place });
}
