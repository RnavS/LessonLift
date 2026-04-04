import { saveAs } from "file-saver";
import type { DocCardKind } from "@/components/DocumentCard";
import {
  generateAnswerKeyPdfBlob,
  generateLessonLiftPdfBlob,
  generatePracticeStudentPdfBlob,
  generateWorksheetPdfBlob,
  type PdfHeaderMeta,
} from "@/lib/generatePDF";
import { summaryToPlainText } from "@/lib/plainText";
import type { LessonLiftPayload, Tier } from "@/lib/types";

export function downloadLessonDocument(params: {
  payload: LessonLiftPayload;
  docKind: DocCardKind;
  tier: Tier;
  fileName: string;
  pdfMeta?: PdfHeaderMeta;
}): void {
  const { payload, docKind, tier, fileName, pdfMeta } = params;
  const meta = pdfMeta;

  if (docKind === "Answer Key") {
    const answerKey =
      tier === "a"
        ? payload.answerKeyA
        : tier === "b"
          ? payload.answerKeyB
          : payload.answerKeyC;
    const tierLabel = answerKey.label;
    const blob = generateAnswerKeyPdfBlob({
      tier,
      tierLabel,
      answerKey,
      meta,
    });
    saveAs(blob, fileName);
    return;
  }

  if (docKind === "Worksheet") {
    const worksheet =
      tier === "a"
        ? payload.worksheetA
        : tier === "b"
          ? payload.worksheetB
          : payload.worksheetC;
    saveAs(
      generateWorksheetPdfBlob({
        tier,
        tierLabel: worksheet.label,
        worksheet,
        meta,
      }),
      fileName
    );
    return;
  }

  if (docKind === "Practice Set") {
    const practice =
      tier === "a"
        ? payload.practiceA
        : tier === "b"
          ? payload.practiceB
          : payload.practiceC;
    saveAs(
      generatePracticeStudentPdfBlob({
        tier,
        tierLabel: practice.label,
        practice,
        meta,
      }),
      fileName
    );
    return;
  }

  const summary =
    tier === "a"
      ? payload.summaryA
      : tier === "b"
        ? payload.summaryB
        : payload.summaryC;
  saveAs(
    generateLessonLiftPdfBlob({
      tier,
      tierLabel: summary.label,
      documentTitle: "Lesson Summary",
      body: summaryToPlainText(summary.content),
      meta,
    }),
    fileName
  );
}

export function fileNameForTier(
  docKind: DocCardKind,
  tier: Tier
): string {
  const t =
    tier === "a"
      ? "Walk_Me_Through_It"
      : tier === "b"
        ? "On_Level"
        : "Go_Deeper";
  switch (docKind) {
    case "Lesson Summary":
      return `Summary_${tier === "a" ? "A" : tier === "b" ? "B" : "C"}_${t}.pdf`;
    case "Worksheet":
      return `Worksheet_${tier === "a" ? "A" : tier === "b" ? "B" : "C"}_${t}.pdf`;
    case "Practice Set":
      return `Practice_${tier === "a" ? "A" : tier === "b" ? "B" : "C"}_${t}.pdf`;
    case "Answer Key":
      return `Answer_Key_${tier === "a" ? "A" : tier === "b" ? "B" : "C"}.pdf`;
  }
}
