"use client";

/* The script's lines and the edits a person makes to them. */
import { useCallback, useState } from "react";
import type { UgcLine } from "@/db/schema/ugc";

const newId = () => Math.random().toString(36).slice(2, 10);

export function useUgcLines(initial: UgcLine[], markDirty: () => void) {
  const [lines, setLines] = useState<UgcLine[]>(initial);
  const edit = useCallback((fn: (ls: UgcLine[]) => UgcLine[]) => {
    setLines(fn);
    markDirty();
  }, [markDirty]);

  const updateLine = useCallback((id: string, patch: Partial<UgcLine>) => edit((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l))), [edit]);
  const removeLine = (id: string) => edit((ls) => ls.filter((l) => l.id !== id));
  const addLine = () => edit((ls) => [...ls, { id: newId(), speaker: "presenter", text: "" }]);
  const moveLine = (id: string, dir: -1 | 1) =>
    edit((ls) => {
      const i = ls.findIndex((l) => l.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ls.length) return ls;
      const next = [...ls];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return { lines, setLines, updateLine, removeLine, addLine, moveLine };
}
