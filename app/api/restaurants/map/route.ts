import { NextResponse } from "next/server";
import { getRestaurantData } from "@/lib/server/restaurant-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getRestaurantData();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Restaurant data could not be loaded.";
    console.error("GET /api/restaurants/map failed:", message);
    return NextResponse.json({ error: "Restaurant data source is unavailable.", details: message }, { status: 502 });
  }
}
