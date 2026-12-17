// Loads a saved report for the public page and its preview image. Reports never change after they are
// saved, so the result is cached for as long as Next.js allows.

import { cacheLife } from "next/cache";
import { getSql } from "../db/client";
import { findReport, type SavedReport } from "./store";

export async function loadReport(id: string): Promise<SavedReport | null> {
  "use cache";
  cacheLife("max");
  const sql = getSql();
  if (!sql) return null;
  return findReport(sql, id);
}
