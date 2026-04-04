"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { DocCardKind } from "@/components/DocumentCard";
import {
  normalizeAnswerKey,
  normalizePractice,
  normalizeWorksheet,
} from "@/lib/anthropic";
import {
  answerKeyDocToHtml,
  parseAnswerKeyFromPreviewRoot,
  parsePracticeFromPreviewRoot,
  parseWorksheetFromPreviewRoot,
  practiceDocToHtml,
  worksheetDocToHtml,
} from "@/lib/previewDocHtml";
import { mergeChatUpdatedDocs } from "@/lib/chatMerge";
import { lessonMaterialDocKey, type LessonMaterialDocKey } from "@/lib/docKeys";
import { isSingleCurrentDocUpdate } from "@/lib/refineScope";
import {
  editableHtmlToMarkdown,
  markdownToEditableHtml,
} from "@/lib/summaryMarkdownHtml";
import type {
  AnswerKeyDoc,
  LessonLiftPayload,
  PracticeDoc,
  SummaryDoc,
  Tier,
  WorksheetDoc,
} from "@/lib/types";

function serializeDocuments(p: LessonLiftPayload): Record<string, unknown> {
  return {
    metadata: p.metadata,
    summaryA: p.summaryA,
    summaryB: p.summaryB,
    summaryC: p.summaryC,
    worksheetA: p.worksheetA,
    worksheetB: p.worksheetB,
    worksheetC: p.worksheetC,
    practiceA: p.practiceA,
    practiceB: p.practiceB,
    practiceC: p.practiceC,
    answerKeyA: p.answerKeyA,
    answerKeyB: p.answerKeyB,
    answerKeyC: p.answerKeyC,
  };
}

const TIERS: Tier[] = ["a", "b", "c"];

const tierStyle: Record<Tier, { main: string; light: string }> = {
  a: { main: "var(--tier-a)", light: "var(--tier-a-light)" },
  b: { main: "var(--tier-b)", light: "var(--tier-b-light)" },
  c: { main: "var(--tier-c)", light: "var(--tier-c-light)" },
};

function summaryFor(payload: LessonLiftPayload, tier: Tier): SummaryDoc {
  return tier === "a"
    ? payload.summaryA
    : tier === "b"
      ? payload.summaryB
      : payload.summaryC;
}

function worksheetFor(payload: LessonLiftPayload, tier: Tier): WorksheetDoc {
  return tier === "a"
    ? payload.worksheetA
    : tier === "b"
      ? payload.worksheetB
      : payload.worksheetC;
}

function practiceFor(payload: LessonLiftPayload, tier: Tier): PracticeDoc {
  return tier === "a"
    ? payload.practiceA
    : tier === "b"
      ? payload.practiceB
      : payload.practiceC;
}

function answerKeyFor(payload: LessonLiftPayload, tier: Tier): AnswerKeyDoc {
  return tier === "a"
    ? payload.answerKeyA
    : tier === "b"
      ? payload.answerKeyB
      : payload.answerKeyC;
}

const EDIT_INNER_CLASS =
  "min-h-[14rem] rounded-xl px-4 py-4 text-[0.95rem] leading-[1.65] outline-none transition-[border-color,box-shadow] duration-200";

function editShellStyle(
  everFocused: boolean,
  extra?: CSSProperties
): CSSProperties {
  return {
    fontFamily: "var(--font-body)",
    color: "var(--text)",
    border: everFocused
      ? "1px solid var(--border)"
      : "1px solid rgba(232, 224, 213, 0.72)",
    background: "rgba(255, 255, 255, 0.55)",
    boxShadow: everFocused
      ? "inset 0 0 0 1px rgba(45, 45, 45, 0.035)"
      : "none",
    ...extra,
  };
}

function EditHint({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <span
      className="pointer-events-none absolute top-2 right-2 z-[1] select-none text-xs opacity-65"
      style={{ color: "var(--text-muted)", fontFamily: "var(--font-body)" }}
    >
      Click to edit
    </span>
  );
}

