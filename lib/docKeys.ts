import type { DocCardKind } from "@/components/DocumentCard";
import type { Tier } from "./types";

export type LessonMaterialDocKey =
  | "summaryA"
  | "summaryB"
  | "summaryC"
  | "worksheetA"
  | "worksheetB"
  | "worksheetC"
  | "practiceA"
  | "practiceB"
  | "practiceC"
  | "answerKeyA"
  | "answerKeyB"
  | "answerKeyC";

const ALLOWED: Set<string> = new Set([
  "metadata",
  "summaryA",
  "summaryB",
  "summaryC",
  "worksheetA",
  "worksheetB",
  "worksheetC",
  "practiceA",
  "practiceB",
  "practiceC",
  "answerKeyA",
  "answerKeyB",
  "answerKeyC",
]);

export function isAllowedChatDocKey(k: string): k is LessonMaterialDocKey | "metadata" {
  return ALLOWED.has(k);
}

export function lessonMaterialDocKey(
  kind: DocCardKind,
  tier: Tier
): LessonMaterialDocKey {
  const s = tier === "a" ? "A" : tier === "b" ? "B" : "C";
  switch (kind) {
    case "Lesson Summary":
      return `summary${s}`;
    case "Worksheet":
      return `worksheet${s}`;
    case "Practice Set":
      return `practice${s}`;
    case "Answer Key":
      return `answerKey${s}`;
  }
}
