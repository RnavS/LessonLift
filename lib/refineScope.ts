import type { DocCardKind } from "@/components/DocumentCard";
import {
  isAllowedChatDocKey,
  lessonMaterialDocKey,
  type LessonMaterialDocKey,
} from "@/lib/docKeys";
import type { Tier } from "@/lib/types";

/** True when API returned updates for this doc only (no metadata), so the modal can stay open. */
export function isSingleCurrentDocUpdate(
  raw: Record<string, unknown>,
  docKind: DocCardKind,
  tier: Tier
): boolean {
  const keys = Object.keys(raw).filter(
    (k) => raw[k] !== undefined && raw[k] !== null
  );
  if (keys.length === 0) return false;
  if (keys.some((k) => !isAllowedChatDocKey(k))) return false;
  if (keys.includes("metadata")) return false;
  const material = keys.filter(
    (k): k is LessonMaterialDocKey =>
      isAllowedChatDocKey(k) && k !== "metadata"
  );
  if (material.length !== 1) return false;
  return material[0] === lessonMaterialDocKey(docKind, tier);
}
