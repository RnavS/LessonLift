import {
  normalizeAnswerKey,
  normalizeMetadata,
  normalizePractice,
  normalizeSummary,
  normalizeWorksheet,
} from "./anthropic";
import { isAllowedChatDocKey, type LessonMaterialDocKey } from "./docKeys";
import type { LessonLiftPayload } from "./types";

export function mergeChatUpdatedDocs(
  payload: LessonLiftPayload,
  raw: Record<string, unknown>
): { next: LessonLiftPayload; pulseKeys: LessonMaterialDocKey[] } {
  let next: LessonLiftPayload = { ...payload };
  const pulseKeys: LessonMaterialDocKey[] = [];

  for (const [key, val] of Object.entries(raw)) {
    if (val === undefined || val === null) continue;
    if (!isAllowedChatDocKey(key)) continue;

    if (key === "metadata") {
      next = { ...next, metadata: normalizeMetadata(val) };
      continue;
    }

    const k = key as LessonMaterialDocKey;
    switch (k) {
      case "summaryA":
        next = {
          ...next,
          summaryA: normalizeSummary(val, next.summaryA.label),
        };
        pulseKeys.push(k);
        break;
      case "summaryB":
        next = {
          ...next,
          summaryB: normalizeSummary(val, next.summaryB.label),
        };
        pulseKeys.push(k);
        break;
      case "summaryC":
        next = {
          ...next,
          summaryC: normalizeSummary(val, next.summaryC.label),
        };
        pulseKeys.push(k);
        break;
      case "worksheetA":
        next = {
          ...next,
          worksheetA: normalizeWorksheet(val, next.worksheetA.label),
        };
        pulseKeys.push(k);
        break;
      case "worksheetB":
        next = {
          ...next,
          worksheetB: normalizeWorksheet(val, next.worksheetB.label),
        };
        pulseKeys.push(k);
        break;
      case "worksheetC":
        next = {
          ...next,
          worksheetC: normalizeWorksheet(val, next.worksheetC.label),
        };
        pulseKeys.push(k);
        break;
      case "practiceA":
        next = {
          ...next,
          practiceA: normalizePractice(val, next.practiceA.label),
        };
        pulseKeys.push(k);
        break;
      case "practiceB":
        next = {
          ...next,
          practiceB: normalizePractice(val, next.practiceB.label),
        };
        pulseKeys.push(k);
        break;
      case "practiceC":
        next = {
          ...next,
          practiceC: normalizePractice(val, next.practiceC.label),
        };
        pulseKeys.push(k);
        break;
      case "answerKeyA":
        next = {
          ...next,
          answerKeyA: normalizeAnswerKey(val, next.answerKeyA.label),
        };
        pulseKeys.push(k);
        break;
      case "answerKeyB":
        next = {
          ...next,
          answerKeyB: normalizeAnswerKey(val, next.answerKeyB.label),
        };
        pulseKeys.push(k);
        break;
      case "answerKeyC":
        next = {
          ...next,
          answerKeyC: normalizeAnswerKey(val, next.answerKeyC.label),
        };
        pulseKeys.push(k);
        break;
      default:
        break;
    }
  }

  return { next, pulseKeys };
}
