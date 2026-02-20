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

export async function searchVerses(
  query: string,
  limit = 20
): Promise<VerseResult[]> {
  const embedding = await embedQuery(query);
  const vector = new Float32Array(embedding);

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
      ORDER BY distance
      LIMIT ?
    `
    )
    .all(vector, limit) as VerseResult[];

  return results;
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
