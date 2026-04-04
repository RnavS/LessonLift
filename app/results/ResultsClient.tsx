"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AtAGlance } from "@/components/AtAGlance";
import type { DocCardKind } from "@/components/DocumentCard";
import { DocumentCard } from "@/components/DocumentCard";
import { PreviewModal } from "@/components/PreviewModal";
import { lessonMaterialDocKey, type LessonMaterialDocKey } from "@/lib/docKeys";
import { downloadAllZip } from "@/lib/generateZip";
import {
  downloadLessonDocument,
  fileNameForTier,
} from "@/lib/saveLessonDocument";
import type {
  AnswerKeyDoc,
  LessonLiftPayload,
  PracticeDoc,
  RegenerateDocType,
  Tier,
  WorksheetDoc,
} from "@/lib/types";
import { SESSION_RESULTS_KEY } from "@/lib/types";

function docKindToRegenType(kind: DocCardKind): RegenerateDocType {
  switch (kind) {
    case "Lesson Summary":
      return "summary";
    case "Worksheet":
      return "worksheet";
    case "Practice Set":
      return "practice";
    case "Answer Key":
      return "answerkey";
  }
}

function isDocWithLabel(v: unknown): v is { label: string } {
  return (
    !!v &&
    typeof v === "object" &&
    typeof (v as { label?: unknown }).label === "string"
  );
}

function isWorksheetDoc(v: unknown): boolean {
  if (!isDocWithLabel(v)) return false;
  const ex = (v as { exercises?: unknown }).exercises;
  return Array.isArray(ex) && ex.length > 0;
}

function isPracticeDoc(v: unknown): boolean {
  if (!isDocWithLabel(v)) return false;
  const q = (v as { questions?: unknown }).questions;
  return Array.isArray(q) && q.length > 0;
}

function isSummaryDoc(v: unknown): boolean {
  if (!isDocWithLabel(v)) return false;
  const c = (v as { content?: unknown }).content;
  return typeof c === "string" && c.trim().length > 0;
}

function isAnswerKeyDoc(v: unknown): boolean {
  if (!isDocWithLabel(v)) return false;
  const o = v as { worksheetAnswers?: unknown; practiceAnswers?: unknown };
  return Array.isArray(o.worksheetAnswers) && Array.isArray(o.practiceAnswers);
}

function isPipeline(v: unknown): v is LessonLiftPayload["pipeline"] {
  if (!v || typeof v !== "object") return false;
  const p = v as Record<string, unknown>;
  return (
    (p.inputType === "file" || p.inputType === "topic") &&
    typeof p.teacherContext === "string"
  );
}

function parseStoredPayload(raw: string): LessonLiftPayload | null {
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== "object") return null;
    const p = data as Record<string, unknown>;
    if (!isPipeline(p.pipeline)) return null;
    if (
      !isSummaryDoc(p.summaryA) ||
      !isSummaryDoc(p.summaryB) ||
      !isSummaryDoc(p.summaryC) ||
      !isWorksheetDoc(p.worksheetA) ||
      !isWorksheetDoc(p.worksheetB) ||
      !isWorksheetDoc(p.worksheetC) ||
      !isPracticeDoc(p.practiceA) ||
      !isPracticeDoc(p.practiceB) ||
      !isPracticeDoc(p.practiceC) ||
      !isAnswerKeyDoc(p.answerKeyA) ||
      !isAnswerKeyDoc(p.answerKeyB) ||
      !isAnswerKeyDoc(p.answerKeyC)
    ) {
      return null;
    }
    return data as LessonLiftPayload;
  } catch {
    return null;
  }
}

type LoadState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "invalid" }
  | { status: "ready"; payload: LessonLiftPayload };

function DocSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-12">
      <h2
        className="mb-2 text-xl tracking-tight sm:text-2xl"
        style={{
          fontFamily: "var(--font-body)",
          fontWeight: 800,
          color: "var(--text)",
        }}
      >
        {title}
      </h2>
      <div
        className="mb-5 h-px w-full rounded-full opacity-90"
        style={{
          background:
            "linear-gradient(90deg, var(--tier-a) 0%, var(--cta) 35%, var(--tier-c) 70%, var(--border) 100%)",
        }}
        aria-hidden
      />
      <div className="grid gap-4 md:grid-cols-3">{children}</div>
    </section>
  );
}

