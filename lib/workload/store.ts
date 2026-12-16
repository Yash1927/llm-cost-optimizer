// Keeps the workload in the browser's storage so a reload never loses what someone typed.
// Built on useSyncExternalStore: the server renders the example, the browser then shows the saved
// workload, and React handles the switch without a hydration mismatch.

import { useSyncExternalStore } from "react";
import type { WorkloadLine } from "../engine/types";
import { EXAMPLE_WORKLOAD } from "./defaults";
import { workloadSchema } from "./schema";

const STORAGE_KEY = "tokentrim.workload.v1";

let current: WorkloadLine[] | null = null;
const listeners = new Set<() => void>();

function load(): WorkloadLine[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = workloadSchema.safeParse(JSON.parse(saved));
      if (parsed.success) return parsed.data;
    }
  } catch {
    // Storage blocked or broken JSON: fall back to the example below.
  }
  return EXAMPLE_WORKLOAD;
}

function getSnapshot(): WorkloadLine[] {
  current ??= load();
  return current;
}

function getServerSnapshot(): WorkloadLine[] {
  return EXAMPLE_WORKLOAD;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab changed the workload: read it again.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    current = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setWorkload(next: WorkloadLine[]): void {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or a full disk: keep working from memory.
  }
  listeners.forEach((listener) => listener());
}

export function useWorkload(): WorkloadLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
