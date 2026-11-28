import { NextResponse } from "next/server";
import { getRestaurantData } from "@/lib/server/restaurant-data";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const data = await getRestaurantData();
    const { restaurants } = data;
    const restaurant = restaurants.find((item) => item.id === id);
    if (!restaurant) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    return NextResponse.json({ dataSource: data.dataSource, restaurant }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Restaurant data could not be loaded.";
    console.error("GET /api/restaurants/[id] failed:", message);
    return NextResponse.json({ error: "Restaurant data source is unavailable.", details: message }, { status: 502 });
  }
}
