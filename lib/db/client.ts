// The database connection: Neon's HTTP driver, which suits serverless functions (no pool to keep warm).
// Returns null when DATABASE_URL is not set, so saving and sharing switch off instead of crashing.

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export type Sql = NeonQueryFunction<false, false>;

let sql: Sql | null = null;

export function getSql(): Sql | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  sql ??= neon(url);
  return sql;
}