function EditableLessonSummary({
  markdown,
  onMarkdownChange,
}: {
  markdown: string;
  onMarkdownChange: (s: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const syncedRef = useRef<string | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);
  const [everFocused, setEverFocused] = useState(false);

  useLayoutEffect(() => {
    if (!ref.current) return;
    if (syncedRef.current === null || markdown !== syncedRef.current) {
      ref.current.innerHTML = markdownToEditableHtml(markdown);
      syncedRef.current = markdown;
    }
  }, [markdown]);

  const flush = () => {
    if (!ref.current) return;
    const md = editableHtmlToMarkdown(ref.current.innerHTML);
    if (md !== syncedRef.current) {
      syncedRef.current = md;
      onMarkdownChange(md);
    }
  };

  const scheduleFlush = () => {
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(flush, 320);
  };

  return (
    <div className="relative">
      <EditHint visible={!everFocused} />
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setEverFocused(true)}
        onInput={scheduleFlush}
        onBlur={() => {
          window.clearTimeout(debounceRef.current);
          flush();
        }}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
        className={EDIT_INNER_CLASS}
        style={editShellStyle(everFocused)}
      />
    </div>
  );
}

function EditableWorksheetPreview({
  doc,
  onCommit,
  onValidationError,
}: {
  doc: WorksheetDoc;
  onCommit: (d: WorksheetDoc) => void;
  onValidationError: (message: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const syncedRef = useRef<string | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);
  const [everFocused, setEverFocused] = useState(false);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const sig = JSON.stringify(doc);
    if (
      syncedRef.current === null ||
      (sig !== syncedRef.current && document.activeElement !== ref.current)
    ) {
      ref.current.innerHTML = worksheetDocToHtml(doc);
      syncedRef.current = sig;
    }
  }, [doc]);

  const flush = () => {
    if (!ref.current) return;
    try {
      const raw = parseWorksheetFromPreviewRoot(ref.current, doc.label);
      const normalized = normalizeWorksheet(raw, doc.label);
      syncedRef.current = JSON.stringify(normalized);
      onValidationError(null);
      onCommit(normalized);
    } catch (e) {
      onValidationError(
        e instanceof Error ? e.message : "Could not save worksheet edits."
      );
    }
  };

  const scheduleFlush = () => {
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(flush, 320);
  };

  return (
    <div className="relative">
      <EditHint visible={!everFocused} />
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setEverFocused(true)}
        onInput={scheduleFlush}
        onBlur={() => {
          window.clearTimeout(debounceRef.current);
          flush();
        }}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
        className={EDIT_INNER_CLASS}
        style={editShellStyle(everFocused)}
      />
    </div>
  );
}

function EditablePracticePreview({
  doc,
  onCommit,
  onValidationError,
}: {
  doc: PracticeDoc;
  onCommit: (d: PracticeDoc) => void;
  onValidationError: (message: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const syncedRef = useRef<string | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);
  const [everFocused, setEverFocused] = useState(false);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const sig = JSON.stringify(doc);
    if (
      syncedRef.current === null ||
      (sig !== syncedRef.current && document.activeElement !== ref.current)
    ) {
      ref.current.innerHTML = practiceDocToHtml(doc);
      syncedRef.current = sig;
    }
  }, [doc]);

  const flush = () => {
    if (!ref.current) return;
    try {
      const raw = parsePracticeFromPreviewRoot(ref.current, doc.label);
      const normalized = normalizePractice(raw, doc.label);
      syncedRef.current = JSON.stringify(normalized);
      onValidationError(null);
      onCommit(normalized);
    } catch (e) {
      onValidationError(
        e instanceof Error ? e.message : "Could not save practice edits."
      );
    }
  };

  const scheduleFlush = () => {
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(flush, 320);
  };

  return (
    <div className="relative">
      <EditHint visible={!everFocused} />
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setEverFocused(true)}
        onInput={scheduleFlush}
        onBlur={() => {
          window.clearTimeout(debounceRef.current);
          flush();
        }}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
        className={EDIT_INNER_CLASS}
        style={editShellStyle(everFocused)}
      />
    </div>
  );
}

