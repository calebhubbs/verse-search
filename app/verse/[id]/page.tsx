import Link from "next/link";
import { notFound } from "next/navigation";
import { getVerseById, getChapterVerses, searchVerses } from "@/lib/search";
import { VerseInsights } from "./VerseInsights";

export default async function VersePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const verseId = parseInt(id, 10);

  if (Number.isNaN(verseId)) {
    notFound();
  }

  const verse = getVerseById(verseId);
  if (!verse) {
    notFound();
  }

  const chapterVerses = getChapterVerses(verse.book, verse.chapter);
  const similarVerses = await searchVerses(
    `${verse.book} ${verse.chapter}:${verse.verse} - ${verse.text}`,
    11
  );
  const similarFiltered = similarVerses.filter((r) => r.id !== verseId).slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/"
        className="text-sm text-zinc-400 transition-colors hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-300"
      >
        &larr; Back to search
      </Link>

      <div className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          {verse.book} {verse.chapter}:{verse.verse}
        </h1>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 px-4 py-4 dark:border-zinc-700 dark:bg-zinc-800/30">
          {chapterVerses.map((v) => (
            <p
              key={v.id}
              className={
                v.id === verseId
                  ? "font-medium text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-600 dark:text-zinc-400"
              }
            >
              <span className="mr-2 inline-block w-8 shrink-0 text-right text-sm text-zinc-500 dark:text-zinc-500">
                {v.verse}
              </span>
              <span className={v.id === verseId ? "bg-amber-200/50 dark:bg-amber-900/30" : ""}>
                {v.text}
              </span>
            </p>
          ))}
        </div>
      </div>

      <VerseInsights verseId={verseId} similarVerses={similarFiltered} />
    </div>
  );
}
