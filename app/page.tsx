"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

interface VerseResult {
  id: number;
  book: string;
  chapter: number;
  verse: number;
  text: string;
  testament: string;
  distance: number;
  similarity: number;
}

interface BookInfo {
  book: string;
  testament: string;
  book_order: number;
}

interface VerseOfDay {
  id: number;
  book: string;
  chapter: number;
  verse: number;
  text: string;
}

const PREVIEW_LENGTH = 120;
const HISTORY_KEY = "verse-explorer-history";
const MAX_HISTORY = 10;

function getSearchHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addToSearchHistory(query: string) {
  const history = getSearchHistory().filter((q) => q !== query);
  history.unshift(query);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function clearSearchHistory() {
  localStorage.removeItem(HISTORY_KEY);
}

export default function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [testament, setTestament] = useState(searchParams.get("testament") ?? "");
  const [book, setBook] = useState(searchParams.get("book") ?? "");
  const [results, setResults] = useState<VerseResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);

  const [books, setBooks] = useState<BookInfo[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [verseOfDay, setVerseOfDay] = useState<VerseOfDay | null>(null);

  const initialSearchDone = useRef(false);

  useEffect(() => {
    fetch("/api/books")
      .then((r) => r.json())
      .then((d) => setBooks(d.books ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setHistory(getSearchHistory());
  }, []);

  useEffect(() => {
    fetch("/api/verse-of-the-day")
      .then((r) => r.json())
      .then((d) => setVerseOfDay(d.verse ?? null))
      .catch(() => {});
  }, []);

  const performSearch = useCallback(
    async (q: string, t: string, b: string) => {
      const trimmed = q.trim();
      if (!trimmed) return;

      setLoading(true);
      setError(null);
      try {
        const body: Record<string, unknown> = { query: trimmed, limit: 20 };
        if (t) body.testament = t;
        if (b) body.book = b;

        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Search failed");
        }

        const data = await res.json();
        setResults(data.results ?? []);
        setSearchedQuery(data.query ?? trimmed);
        addToSearchHistory(trimmed);
        setHistory(getSearchHistory());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search failed");
        setResults([]);
        setSearchedQuery(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (initialSearchDone.current) return;
    const q = searchParams.get("q");
    if (q?.trim()) {
      initialSearchDone.current = true;
      const t = searchParams.get("testament") ?? "";
      const b = searchParams.get("book") ?? "";
      setQuery(q);
      setTestament(t);
      setBook(b);
      performSearch(q, t, b);
    }
  }, [searchParams, performSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    const params = new URLSearchParams();
    params.set("q", q);
    if (testament) params.set("testament", testament);
    if (book) params.set("book", book);
    router.push(`/?${params.toString()}`);
    performSearch(q, testament, book);
  };

  const handleHistoryClick = (q: string) => {
    setQuery(q);
    const params = new URLSearchParams();
    params.set("q", q);
    if (testament) params.set("testament", testament);
    if (book) params.set("book", book);
    router.push(`/?${params.toString()}`);
    performSearch(q, testament, book);
  };

  const handleClearHistory = () => {
    clearSearchHistory();
    setHistory([]);
  };

  const filteredBooks = testament
    ? books.filter((b) => b.testament === testament)
    : books;

  const handleTestamentChange = (t: string) => {
    setTestament(t);
    if (book && t) {
      const valid = books.find((b) => b.book === book && b.testament === t);
      if (!valid) setBook("");
    }
  };

  const showIdle = !searchedQuery && !loading;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Search the Bible
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400">
          Search by meaning, not just keywords. Try concepts like{" "}
          <span className="text-zinc-700 dark:text-zinc-300">&ldquo;forgiveness&rdquo;</span>,{" "}
          <span className="text-zinc-700 dark:text-zinc-300">&ldquo;courage in hard times&rdquo;</span>, or{" "}
          <span className="text-zinc-700 dark:text-zinc-300">&ldquo;God&apos;s promises about the future&rdquo;</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. courage in hard times"
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-lg bg-zinc-900 px-5 py-2.5 font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? "Searching\u2026" : "Search"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-zinc-200 dark:border-zinc-700">
            {["", "OT", "NT"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTestamentChange(t)}
                className={`px-3 py-1.5 text-sm transition-colors first:rounded-l-lg last:rounded-r-lg ${
                  testament === t
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {t === "" ? "All" : t === "OT" ? "Old Testament" : "New Testament"}
              </button>
            ))}
          </div>

          <select
            value={book}
            onChange={(e) => setBook(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <option value="">All Books</option>
            {filteredBooks.map((b) => (
              <option key={b.book} value={b.book}>
                {b.book}
              </option>
            ))}
          </select>
        </div>
      </form>

      {showIdle && history.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Recent searches
            </span>
            <button
              type="button"
              onClick={handleClearHistory}
              className="text-xs text-zinc-400 transition-colors hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-300"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {history.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleHistoryClick(q)}
                className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {showIdle && verseOfDay && (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            Verse of the day
          </span>
          <Link
            href={`/verse/${verseOfDay.id}`}
            className="block rounded-lg border border-zinc-200 bg-zinc-50/50 px-5 py-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/30 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/50"
          >
            <p className="mb-2 font-medium text-zinc-900 dark:text-zinc-100">
              {verseOfDay.book} {verseOfDay.chapter}:{verseOfDay.verse}
            </p>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {verseOfDay.text}
            </p>
          </Link>
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </p>
      )}

      {searchedQuery && !loading && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {results.length === 0
              ? "No results found."
              : `${results.length} result${results.length === 1 ? "" : "s"} for \u201c${searchedQuery}\u201d`}
          </p>

          {results.length > 0 && (
            <ul className="flex flex-col gap-3">
              {results.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/verse/${r.id}`}
                    className="block rounded-lg border border-zinc-200 px-4 py-3 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/50"
                  >
                    <div className="mb-1 flex items-baseline justify-between gap-4">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {r.book} {r.chapter}:{r.verse}
                      </span>
                      <span className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">
                        {Math.round(r.similarity * 100)}% match
                      </span>
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {r.text.length > PREVIEW_LENGTH
                        ? `${r.text.slice(0, PREVIEW_LENGTH)}\u2026`
                        : r.text}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