function EditableAnswerKeyPreview({
  doc,
  onCommit,
  onValidationError,
}: {
  doc: AnswerKeyDoc;
  onCommit: (d: AnswerKeyDoc) => void;
  onValidationError: (message: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const syncedRef = useRef<string | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);
  const [everFocused, setEverFocused] = useState(false);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const sig = JSON.stringify(doc);
    if (
      syncedRef.current === null ||
      (sig !== syncedRef.current && document.activeElement !== ref.current)
    ) {
      ref.current.innerHTML = answerKeyDocToHtml(doc);
      syncedRef.current = sig;
    }
  }, [doc]);

  const flush = () => {
    if (!ref.current) return;
    try {
      const raw = parseAnswerKeyFromPreviewRoot(ref.current, doc.label);
      const normalized = normalizeAnswerKey(raw, doc.label);
      syncedRef.current = JSON.stringify(normalized);
      onValidationError(null);
      onCommit(normalized);
    } catch (e) {
      onValidationError(
        e instanceof Error ? e.message : "Could not save answer key edits."
      );
    }
  };

  const scheduleFlush = () => {
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(flush, 320);
  };

  return (
    <div className="relative">
      <EditHint visible={!everFocused} />
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setEverFocused(true)}
        onInput={scheduleFlush}
        onBlur={() => {
          window.clearTimeout(debounceRef.current);
          flush();
        }}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
        className={EDIT_INNER_CLASS}
        style={editShellStyle(everFocused)}
      />
    </div>
  );
}

export type PreviewModalProps = {
  open: boolean;
  onClose: () => void;
  docKind: DocCardKind;
  initialTier: Tier;
  payload: LessonLiftPayload;
  onDownloadTier: (tier: Tier) => void;
  onRefineSingle: (next: LessonLiftPayload) => void;
  onRefineMulti: (args: {
    next: LessonLiftPayload;
    pulseKeys: LessonMaterialDocKey[];
    toastMessage: string;
  }) => void;
  onRegenerateTier: (tier: Tier) => Promise<void>;
  onPatchSummaryContent: (tier: Tier, content: string) => void;
  onPatchWorksheetContent: (tier: Tier, doc: WorksheetDoc) => void;
  onPatchPracticeContent: (tier: Tier, doc: PracticeDoc) => void;
  onPatchAnswerKeyContent: (tier: Tier, doc: AnswerKeyDoc) => void;
};

type RefineBanner =
  | null
  | "updated"
  | { error: string }
  | { info: string };