export default function ResultsClient() {
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    docKind: DocCardKind;
    tier: Tier;
  } | null>(null);
  const [pulseKeys, setPulseKeys] = useState<Set<LessonMaterialDocKey>>(
    () => new Set()
  );
  const confettiFired = useRef(false);
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const raw = sessionStorage.getItem(SESSION_RESULTS_KEY);
      if (!raw) {
        setLoad({ status: "empty" });
        return;
      }
      const payload = parseStoredPayload(raw);
      if (!payload) {
        setLoad({ status: "invalid" });
        return;
      }
      setLoad({ status: "ready", payload });
    });
  }, []);

  useEffect(() => {
    if (load.status !== "ready" || confettiFired.current) return;
    confettiFired.current = true;
    void import("canvas-confetti").then((mod) => {
      mod.default({
        particleCount: 120,
        spread: 80,
        colors: ["#F2A7BB", "#C4B5F4", "#A8D5B5", "#F9D56E"],
        origin: { y: 0.6 },
      });
    });
  }, [load.status]);

  const persist = useCallback((payload: LessonLiftPayload) => {
    sessionStorage.setItem(SESSION_RESULTS_KEY, JSON.stringify(payload));
    setLoad({ status: "ready", payload });
  }, []);

  const patchSummaryContent = useCallback((tier: Tier, content: string) => {
    setLoad((prev) => {
      if (prev.status !== "ready") return prev;
      const p = prev.payload;
      const next: LessonLiftPayload = { ...p };
      if (tier === "a") next.summaryA = { ...p.summaryA, content };
      else if (tier === "b") next.summaryB = { ...p.summaryB, content };
      else next.summaryC = { ...p.summaryC, content };
      sessionStorage.setItem(SESSION_RESULTS_KEY, JSON.stringify(next));
      return { status: "ready", payload: next };
    });
  }, []);

  const patchWorksheetContent = useCallback((tier: Tier, doc: WorksheetDoc) => {
    setLoad((prev) => {
      if (prev.status !== "ready") return prev;
      const p = prev.payload;
      const next: LessonLiftPayload = { ...p };
      if (tier === "a") next.worksheetA = doc;
      else if (tier === "b") next.worksheetB = doc;
      else next.worksheetC = doc;
      sessionStorage.setItem(SESSION_RESULTS_KEY, JSON.stringify(next));
      return { status: "ready", payload: next };
    });
  }, []);

  const patchPracticeContent = useCallback((tier: Tier, doc: PracticeDoc) => {
    setLoad((prev) => {
      if (prev.status !== "ready") return prev;
      const p = prev.payload;
      const next: LessonLiftPayload = { ...p };
      if (tier === "a") next.practiceA = doc;
      else if (tier === "b") next.practiceB = doc;
      else next.practiceC = doc;
      sessionStorage.setItem(SESSION_RESULTS_KEY, JSON.stringify(next));
      return { status: "ready", payload: next };
    });
  }, []);

  const patchAnswerKeyContent = useCallback((tier: Tier, doc: AnswerKeyDoc) => {
    setLoad((prev) => {
      if (prev.status !== "ready") return prev;
      const p = prev.payload;
      const next: LessonLiftPayload = { ...p };
      if (tier === "a") next.answerKeyA = doc;
      else if (tier === "b") next.answerKeyB = doc;
      else next.answerKeyC = doc;
      sessionStorage.setItem(SESSION_RESULTS_KEY, JSON.stringify(next));
      return { status: "ready", payload: next };
    });
  }, []);

  const triggerPulse = useCallback((keys: LessonMaterialDocKey[]) => {
    if (pulseTimer.current) clearTimeout(pulseTimer.current);
    setPulseKeys(new Set(keys));
    pulseTimer.current = setTimeout(() => {
      setPulseKeys(new Set());
      pulseTimer.current = null;
    }, 1400);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 4200);
  }, []);

  const onRefineSingle = useCallback(
    (next: LessonLiftPayload) => {
      persist(next);
    },
    [persist]
  );

  const onRefineMulti = useCallback(
    (args: {
      next: LessonLiftPayload;
      pulseKeys: LessonMaterialDocKey[];
      toastMessage: string;
    }) => {
      persist(args.next);
      setPreview(null);
      if (args.pulseKeys.length) triggerPulse(args.pulseKeys);
      showToast(args.toastMessage);
    },
    [persist, triggerPulse, showToast]
  );

  const payload = load.status === "ready" ? load.payload : null;

  const pdfMeta = payload
    ? {
      teacherName: payload.metadata.teacherName,
      subject: payload.metadata.subject,
      gradeLevel: payload.metadata.gradeLevel,
    }
    : undefined;

  const onDownloadAll = useCallback(async () => {
    if (!payload) return;
    await downloadAllZip(payload);
  }, [payload]);

  const onPrintAll = useCallback(() => {
    window.open("/print", "_blank", "noopener,noreferrer");
  }, []);

  const onRegenerate = useCallback(
    async (kind: DocCardKind, tier: Tier) => {
      if (!payload) return;
      const docType = docKindToRegenType(kind);
      const key = `${kind}-${tier}`;
      setBusy(key);
      try {
        const res = await fetch("/api/regenerate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            docType,
            tier,
            teacherContext: payload.pipeline.teacherContext,
            metadata: payload.metadata,
            inputType: payload.pipeline.inputType,
            lessonPlanText: payload.pipeline.lessonPlanText,
            topic: payload.pipeline.topic,
            gradeLevel: payload.pipeline.gradeLevel,
            summaryA: payload.summaryA,
            summaryB: payload.summaryB,
            summaryC: payload.summaryC,
            worksheetA: payload.worksheetA,
            worksheetB: payload.worksheetB,
            worksheetC: payload.worksheetC,
            practiceA: payload.practiceA,
            practiceB: payload.practiceB,
            practiceC: payload.practiceC,
          }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          docType: RegenerateDocType;
          doc: unknown;
        };
        if (!res.ok || !json.ok) throw new Error("fail");

        const next = { ...payload };
        if (json.docType === "summary") {
          if (tier === "a") next.summaryA = json.doc as typeof payload.summaryA;
          if (tier === "b") next.summaryB = json.doc as typeof payload.summaryB;
          if (tier === "c") next.summaryC = json.doc as typeof payload.summaryC;
        } else if (json.docType === "worksheet") {
          if (tier === "a")
            next.worksheetA = json.doc as typeof payload.worksheetA;
          if (tier === "b")
            next.worksheetB = json.doc as typeof payload.worksheetB;
          if (tier === "c")
            next.worksheetC = json.doc as typeof payload.worksheetC;
        } else if (json.docType === "practice") {
          if (tier === "a") next.practiceA = json.doc as typeof payload.practiceA;
          if (tier === "b") next.practiceB = json.doc as typeof payload.practiceB;
          if (tier === "c") next.practiceC = json.doc as typeof payload.practiceC;
        } else {
          if (tier === "a")
            next.answerKeyA = json.doc as typeof payload.answerKeyA;
          if (tier === "b")
            next.answerKeyB = json.doc as typeof payload.answerKeyB;
          if (tier === "c")
            next.answerKeyC = json.doc as typeof payload.answerKeyC;
        }
        persist(next);
      } catch {
        alert("Something went wrong — please try again.");
      } finally {
        setBusy(null);
      }
    },
    [payload, persist]
  );

  if (load.status === "loading") {
    return (
      <div
        className="ll-page flex min-h-[50vh] flex-col items-center justify-center text-center"
        style={{ background: "var(--bg)" }}
      >
        <div className="ll-pencil-wrap mb-4 text-4xl" aria-hidden>
          ✏️
        </div>
        <p
          className="text-lg font-semibold"
          style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}
        >
          Loading your materials…
        </p>
      </div>
    );
  }

  if (load.status === "empty") {
    return (
      <div className="ll-page min-h-[70vh] text-center" style={{ background: "var(--bg)" }}>
        <p
          className="mb-6 text-lg font-semibold"
          style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}
        >
          No materials here yet. Complete the review step first.
        </p>
        <Link
          href="/"
          className="inline-block rounded-[0.75rem] px-6 py-3 font-bold"
          style={{ background: "var(--cta)", color: "var(--text)" }}
        >
          Back to upload
        </Link>
      </div>
    );
  }

  if (load.status === "invalid") {
    return (
      <div className="ll-page min-h-[70vh] text-center" style={{ background: "var(--bg)" }}>
        <p
          className="mb-6 text-lg font-semibold"
          style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}
        >
          Your saved results are out of date. Generate a fresh set.
        </p>
        <Link href="/" className="inline-block rounded-[0.75rem] px-6 py-3 font-bold" style={{ background: "var(--cta)", color: "var(--text)" }}>
          Start over
        </Link>
      </div>
    );
  }

  const p = load.payload;

  return (
    <div className="min-h-screen w-full" style={{ background: "var(--bg)" }}>
      {toast ? (
        <div
          className="fixed top-6 left-1/2 z-[60] max-w-[min(90vw,420px)] -translate-x-1/2 rounded-xl border-2 px-5 py-3 text-center text-sm font-semibold shadow-lg"
          style={{
            fontFamily: "var(--font-body)",
            background: "var(--card-bg)",
            borderColor: "var(--border)",
            color: "var(--text)",
          }}
          role="status"
        >
          {toast}
        </div>
      ) : null}

      <main className="ll-page">
        <header className="mb-8 text-center">
          <h1
            className="mb-2 text-3xl sm:text-4xl"
            style={{ fontFamily: "var(--font-display)", color: "var(--text)" }}
          >
            Your materials are ready! 🎉
          </h1>
          <p
            className="text-lg"
            style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}
          >
            Share the right pack with the right learner.
          </p>
        </header>

        <div className="mb-8 flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={onDownloadAll}
            className="ll-card-shadow rounded-[0.75rem] px-8 py-3.5 text-base font-bold"
            style={{
              fontFamily: "var(--font-body)",
              background: "var(--cta)",
              color: "var(--text)",
            }}
          >
            Download All (ZIP)
          </button>
          <button
            type="button"
            onClick={onPrintAll}
            className="ll-card-shadow rounded-[0.75rem] border-2 px-8 py-3.5 text-base font-bold"
            style={{
              fontFamily: "var(--font-body)",
              background: "var(--card-bg)",
              color: "var(--text)",
              borderColor: "var(--border)",
            }}
          >
            Print All
          </button>
        </div>

        <AtAGlance metadata={p.metadata} documentCount={12} />

        <DocSection title="Lesson Summaries">
          <DocumentCard
            tier="a"
            tierLabel={p.summaryA.label}
            docKind="Lesson Summary"
            summary={p.summaryA}
            downloadFileName="Summary_A_Walk_Me_Through_It.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Lesson Summary", "a")}
            regenerating={busy === "Lesson Summary-a"}
            onOpenPreview={() =>
              setPreview({ docKind: "Lesson Summary", tier: "a" })
            }
            highlight={pulseKeys.has(
              lessonMaterialDocKey("Lesson Summary", "a")
            )}
          />
          <DocumentCard
            tier="b"
            tierLabel={p.summaryB.label}
            docKind="Lesson Summary"
            summary={p.summaryB}
            downloadFileName="Summary_B_On_Level.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Lesson Summary", "b")}
            regenerating={busy === "Lesson Summary-b"}
            onOpenPreview={() =>
              setPreview({ docKind: "Lesson Summary", tier: "b" })
            }
            highlight={pulseKeys.has(
              lessonMaterialDocKey("Lesson Summary", "b")
            )}
          />
          <DocumentCard
            tier="c"
            tierLabel={p.summaryC.label}
            docKind="Lesson Summary"
            summary={p.summaryC}
            downloadFileName="Summary_C_Go_Deeper.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Lesson Summary", "c")}
            regenerating={busy === "Lesson Summary-c"}
            onOpenPreview={() =>
              setPreview({ docKind: "Lesson Summary", tier: "c" })
            }
            highlight={pulseKeys.has(
              lessonMaterialDocKey("Lesson Summary", "c")
            )}
          />
        </DocSection>

        <DocSection title="Worksheets">
          <DocumentCard
            tier="a"
            tierLabel={p.worksheetA.label}
            docKind="Worksheet"
            worksheet={p.worksheetA}
            downloadFileName="Worksheet_A_Walk_Me_Through_It.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Worksheet", "a")}
            regenerating={busy === "Worksheet-a"}
            onOpenPreview={() => setPreview({ docKind: "Worksheet", tier: "a" })}
            highlight={pulseKeys.has(lessonMaterialDocKey("Worksheet", "a"))}
          />
          <DocumentCard
            tier="b"
            tierLabel={p.worksheetB.label}
            docKind="Worksheet"
            worksheet={p.worksheetB}
            downloadFileName="Worksheet_B_On_Level.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Worksheet", "b")}
            regenerating={busy === "Worksheet-b"}
            onOpenPreview={() => setPreview({ docKind: "Worksheet", tier: "b" })}
            highlight={pulseKeys.has(lessonMaterialDocKey("Worksheet", "b"))}
          />
          <DocumentCard
            tier="c"
            tierLabel={p.worksheetC.label}
            docKind="Worksheet"
            worksheet={p.worksheetC}
            downloadFileName="Worksheet_C_Go_Deeper.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Worksheet", "c")}
            regenerating={busy === "Worksheet-c"}
            onOpenPreview={() => setPreview({ docKind: "Worksheet", tier: "c" })}
            highlight={pulseKeys.has(lessonMaterialDocKey("Worksheet", "c"))}
          />
        </DocSection>

        <DocSection title="Practice Sets">
          <DocumentCard
            tier="a"
            tierLabel={p.practiceA.label}
            docKind="Practice Set"
            practice={p.practiceA}
            downloadFileName="Practice_A_Walk_Me_Through_It.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Practice Set", "a")}
            regenerating={busy === "Practice Set-a"}
            onOpenPreview={() =>
              setPreview({ docKind: "Practice Set", tier: "a" })
            }
            highlight={pulseKeys.has(
              lessonMaterialDocKey("Practice Set", "a")
            )}
          />
          <DocumentCard
            tier="b"
            tierLabel={p.practiceB.label}
            docKind="Practice Set"
            practice={p.practiceB}
            downloadFileName="Practice_B_On_Level.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Practice Set", "b")}
            regenerating={busy === "Practice Set-b"}
            onOpenPreview={() =>
              setPreview({ docKind: "Practice Set", tier: "b" })
            }
            highlight={pulseKeys.has(
              lessonMaterialDocKey("Practice Set", "b")
            )}
          />
          <DocumentCard
            tier="c"
            tierLabel={p.practiceC.label}
            docKind="Practice Set"
            practice={p.practiceC}
            downloadFileName="Practice_C_Go_Deeper.pdf"
            pdfMeta={pdfMeta}
            onRegenerate={() => onRegenerate("Practice Set", "c")}
            regenerating={busy === "Practice Set-c"}
            onOpenPreview={() =>
              setPreview({ docKind: "Practice Set", tier: "c" })
            }
            highlight={pulseKeys.has(
              lessonMaterialDocKey("Practice Set", "c")
            )}
          />
        </DocSection>

        <DocSection title="Answer Keys">
          <DocumentCard
            tier="a"
            tierLabel={p.answerKeyA.label}
            docKind="Answer Key"
            answerKey={p.answerKeyA}
            downloadFileName="Answer_Key_A.pdf"
            pdfMeta={pdfMeta}
            answerKeyStyle
            onRegenerate={() => onRegenerate("Answer Key", "a")}
            regenerating={busy === "Answer Key-a"}
            onOpenPreview={() => setPreview({ docKind: "Answer Key", tier: "a" })}
            highlight={pulseKeys.has(lessonMaterialDocKey("Answer Key", "a"))}
          />
          <DocumentCard
            tier="b"
            tierLabel={p.answerKeyB.label}
            docKind="Answer Key"
            answerKey={p.answerKeyB}
            downloadFileName="Answer_Key_B.pdf"
            pdfMeta={pdfMeta}
            answerKeyStyle
            onRegenerate={() => onRegenerate("Answer Key", "b")}
            regenerating={busy === "Answer Key-b"}
            onOpenPreview={() => setPreview({ docKind: "Answer Key", tier: "b" })}
            highlight={pulseKeys.has(lessonMaterialDocKey("Answer Key", "b"))}
          />
          <DocumentCard
            tier="c"
            tierLabel={p.answerKeyC.label}
            docKind="Answer Key"
            answerKey={p.answerKeyC}
            downloadFileName="Answer_Key_C.pdf"
            pdfMeta={pdfMeta}
            answerKeyStyle
            onRegenerate={() => onRegenerate("Answer Key", "c")}
            regenerating={busy === "Answer Key-c"}
            onOpenPreview={() => setPreview({ docKind: "Answer Key", tier: "c" })}
            highlight={pulseKeys.has(lessonMaterialDocKey("Answer Key", "c"))}
          />
        </DocSection>

        <p className="mt-8 text-center">
          <Link
            href="/"
            className="font-semibold underline decoration-2 underline-offset-4"
            style={{ fontFamily: "var(--font-body)", color: "var(--tier-b)" }}
          >
            Generate another lesson
          </Link>
        </p>
      </main>

      {preview ? (
        <PreviewModal
          key={`${preview.docKind}-${preview.tier}`}
          open
          onClose={() => setPreview(null)}
          docKind={preview.docKind}
          initialTier={preview.tier}
          payload={p}
          onDownloadTier={(tier) => {
            downloadLessonDocument({
              payload: p,
              docKind: preview.docKind,
              tier,
              fileName: fileNameForTier(preview.docKind, tier),
              pdfMeta,
            });
          }}
          onRefineSingle={onRefineSingle}
          onRefineMulti={onRefineMulti}
          onRegenerateTier={(tier) => onRegenerate(preview.docKind, tier)}
          onPatchSummaryContent={patchSummaryContent}
          onPatchWorksheetContent={patchWorksheetContent}
          onPatchPracticeContent={patchPracticeContent}
          onPatchAnswerKeyContent={patchAnswerKeyContent}
        />
      ) : null}
    </div>
  );
}
