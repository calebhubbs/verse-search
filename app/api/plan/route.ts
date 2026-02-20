import { NextRequest, NextResponse } from "next/server";
import { searchVerses } from "@/lib/search";
import { openai } from "@/lib/openai";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
    const days = typeof body?.days === "number" ? Math.min(14, Math.max(3, body.days)) : 7;

    if (!topic) {
      return NextResponse.json(
        { error: "topic is required" },
        { status: 400 }
      );
    }

    const verses = await searchVerses(topic, 25);

    const verseList = verses
      .map(
        (v, i) =>
          `${i + 1}. [ID:${v.id}] ${v.book} ${v.chapter}:${v.verse} — "${v.text}"`
      )
      .join("\n");

    const prompt = `You are a Bible study planner. Using the following ${verses.length} verses (ranked by relevance to "${topic}"), create a ${days}-day reading plan.

Verses:
${verseList}

For each day, provide:
- A short theme title (3-6 words)
- A brief introduction (1-2 sentences setting up the day's focus)
- 2-4 verse IDs from the list above (use the [ID:X] numbers)

Group verses by sub-theme so each day feels cohesive. Use all or most of the provided verses.

Respond in JSON with this structure:
{
  "title": "Plan title",
  "description": "1-2 sentence overview",
  "days": [
    {
      "day": 1,
      "theme": "Theme title",
      "introduction": "Brief intro",
      "verseIds": [1, 2, 3]
    }
  ]
}`;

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

    const plan = JSON.parse(content) as {
      title: string;
      description: string;
      days: {
        day: number;
        theme: string;
        introduction: string;
        verseIds: number[];
      }[];
    };

    const verseMap = Object.fromEntries(
      verses.map((v) => [
        v.id,
        { id: v.id, book: v.book, chapter: v.chapter, verse: v.verse, text: v.text },
      ])
    );

    return NextResponse.json({ plan, verses: verseMap, topic });
  } catch (err) {
    console.error("Plan error:", err);
    return NextResponse.json(
      { error: "Failed to generate reading plan" },
      { status: 500 }
    );
  }
}