export function PreviewModal({
  open,
  onClose,
  docKind,
  initialTier,
  payload,
  onDownloadTier,
  onRefineSingle,
  onRefineMulti,
  onRegenerateTier,
  onPatchSummaryContent,
  onPatchWorksheetContent,
  onPatchPracticeContent,
  onPatchAnswerKeyContent,
}: PreviewModalProps) {
  const [tier, setTier] = useState<Tier>(initialTier);
  const [regenBusy, setRegenBusy] = useState(false);
  const [refineInput, setRefineInput] = useState("");
  const [refineSending, setRefineSending] = useState(false);
  const [refineBanner, setRefineBanner] = useState<RefineBanner>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const payloadRef = useRef(payload);
  payloadRef.current = payload;

  useEffect(() => {
    setEditError(null);
  }, [tier]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const ts = tierStyle[tier];

  function tierLabel(t: Tier): string {
    if (docKind === "Lesson Summary") return summaryFor(payload, t).label;
    if (docKind === "Worksheet") return worksheetFor(payload, t).label;
    if (docKind === "Practice Set") return practiceFor(payload, t).label;
    return answerKeyFor(payload, t).label;
  }

  async function handleRegenerate() {
    if (regenBusy) return;
    setRegenBusy(true);
    try {
      await onRegenerateTier(tier);
    } finally {
      setRegenBusy(false);
    }
  }

  async function sendRefine() {
    const text = refineInput.trim();
    if (!text || refineSending) return;
    setRefineInput("");
    setRefineBanner(null);
    setEditError(null);
    setRefineSending(true);
    try {
      const base = payloadRef.current;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: text,
          currentDocuments: serializeDocuments(base),
          metadata: base.metadata,
          chatHistory: [],
          teacherContext: base.pipeline.teacherContext,
          focusMaterialKey: lessonMaterialDocKey(docKind, tier),
          focusDocumentLabel: `${docKind} — ${tierLabel(tier)}`,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        updatedDocs?: Record<string, unknown>;
      };
      if (!res.ok || !json.ok) throw new Error("fail");
      const assistantText =
        typeof json.message === "string" && json.message.trim()
          ? json.message.trim()
          : "Done.";
      const raw = json.updatedDocs;
      const hasDocUpdates =
        raw &&
        typeof raw === "object" &&
        !Array.isArray(raw) &&
        Object.keys(raw).length > 0;
      if (!hasDocUpdates) {
        setRefineBanner({ info: assistantText });
        window.setTimeout(() => setRefineBanner(null), 4200);
        return;
      }
      const rawRecord = raw as Record<string, unknown>;
      try {
        const { next, pulseKeys } = mergeChatUpdatedDocs(base, rawRecord);
        const single = isSingleCurrentDocUpdate(rawRecord, docKind, tier);
        if (single) {
          onRefineSingle(next);
          setRefineBanner("updated");
          window.setTimeout(() => setRefineBanner(null), 2600);
        } else {
          const n = pulseKeys.length;
          const toastMessage =
            n > 0
              ? `Updated ${n} document${n === 1 ? "" : "s"} ✓`
              : assistantText;
          onRefineMulti({ next, pulseKeys, toastMessage });
        }
      } catch {
        setRefineBanner({
          error:
            "Couldn’t apply those edits — try a smaller change or one topic at a time.",
        });
      }
    } catch {
      setRefineBanner({
        error: "Something went wrong — please try again.",
      });
    } finally {
      setRefineSending(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.5)" }}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex max-h-[min(92vh,900px)] w-full max-w-[800px] flex-col overflow-hidden rounded-2xl shadow-xl"
        style={{
          background: "#fffef9",
          border: "2px dashed var(--border)",
          boxShadow: "8px 8px 0 rgba(0,0,0,0.08)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-modal-title"
      >
        <div
          className="flex shrink-0 items-start justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="preview-modal-title"
                className="text-xl sm:text-2xl"
                style={{ fontFamily: "var(--font-display)", color: "var(--text)" }}
              >
                {docKind}
              </h2>
              <button
                type="button"
                onClick={() => void handleRegenerate()}
                disabled={regenBusy}
                className="inline-flex border-0 bg-transparent p-0 text-xl leading-none transition-opacity hover:opacity-80 disabled:opacity-40"
                style={{ color: ts.main }}
                title="Regenerate this document"
                aria-label="Regenerate this document"
              >
                <span aria-hidden>{regenBusy ? "…" : "↻"}</span>
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {TIERS.map((t) => {
                const active = t === tier;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTier(t)}
                    className="rounded-full px-3 py-1.5 text-sm font-bold transition-colors"
                    style={{
                      fontFamily: "var(--font-body)",
                      background: active ? tierStyle[t].main : "transparent",
                      color: active ? "#fff" : "var(--text)",
                      border: active ? "none" : "2px solid var(--border)",
                      boxShadow: active ? "2px 2px 0 rgba(0,0,0,0.06)" : "none",
                    }}
                  >
                    {tierLabel(t)}
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border-0 bg-transparent px-2 py-1 text-2xl leading-none text-[var(--text-muted)] hover:text-[var(--text)]"
            aria-label="Close preview"
          >
            ×
          </button>
        </div>

        <div
          className="min-h-0 flex-1 overflow-y-auto px-5 py-5"
          style={{
            fontFamily: "var(--font-body)",
            background: ts.light,
          }}
        >
          {editError ? (
            <p
              className="mb-3 text-sm font-medium text-red-800"
              style={{ fontFamily: "var(--font-body)" }}
              role="alert"
            >
              {editError}
            </p>
          ) : null}
          {docKind === "Lesson Summary" ? (
            <EditableLessonSummary
              key={tier}
              markdown={summaryFor(payload, tier).content}
              onMarkdownChange={(md) => {
                setEditError(null);
                onPatchSummaryContent(tier, md);
              }}
            />
          ) : null}
          {docKind === "Worksheet" ? (
            <EditableWorksheetPreview
              key={`w-${tier}`}
              doc={worksheetFor(payload, tier)}
              onCommit={(d) => {
                setEditError(null);
                onPatchWorksheetContent(tier, d);
              }}
              onValidationError={setEditError}
            />
          ) : null}
          {docKind === "Practice Set" ? (
            <EditablePracticePreview
              key={`p-${tier}`}
              doc={practiceFor(payload, tier)}
              onCommit={(d) => {
                setEditError(null);
                onPatchPracticeContent(tier, d);
              }}
              onValidationError={setEditError}
            />
          ) : null}
          {docKind === "Answer Key" ? (
            <EditableAnswerKeyPreview
              key={`k-${tier}`}
              doc={answerKeyFor(payload, tier)}
              onCommit={(d) => {
                setEditError(null);
                onPatchAnswerKeyContent(tier, d);
              }}
              onValidationError={setEditError}
            />
          ) : null}
        </div>

        <div
          className="shrink-0 border-t px-5 py-3"
          style={{ borderColor: "var(--border)", background: "var(--card-bg)" }}
        >
          {refineBanner === "updated" ? (
            <p
              className="mb-2 text-sm font-semibold text-[var(--text)]"
              style={{ fontFamily: "var(--font-body)" }}
              role="status"
            >
              Updated! ✓
            </p>
          ) : null}
          {refineBanner && typeof refineBanner === "object" && "error" in refineBanner ? (
            <p
              className="mb-2 text-sm font-medium text-red-800"
              style={{ fontFamily: "var(--font-body)" }}
              role="alert"
            >
              {refineBanner.error}
            </p>
          ) : null}
          {refineBanner && typeof refineBanner === "object" && "info" in refineBanner ? (
            <p
              className="mb-2 text-sm leading-snug text-[var(--text-muted)]"
              style={{ fontFamily: "var(--font-body)" }}
            >
              {refineBanner.info}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={refineInput}
              onChange={(e) => setRefineInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendRefine();
                }
              }}
              disabled={refineSending}
              placeholder="Refine this document… e.g. make this simpler, add more analogies"
              className="min-w-0 flex-1 rounded-lg border-2 px-3 py-2 text-sm outline-none focus:border-[var(--tier-b)] disabled:opacity-50"
              style={{
                fontFamily: "var(--font-body)",
                borderColor: "var(--border)",
                background: "#fffef9",
                color: "var(--text)",
              }}
            />
            {refineSending ? (
              <span
                className="inline-block size-5 shrink-0 animate-spin rounded-full border-2 border-[var(--text-muted)] border-t-transparent"
                aria-hidden
              />
            ) : null}
            <button
              type="button"
              onClick={() => void sendRefine()}
              disabled={refineSending || !refineInput.trim()}
              className="shrink-0 rounded-lg px-3 py-2 font-bold transition-opacity disabled:opacity-40"
              style={{
                fontFamily: "var(--font-body)",
                background: "var(--cta)",
                color: "var(--text)",
                minWidth: "44px",
              }}
              aria-label="Send refinement"
            >
              ➤
            </button>
          </div>
        </div>

        <div
          className="shrink-0 border-t px-5 py-4"
          style={{ borderColor: "var(--border)", background: "var(--card-bg)" }}
        >
          <button
            type="button"
            onClick={() => onDownloadTier(tier)}
            className="w-full rounded-[0.75rem] py-3 text-sm font-bold"
            style={{
              fontFamily: "var(--font-body)",
              background: "var(--cta)",
              color: "var(--text)",
              border: `2px solid ${ts.main}`,
            }}
          >
            Download PDF ({tierLabel(tier)})
          </button>
        </div>
      </div>
    </div>
  );
}
