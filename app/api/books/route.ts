import { NextResponse } from "next/server";
import { getAllBooks } from "@/lib/search";

export async function GET() {
  try {
    const books = getAllBooks();
    return NextResponse.json({ books });
  } catch (err) {
    console.error("Books error:", err);
    return NextResponse.json(
      { error: "Failed to load books" },
      { status: 500 }
    );
  }
}
