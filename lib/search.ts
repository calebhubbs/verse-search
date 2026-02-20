import db from "./db";
import { embedQuery } from "./openai";

export interface VerseResult {
  id: number;
  book: string;
  chapter: number;
  verse: number;
  text: string;
  testament: string;
  distance: number;
}

export interface SearchFilters {
  testament?: string;
  book?: string;
}

export async function searchVerses(
  query: string,
  limit = 20,
  filters?: SearchFilters
): Promise<VerseResult[]> {
  const embedding = await embedQuery(query);
  const vector = new Float32Array(embedding);

  const conditions: string[] = [];
  const params: unknown[] = [vector];

  if (filters?.testament && (filters.testament === "OT" || filters.testament === "NT")) {
    conditions.push("v.testament = ?");
    params.push(filters.testament);
  }
  if (filters?.book) {
    conditions.push("v.book = ?");
    params.push(filters.book);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const results = db
    .prepare(
      `
      SELECT
        v.id,
        v.book,
        v.chapter,
        v.verse,
        v.text,
        v.testament,
        vec_distance_cosine(e.embedding, ?) AS distance
      FROM verse_embeddings e
      JOIN verses v ON v.rowid = e.rowid
      ${whereClause}
      ORDER BY distance
      LIMIT ?
    `
    )
    .all(...params, limit) as VerseResult[];

  return results;
}

export interface BookInfo {
  book: string;
  testament: string;
  book_order: number;
}

export function getAllBooks(): BookInfo[] {
  return db
    .prepare(
      `SELECT DISTINCT book, testament, book_order
       FROM verses
       ORDER BY book_order`
    )
    .all() as BookInfo[];
}

export function getVerseCount(): number {
  const row = db.prepare("SELECT COUNT(*) as count FROM verses").get() as { count: number };
  return row.count;
}

export function getVerseByRowNumber(n: number) {
  return db
    .prepare(
      `SELECT id, book, chapter, verse, text, testament
       FROM verses
       LIMIT 1 OFFSET ?`
    )
    .get(n) as {
    id: number;
    book: string;
    chapter: number;
    verse: number;
    text: string;
    testament: string;
  } | undefined;
}

export function getVerseById(id: number) {
  return db
    .prepare(
      `SELECT id, book, chapter, verse, text, testament, book_order
       FROM verses WHERE id = ?`
    )
    .get(id) as {
    id: number;
    book: string;
    chapter: number;
    verse: number;
    text: string;
    testament: string;
    book_order: number;
  } | undefined;
}

export function getChapterVerses(book: string, chapter: number) {
  return db
    .prepare(
      `SELECT id, book, chapter, verse, text, testament
       FROM verses
       WHERE book = ? AND chapter = ?
       ORDER BY verse`
    )
    .all(book, chapter) as {
    id: number;
    book: string;
    chapter: number;
    verse: number;
    text: string;
    testament: string;
  }[];
}
