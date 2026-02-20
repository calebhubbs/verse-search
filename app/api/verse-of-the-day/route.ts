import { NextResponse } from "next/server";
import { getVerseCount, getVerseByRowNumber } from "@/lib/search";

export async function GET() {
  try {
    const total = getVerseCount();
    const now = new Date();
    const epoch = new Date(2000, 0, 1);
    const daysSinceEpoch = Math.floor(
      (now.getTime() - epoch.getTime()) / (1000 * 60 * 60 * 24)
    );
    const offset = daysSinceEpoch % total;
    const verse = getVerseByRowNumber(offset);

    if (!verse) {
      return NextResponse.json(
        { error: "Could not find verse" },
        { status: 500 }
      );
    }

    return NextResponse.json({ verse });
  } catch (err) {
    console.error("Verse of the day error:", err);
    return NextResponse.json(
      { error: "Failed to load verse of the day" },
      { status: 500 }
    );
  }
}
