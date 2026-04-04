"use client";

import { saveAs } from "file-saver";
import {
  generateAnswerKeyPdfBlob,
  generateLessonLiftPdfBlob,
  generatePracticeStudentPdfBlob,
  generateWorksheetPdfBlob,
} from "@/lib/generatePDF";
import type {
  AnswerKeyDoc,
  PracticeDoc,
  SummaryDoc,
  Tier,
  WorksheetDoc,
} from "@/lib/types";
import type { PdfHeaderMeta } from "@/lib/generatePDF";
import { summaryToPlainText } from "@/lib/plainText";

/** Static one-line copy per document kind and tier (no live preview). */
const DOC_CARD_DESCRIPTION: Record<
  DocCardKind,
  Record<Tier, string>
> = {
  "Lesson Summary": {
    a: "A simplified summary with analogies and bolded key terms.",
    b: "A clear, organized written version of the lesson.",
    c: "A dense summary with extensions for deeper readers.",
  },
  Worksheet: {
    a: "Fill-in-the-blank with word bank and matching exercises.",
    b: "Fill-in-the-blank and short answer, no word bank.",
    c: "Advanced blanks, short answer, and an extension prompt.",
  },
  "Practice Set": {
    a: "Mostly multiple choice, simple phrasing, tests recall.",
    b: "Mix of multiple choice and short answer.",
    c: "Short answer and application, why/how questions.",
  },
  "Answer Key": {
    a: "Complete answers for the worksheet and practice set.",
    b: "Complete answers for the worksheet and practice set.",
    c: "Complete answers for the worksheet and practice set.",
  },
};

const tierVars: Record<
  Tier,
  { main: string; light: string; ribbon: string }
> = {
  a: { main: "var(--tier-a)", light: "var(--tier-a-light)", ribbon: "var(--tier-a)" },
  b: { main: "var(--tier-b)", light: "var(--tier-b-light)", ribbon: "var(--tier-b)" },
  c: { main: "var(--tier-c)", light: "var(--tier-c-light)", ribbon: "var(--tier-c)" },
};

export type DocCardKind =
  | "Lesson Summary"
  | "Worksheet"
  | "Practice Set"
  | "Answer Key";

type DocumentCardProps = {
  tier: Tier;
  tierLabel: string;
  docKind: DocCardKind;
  summary?: SummaryDoc;
  worksheet?: WorksheetDoc;
  practice?: PracticeDoc;
  answerKey?: AnswerKeyDoc;
  downloadFileName: string;
  pdfMeta?: PdfHeaderMeta;
  answerKeyStyle?: boolean;
  onRegenerate?: () => void;
  regenerating?: boolean;
  onOpenPreview?: () => void;
  highlight?: boolean;
};

export function DocumentCard({
  tier,
  tierLabel,
  docKind,
  summary,
  worksheet,
  practice,
  answerKey,
  downloadFileName,
  pdfMeta,
  answerKeyStyle,
  onRegenerate,
  regenerating,
  onOpenPreview,
  highlight,
}: DocumentCardProps) {
  const tv = tierVars[tier];
  const description = DOC_CARD_DESCRIPTION[docKind][tier];
  const cardBg = answerKeyStyle ? "rgba(253, 250, 246, 0.95)" : tv.light;

  const handleDownload = () => {
    const meta = pdfMeta;
    if (answerKey) {
      const blob = generateAnswerKeyPdfBlob({
        tier,
        tierLabel,
        answerKey,
        meta,
      });
      saveAs(blob, downloadFileName);
      return;
    }
    if (worksheet) {
      saveAs(
        generateWorksheetPdfBlob({ tier, tierLabel, worksheet, meta }),
        downloadFileName
      );
      return;
    }
    if (practice) {
      saveAs(
        generatePracticeStudentPdfBlob({ tier, tierLabel, practice, meta }),
        downloadFileName
      );
      return;
    }
    if (summary) {
      saveAs(
        generateLessonLiftPdfBlob({
          tier,
          tierLabel,
          documentTitle: docKind === "Lesson Summary" ? "Lesson Summary" : "Lesson",
          body: summaryToPlainText(summary.content),
          meta,
        }),
        downloadFileName
      );
    }
  };

  return (
    <article
      tabIndex={onOpenPreview ? 0 : undefined}
      aria-label={
        onOpenPreview
          ? `Open full preview: ${docKind}, ${tierLabel}`
          : undefined
      }
      onClick={() => onOpenPreview?.()}
      onKeyDown={(e) => {
        if (
          !onOpenPreview ||
          (e.key !== "Enter" && e.key !== " ")
        ) {
          return;
        }
        e.preventDefault();
        onOpenPreview();
      }}
      className={`ll-card-border ll-card-shadow relative flex h-full flex-col overflow-hidden rounded-[1rem] p-4 pt-5 text-left transition-transform hover:-translate-y-0.5 ${highlight ? "ll-card-highlight-animate" : ""} ${onOpenPreview ? "cursor-pointer" : ""}`}
      style={{
        background: cardBg,
        borderColor: answerKeyStyle ? "var(--tier-b)" : undefined,
        ...(highlight ? { ["--hl" as string]: tv.main } : {}),
      }}
    >
      <div
        className="absolute right-0 top-0 h-14 w-14"
        style={{
          background: `linear-gradient(135deg, ${tv.ribbon} 50%, transparent 50%)`,
        }}
        aria-hidden
      />
      <div
        className="absolute left-0 top-0 h-1 w-full rounded-t-[1rem]"
        style={{ background: tv.main, height: "4px" }}
      />
      {answerKeyStyle ? (
        <p
          className="mb-1 text-xs font-bold uppercase tracking-wide"
          style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}
        >
          🔑 Teacher copy
        </p>
      ) : null}
      <div className="order-1 mb-2 flex flex-wrap items-center gap-1.5">
        <h3
          className="text-base font-bold"
          style={{ fontFamily: "var(--font-body)" }}
        >
          {docKind}
        </h3>
        {onRegenerate ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRegenerate();
            }}
            disabled={regenerating}
            className="inline-flex shrink-0 border-0 bg-transparent p-0 text-xl leading-none transition-opacity hover:opacity-80 disabled:opacity-40"
            style={{ color: tv.main }}
            title="Regenerate this document"
            aria-label="Regenerate this document"
          >
            <span aria-hidden>{regenerating ? "…" : "↻"}</span>
          </button>
        ) : null}
      </div>
      <p
        className="order-2 mb-1 text-2xl leading-none"
        style={{
          fontFamily: "var(--font-label)",
          color: tv.main,
        }}
      >
        {tierLabel}
      </p>
      <p
        className="order-3 mb-4 flex-1 text-sm leading-snug"
        style={{ color: "var(--text-muted)" }}
      >
        {description}
      </p>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDownload();
        }}
        className="order-4 mt-auto w-full rounded-[0.75rem] py-2.5 text-sm font-bold transition-colors"
        style={{
          fontFamily: "var(--font-body)",
          background: "var(--cta)",
          color: "var(--text)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "var(--cta-hover)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "var(--cta)";
        }}
      >
        Download PDF
      </button>
    </article>
  );
}
