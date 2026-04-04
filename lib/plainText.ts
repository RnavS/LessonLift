import type {
  AnswerKeyDoc,
  LessonLiftPayload,
  PracticeDoc,
  PracticeQuestion,
  WorksheetDoc,
} from "./types";

/** Remove **bold** markers for teacher-facing plain text / PDF body. */
export function stripMarkdownBold(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1");
}

function formatQuestionBlock(q: PracticeQuestion, index: number): string {
  const n = index + 1;
  if (q.type === "multiple_choice") {
    const opts = (q.options ?? []).map((o) => `   ${o}`).join("\n");
    const ans = q.answer ? `\n   Answer: ${q.answer}` : "";
    return `${n}. ${q.question}\n${opts}${ans}`;
  }
  return `${n}. ${q.question}`;
}

export function practiceDocToPlainText(doc: PracticeDoc): string {
  const qs = doc.questions ?? [];
  return qs.map((q, i) => formatQuestionBlock(q, i)).join("\n\n");
}

/** Student-facing practice text (no answer key). */
export function practiceDocToStudentText(doc: PracticeDoc): string {
  const qs = doc.questions ?? [];
  return qs
    .map((q, i) => {
      const n = i + 1;
      if (q.type === "multiple_choice") {
        const opts = (q.options ?? []).map((o) => `   ${o}`).join("\n");
        return `${n}. ${q.question}\n${opts}`;
      }
      return `${n}. ${q.question}`;
    })
    .join("\n\n");
}

export function answerKeyToPlainText(doc: AnswerKeyDoc): string {
  const lines: string[] = ["WORKSHEET ANSWERS", ""];
  doc.worksheetAnswers.forEach((block, i) => {
    lines.push(`Section ${i + 1}:`);
    if (block.type === "fill_in_the_blank") {
      block.answers.forEach((a, j) => lines.push(`  ${j + 1}. ${a}`));
    } else if (block.type === "matching") {
      block.answers.forEach((p) =>
        lines.push(`  • ${p.term} → ${p.definition}`)
      );
    } else if (block.type === "short_answer") {
      block.answers.forEach((a, j) => lines.push(`  ${j + 1}. ${a}`));
    } else {
      lines.push(`  ${block.answer}`);
    }
    lines.push("");
  });
  lines.push("PRACTICE ANSWERS", "");
  doc.practiceAnswers.forEach((p, i) => {
    lines.push(`${i + 1}. Q: ${p.question}`);
    lines.push(`   A: ${p.answer}`);
    lines.push("");
  });
  return lines.join("\n").trim();
}

export function answerKeyPreviewText(doc: AnswerKeyDoc): string {
  const first = doc.practiceAnswers[0];
  if (first) return `${first.question}\n→ ${first.answer}`;
  return doc.worksheetAnswers.length ? "Worksheet + practice answers" : "";
}

export function summaryToPlainText(content: string): string {
  return stripMarkdownBold(content).trim();
}

export function worksheetToPlainText(doc: WorksheetDoc): string {
  const lines: string[] = [];
  if (doc.wordBank?.length) {
    lines.push("Word bank: " + doc.wordBank.join(" · "));
    lines.push("");
  }
  doc.exercises.forEach((ex, i) => {
    lines.push(`Exercise ${i + 1}: ${ex.instruction}`);
    if (ex.type === "fill_in_the_blank") {
      ex.sentences.forEach((s) => lines.push(`  • ${s}`));
    } else if (ex.type === "matching") {
      ex.pairs.forEach((p) =>
        lines.push(`  • ${p.term} — ${p.definition}`)
      );
    } else if (ex.type === "short_answer") {
      ex.questions.forEach((q, j) => lines.push(`  ${j + 1}. ${q}`));
    } else {
      lines.push(`  ${ex.prompt}`);
    }
    lines.push("");
  });
  return lines.join("\n").trim();
}

/** Short preview for worksheet cards (UI). */
export function worksheetPreviewText(doc: WorksheetDoc): string {
  const ex = doc.exercises[0];
  if (!ex) return "";
  const bits = [ex.instruction];
  if (ex.type === "fill_in_the_blank" && ex.sentences[0]) {
    bits.push(ex.sentences[0]);
  }
  return bits.join("\n");
}

export function buildAllPlainFiles(payload: LessonLiftPayload): {
  fileName: string;
  body: string;
}[] {
  return [
    {
      fileName: "Summary_A_Walk_Me_Through_It.txt",
      body: summaryToPlainText(payload.summaryA.content),
    },
    {
      fileName: "Summary_B_On_Level.txt",
      body: summaryToPlainText(payload.summaryB.content),
    },
    {
      fileName: "Summary_C_Go_Deeper.txt",
      body: summaryToPlainText(payload.summaryC.content),
    },
    {
      fileName: "Worksheet_A.txt",
      body: worksheetToPlainText(payload.worksheetA),
    },
    {
      fileName: "Worksheet_B.txt",
      body: worksheetToPlainText(payload.worksheetB),
    },
    {
      fileName: "Worksheet_C.txt",
      body: worksheetToPlainText(payload.worksheetC),
    },
    {
      fileName: "Practice_A_Walk_Me_Through_It.txt",
      body: practiceDocToPlainText(payload.practiceA),
    },
    {
      fileName: "Practice_B_On_Level.txt",
      body: practiceDocToPlainText(payload.practiceB),
    },
    {
      fileName: "Practice_C_Go_Deeper.txt",
      body: practiceDocToPlainText(payload.practiceC),
    },
    {
      fileName: "Answer_Key_A.txt",
      body: answerKeyToPlainText(payload.answerKeyA),
    },
    {
      fileName: "Answer_Key_B.txt",
      body: answerKeyToPlainText(payload.answerKeyB),
    },
    {
      fileName: "Answer_Key_C.txt",
      body: answerKeyToPlainText(payload.answerKeyC),
    },
  ];
}
