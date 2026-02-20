import { NextRequest, NextResponse } from "next/server";
import { searchVerses, type VerseResult, type SearchFilters } from "@/lib/search";

function distanceToSimilarity(distance: number): number {
  return Math.max(0, 1 - distance / 2);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const query = typeof body?.query === "string" ? body.query.trim() : "";
    const limit = typeof body?.limit === "number" ? Math.min(50, Math.max(1, body.limit)) : 20;

    if (!query) {
      return NextResponse.json(
        { error: "query is required" },
        { status: 400 }
      );
    }

    const filters: SearchFilters = {};
    if (typeof body?.testament === "string" && body.testament) {
      filters.testament = body.testament;
    }
    if (typeof body?.book === "string" && body.book) {
      filters.book = body.book;
    }

    const results = await searchVerses(query, limit, filters);

    const resultsWithSimilarity = results.map((r: VerseResult) => ({
      ...r,
      similarity: Math.round(distanceToSimilarity(r.distance) * 100) / 100,
    }));

    return NextResponse.json({
      results: resultsWithSimilarity,
      query,
    });
  } catch (err) {
    console.error("Search error:", err);
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500 }
    );
  }
}
