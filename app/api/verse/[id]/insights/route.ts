import { NextRequest, NextResponse } from "next/server";
import { getVerseById } from "@/lib/search";
import { openai } from "@/lib/openai";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const verseId = parseInt(id, 10);

    if (Number.isNaN(verseId)) {
      return NextResponse.json(
        { error: "Invalid verse id" },
        { status: 400 }
      );
    }

    const verse = getVerseById(verseId);
    if (!verse) {
      return NextResponse.json(
        { error: "Verse not found" },
        { status: 404 }
      );
    }

    const reference = `${verse.book} ${verse.chapter}:${verse.verse}`;
    const prompt = `You are a Bible study resource. For ${reference} — "${verse.text}":

1. Eastern perspective: 2–3 sentences on how Middle Eastern culture shapes this passage (honor-shame, kinship, land, covenant, ancient Near Eastern context).
2. Historical context: 1–2 sentences on setting, events, or original audience.
3. Connections: 2–3 related passages (OT or NT) with brief note on the link (e.g., "Isaiah 40:31 — same theme of waiting on the Lord").
4. Reflect: One question or angle to explore further.

Keep each section brief. No doctrinal debate — focus on context and reflection.

Respond in JSON with keys: easternPerspective, historicalContext, connections, reflect.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You respond only with valid JSON. No markdown, no code blocks, no extra text.",
        },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    const insights = JSON.parse(content) as {
      easternPerspective?: string;
      historicalContext?: string;
      connections?: string;
      reflect?: string;
    };

    return NextResponse.json({
      reference,
      insights,
    });
  } catch (err) {
    console.error("Insights error:", err);
    return NextResponse.json(
      { error: "Failed to generate insights" },
      { status: 500 }
    );
  }
}
