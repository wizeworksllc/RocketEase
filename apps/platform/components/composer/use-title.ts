"use client";

import { useState } from "react";
import { deriveTitle, isAutoTitle, titleKind, titleProblem } from "@/lib/content-title";
import type { ComposerItem } from "./types";

/** An auto title follows the text until a person types or picks one; then it is theirs. */
export function useTitle(item: ComposerItem, timeZone: string, text: string, assetKinds: string[]) {
  const [auto, setAuto] = useState(() => isAutoTitle(item.title, item.sharedText));
  const [typed, setTyped] = useState(item.title);
  const title = auto ? deriveTitle(text, { kind: titleKind(assetKinds), at: new Date(item.createdAt), timeZone }) : typed;
  const setTitle = (value: string) => {
    setAuto(false);
    setTyped(value);
  };
  return { title, setTitle, titleAuto: auto, titleError: titleProblem(title) };
}
