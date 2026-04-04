import type {
  AnswerKeyDoc,
  PracticeDoc,
  PracticeQuestion,
  WorksheetDoc,
  WorksheetExercise,
} from "@/lib/types";

const MUTED = "#6b5c4d";
const BORDER = "rgba(139, 90, 60, 0.28)";

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function optionLetter(i: number): string {
  if (i < 26) return String.fromCharCode(65 + i);
  return String(i + 1);
}

function renderFillSentenceForDisplay(sentence: string): string {
  const esc = escapeHtml(sentence);
  return esc.replace(/_{2,}/g, (m) => {
    const w = Math.min(Math.max(m.length * 6, 48), 200);
    return `<span style="border-bottom:2px solid currentColor;display:inline-block;min-width:${w}px;vertical-align:baseline;margin:0 2px">&nbsp;</span>`;
  });
}

function exerciseShellHeader(index: number, instruction: string): string {
  const n = index + 1;
  return `
<div contenteditable="false" style="font-weight:700;font-size:1.05rem;margin:20px 0 8px;color:var(--text)">Exercise ${n}</div>
<div data-ll-instr style="font-weight:600;font-size:0.9rem;margin-bottom:12px;line-height:1.55;color:var(--text)">${escapeHtml(instruction)}</div>`;
}

function worksheetExerciseToHtml(ex: WorksheetExercise, index: number): string {
  const head = exerciseShellHeader(index, ex.instruction);
  let body = "";

  if (ex.type === "fill_in_the_blank") {
    const items = ex.sentences
      .map((s, si) => {
        const inner = renderFillSentenceForDisplay(s);
        return `<li style="margin:10px 0;padding-left:4px;line-height:1.65" value="${si + 1}"><span data-ll-sent="${si}" style="display:block">${inner}</span></li>`;
      })
      .join("");
    body = `
<ol style="margin:0;padding-left:1.5rem;list-style-position:outside" start="1">
${items}
</ol>`;
  } else if (ex.type === "matching") {
    const rows = ex.pairs
      .map((p, pi) => {
        return `
<div data-ll-match-row="${pi}" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start;padding:10px 0;border-bottom:1px solid ${BORDER}">
  <div data-ll-term="${pi}" style="line-height:1.55;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.5)">${escapeHtml(p.term)}</div>
  <div data-ll-def="${pi}" style="line-height:1.55;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.5)">${escapeHtml(p.definition)}</div>
</div>`;
      })
      .join("");
    body = `
<div contenteditable="false" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:8px;font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:${MUTED}">
  <span>Term</span><span>Definition</span>
</div>
${rows}`;
  } else if (ex.type === "short_answer") {
    const items = ex.questions
      .map((q, qi) => {
        return `
<li style="margin:14px 0;list-style:none">
  <div style="display:flex;gap:8px;align-items:baseline">
    <span contenteditable="false" style="font-weight:700;min-width:1.5rem">${qi + 1}.</span>
    <div data-ll-saq="${qi}" style="flex:1;line-height:1.55">${escapeHtml(q)}</div>
  </div>
  <div contenteditable="false" style="margin-top:10px;margin-left:1.75rem">
    <div style="border-bottom:1px solid ${BORDER};height:14px;margin-bottom:8px"></div>
    <div style="border-bottom:1px solid ${BORDER};height:14px"></div>
  </div>
</li>`;
      })
      .join("");
    body = `<ul style="margin:0;padding:0">${items}</ul>`;
  } else {
    body = `
<div data-ll-ext style="line-height:1.65;margin-bottom:12px">${escapeHtml(ex.prompt)}</div>
<div contenteditable="false" style="margin-top:8px">
  <div style="border-bottom:1px solid ${BORDER};height:16px;margin-bottom:10px"></div>
  <div style="border-bottom:1px solid ${BORDER};height:16px;margin-bottom:10px"></div>
  <div style="border-bottom:1px solid ${BORDER};height:16px"></div>
</div>`;
  }

  return `
<div data-ll-ex="${index}" data-ll-type="${ex.type}" style="margin-bottom:8px">
${head}
${body}
</div>`;
}

export function worksheetDocToHtml(doc: WorksheetDoc): string {
  const parts: string[] = [];

  if (doc.wordBank?.length) {
    parts.push(`
<div style="border:2px dashed ${BORDER};border-radius:12px;padding:14px 16px;margin-bottom:22px;background:rgba(255,255,255,0.58)">
  <div contenteditable="false" style="font-size:0.7rem;font-weight:700;letter-spacing:0.07em;text-transform:uppercase;color:${MUTED};margin-bottom:10px">Word bank</div>
  <div data-ll-wb style="font-size:0.95rem;line-height:1.65;white-space:pre-wrap;color:var(--text)">${escapeHtml(doc.wordBank.join(" · "))}</div>
</div>`);
  }

  doc.exercises.forEach((ex, i) => {
    parts.push(worksheetExerciseToHtml(ex, i));
  });

  return `<div class="ll-ws-root">${parts.join("")}</div>`;
}

function stripBlankSpans(html: string): string {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  tmp.querySelectorAll("span").forEach((sp) => {
    if (
      sp.getAttribute("style")?.includes("border-bottom") &&
      sp.innerHTML.replace(/\s|&nbsp;/g, "") === ""
    ) {
      sp.replaceWith(document.createTextNode("____"));
    }
  });
  return tmp.innerHTML;
}

function textFromSentNode(el: Element): string {
  const raw = el.innerHTML;
  const stripped = stripBlankSpans(raw);
  const t = document.createElement("div");
  t.innerHTML = stripped;
  let s = t.textContent ?? "";
  s = s.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  return s;
}

export function parseWorksheetFromPreviewRoot(
  root: HTMLElement,
  fallbackLabel: string
): WorksheetDoc {
  const wbEl = root.querySelector("[data-ll-wb]");
  let wordBank: string[] | undefined;
  if (wbEl) {
    const raw = (wbEl.textContent ?? "").trim();
    if (raw) {
      wordBank = raw
        .split(/\s*·\s*|\n+/)
        .map((w) => w.trim())
        .filter(Boolean);
      if (wordBank.length === 0) wordBank = undefined;
    }
  }

  const sections = Array.from(root.querySelectorAll("[data-ll-ex]")).sort(
    (a, b) =>
      Number((a as HTMLElement).dataset.llEx) -
      Number((b as HTMLElement).dataset.llEx)
  );

  const exercises: WorksheetExercise[] = [];

  for (const sec of sections) {
    const type = sec.getAttribute("data-ll-type") as WorksheetExercise["type"];
    const instrEl = sec.querySelector("[data-ll-instr]");
    const instruction =
      (instrEl?.textContent ?? "").replace(/\s+/g, " ").trim() ||
      "Complete the exercise.";

    if (type === "matching") {
      const rows = Array.from(sec.querySelectorAll("[data-ll-match-row]")).sort(
        (a, b) =>
          Number((a as HTMLElement).dataset.llMatchRow) -
          Number((b as HTMLElement).dataset.llMatchRow)
      );
      const pairs = rows.map((row) => {
        const pi = Number((row as HTMLElement).dataset.llMatchRow);
        const term = (
          row.querySelector(`[data-ll-term="${pi}"]`)?.textContent ?? ""
        )
          .replace(/\s+/g, " ")
          .trim();
        const definition = (
          row.querySelector(`[data-ll-def="${pi}"]`)?.textContent ?? ""
        )
          .replace(/\s+/g, " ")
          .trim();
        return { term, definition };
      });
      exercises.push({ type: "matching", instruction, pairs });
    } else if (type === "short_answer") {
      const qs = Array.from(sec.querySelectorAll("[data-ll-saq]")).sort(
        (a, b) =>
          Number((a as HTMLElement).dataset.llSaq) -
          Number((b as HTMLElement).dataset.llSaq)
      );
      const questions = qs.map((el) =>
        (el.textContent ?? "").replace(/\s+/g, " ").trim()
      );
      exercises.push({ type: "short_answer", instruction, questions });
    } else if (type === "extension") {
      const prompt =
        (sec.querySelector("[data-ll-ext]")?.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim() || "";
      exercises.push({ type: "extension", instruction, prompt });
    } else {
      const sentEls = Array.from(sec.querySelectorAll("[data-ll-sent]")).sort(
        (a, b) =>
          Number((a as HTMLElement).dataset.llSent) -
          Number((b as HTMLElement).dataset.llSent)
      );
      const sentences = sentEls.map((el) => textFromSentNode(el));
      const trimmed = sentences.map((s) => s.trim());
      const nonEmpty = trimmed.filter(Boolean);
      if (nonEmpty.length === 0) {
        throw new Error(
          "Each fill-in-the-blank exercise needs at least one sentence."
        );
      }
      exercises.push({
        type: "fill_in_the_blank",
        instruction,
        sentences: nonEmpty,
      });
    }
  }

  if (exercises.length === 0) {
    throw new Error("Could not read worksheet exercises. Try undoing your last edit.");
  }

  const doc: WorksheetDoc = { label: fallbackLabel, exercises };
  if (wordBank?.length) doc.wordBank = wordBank;
  return doc;
}

function practiceQuestionToHtml(q: PracticeQuestion, index: number): string {
  const n = index + 1;
  if (q.type === "multiple_choice") {
    const opts = (q.options ?? []).map((opt, oi) => {
      const letter = optionLetter(oi);
      return `
<div style="display:flex;gap:10px;align-items:baseline;margin:8px 0;padding-left:4px">
  <span contenteditable="false" style="font-weight:700;min-width:1.25rem;color:${MUTED}">${letter}.</span>
  <div data-ll-opt="${oi}" style="flex:1;line-height:1.55">${escapeHtml(opt)}</div>
</div>`;
    });
    const ans = escapeHtml(q.answer ?? "");
    return `
<section data-ll-pq="${index}" data-ll-ptype="multiple_choice" style="margin-bottom:22px">
  <div style="display:flex;gap:10px;align-items:baseline;margin-bottom:10px">
    <span contenteditable="false" style="font-weight:800;min-width:1.75rem;font-size:1rem">${n}.</span>
    <div data-ll-pqtext style="flex:1;font-weight:600;line-height:1.55">${escapeHtml(q.question)}</div>
  </div>
  ${opts.join("")}
  <div style="margin-top:12px;padding:8px 10px;border-radius:8px;background:rgba(255,248,230,0.6);border:1px solid ${BORDER};font-size:0.88rem">
    <span contenteditable="false" style="font-weight:700;color:${MUTED}">Answer key: </span>
    <span data-ll-pqans>${ans}</span>
  </div>
</section>`;
  }

  return `
<section data-ll-pq="${index}" data-ll-ptype="short_answer" style="margin-bottom:22px">
  <div style="display:flex;gap:10px;align-items:baseline;margin-bottom:10px">
    <span contenteditable="false" style="font-weight:800;min-width:1.75rem;font-size:1rem">${n}.</span>
    <div data-ll-pqtext style="flex:1;font-weight:600;line-height:1.55">${escapeHtml(q.question)}</div>
  </div>
  <div contenteditable="false" style="margin-left:2rem">
    <div style="border-bottom:1px solid ${BORDER};height:16px;margin-bottom:10px"></div>
    <div style="border-bottom:1px solid ${BORDER};height:16px;margin-bottom:10px"></div>
    <div style="border-bottom:1px solid ${BORDER};height:16px;margin-bottom:10px"></div>
    <div style="border-bottom:1px solid ${BORDER};height:16px"></div>
  </div>
</section>`;
}

export function practiceDocToHtml(doc: PracticeDoc): string {
  const blocks = doc.questions.map((q, i) => practiceQuestionToHtml(q, i));
  return `<div class="ll-pr-root">${blocks.join("")}</div>`;
}

export function parsePracticeFromPreviewRoot(
  root: HTMLElement,
  fallbackLabel: string
): PracticeDoc {
  const sections = Array.from(root.querySelectorAll("[data-ll-pq]")).sort(
    (a, b) =>
      Number((a as HTMLElement).dataset.llPq) -
      Number((b as HTMLElement).dataset.llPq)
  );

  const questions: PracticeQuestion[] = [];

  for (const sec of sections) {
    const ptype = sec.getAttribute("data-ll-ptype");
    const qtext =
      (sec.querySelector("[data-ll-pqtext]")?.textContent ?? "")
        .replace(/\s+/g, " ")
        .trim() || "";

    if (ptype === "multiple_choice") {
      const optEls = Array.from(sec.querySelectorAll("[data-ll-opt]")).sort(
        (a, b) =>
          Number((a as HTMLElement).dataset.llOpt) -
          Number((b as HTMLElement).dataset.llOpt)
      );
      const options = optEls.map((el) =>
        (el.textContent ?? "").replace(/\s+/g, " ").trim()
      );
      const answer =
        (sec.querySelector("[data-ll-pqans]")?.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim() || "";
      questions.push({
        type: "multiple_choice",
        question: qtext,
        options,
        answer,
      });
    } else {
      questions.push({ type: "short_answer", question: qtext });
    }
  }

  return { label: fallbackLabel, questions };
}

function worksheetAnswerBlockHtml(
  block: AnswerKeyDoc["worksheetAnswers"][number],
  index: number
): string {
  const head = `
<div contenteditable="false" style="font-weight:700;font-size:0.95rem;margin:18px 0 10px;color:var(--text)">Worksheet section ${index + 1}</div>`;

  if (block.type === "fill_in_the_blank") {
    const items = block.answers.map((a, ai) => {
      return `
<li style="margin:8px 0;line-height:1.55;padding-left:4px">
  <span data-ll-wsfi="${ai}">${escapeHtml(a)}</span>
</li>`;
    });
    return `
<div data-ll-wsb="${index}" data-ll-wstype="fill_in_the_blank">
${head}
<ol style="margin:0;padding-left:1.5rem;list-style-position:outside">${items.join("")}</ol>
</div>`;
  }

  if (block.type === "matching") {
    const rows = block.answers.map((p, pi) => {
      return `
<div data-ll-wsm-row="${pi}" style="display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid ${BORDER};font-size:0.92rem">
  <span data-ll-wsm-t="${pi}">${escapeHtml(p.term)}</span>
  <span contenteditable="false" style="color:${MUTED};font-weight:700">→</span>
  <span data-ll-wsm-d="${pi}">${escapeHtml(p.definition)}</span>
</div>`;
    });
    return `
<div data-ll-wsb="${index}" data-ll-wstype="matching">
${head}
<div contenteditable="false" style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:${MUTED};margin-bottom:6px">Term → Definition</div>
${rows.join("")}
</div>`;
  }

  if (block.type === "short_answer") {
    const items = block.answers.map((a, ai) => {
      return `
<li style="margin:10px 0;line-height:1.55;padding-left:4px">
  <span data-ll-wssa="${ai}">${escapeHtml(a)}</span>
</li>`;
    });
    return `
<div data-ll-wsb="${index}" data-ll-wstype="short_answer">
${head}
<ol style="margin:0;padding-left:1.5rem;list-style-position:outside">${items.join("")}</ol>
</div>`;
  }

  return `
<div data-ll-wsb="${index}" data-ll-wstype="extension">
${head}
<div data-ll-wsext>${escapeHtml(block.answer)}</div>
</div>`;
}

export function answerKeyDocToHtml(doc: AnswerKeyDoc): string {
  const wsParts = doc.worksheetAnswers.map((b, i) =>
    worksheetAnswerBlockHtml(b, i)
  );
  const prParts = doc.practiceAnswers.map((p, i) => {
    const n = i + 1;
    return `
<section data-ll-pa="${i}" style="margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid ${BORDER}">
  <div style="display:flex;gap:8px;align-items:baseline;margin-bottom:6px">
    <span contenteditable="false" style="font-weight:800;min-width:1.5rem">${n}.</span>
    <div style="flex:1">
      <div contenteditable="false" style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:${MUTED};margin-bottom:4px">Question</div>
      <div data-ll-paq style="line-height:1.55">${escapeHtml(p.question)}</div>
    </div>
  </div>
  <div style="margin-left:1.75rem;margin-top:10px">
    <div contenteditable="false" style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:${MUTED};margin-bottom:4px">Answer</div>
    <div data-ll-paa style="line-height:1.55;font-weight:600;color:var(--text)">${escapeHtml(p.answer)}</div>
  </div>
</section>`;
  });

  return `<div class="ll-ak-root">
<div contenteditable="false" style="font-size:1.05rem;font-weight:800;margin-bottom:14px;letter-spacing:-0.02em">Worksheet answers</div>
${wsParts.join("")}
<div contenteditable="false" style="font-size:1.05rem;font-weight:800;margin:24px 0 14px;letter-spacing:-0.02em">Practice answers</div>
${prParts.join("")}
</div>`;
}

export function parseAnswerKeyFromPreviewRoot(
  root: HTMLElement,
  fallbackLabel: string
): AnswerKeyDoc {
  const wsBlocks = Array.from(root.querySelectorAll("[data-ll-wsb]")).sort(
    (a, b) =>
      Number((a as HTMLElement).dataset.llWsb) -
      Number((b as HTMLElement).dataset.llWsb)
  );

  const worksheetAnswers: AnswerKeyDoc["worksheetAnswers"] = [];

  for (const block of wsBlocks) {
    const wstype = block.getAttribute("data-ll-wstype");

    if (wstype === "matching") {
      const rows = Array.from(block.querySelectorAll("[data-ll-wsm-row]")).sort(
        (a, b) =>
          Number((a as HTMLElement).dataset.llWsmRow) -
          Number((b as HTMLElement).dataset.llWsmRow)
      );
      const answers = rows.map((row) => {
        const pi = Number((row as HTMLElement).dataset.llWsmRow);
        const term = (
          row.querySelector(`[data-ll-wsm-t="${pi}"]`)?.textContent ?? ""
        )
          .replace(/\s+/g, " ")
          .trim();
        const definition = (
          row.querySelector(`[data-ll-wsm-d="${pi}"]`)?.textContent ?? ""
        )
          .replace(/\s+/g, " ")
          .trim();
        return { term, definition };
      });
      worksheetAnswers.push({ type: "matching", answers });
    } else if (wstype === "short_answer") {
      const els = Array.from(block.querySelectorAll("[data-ll-wssa]")).sort(
        (a, b) =>
          Number((a as HTMLElement).dataset.llWssa) -
          Number((b as HTMLElement).dataset.llWssa)
      );
      const answers = els.map((el) =>
        (el.textContent ?? "").replace(/\s+/g, " ").trim()
      );
      worksheetAnswers.push({ type: "short_answer", answers });
    } else if (wstype === "extension") {
      const answer =
        (block.querySelector("[data-ll-wsext]")?.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim() || "";
      worksheetAnswers.push({ type: "extension", answer });
    } else {
      const els = Array.from(block.querySelectorAll("[data-ll-wsfi]")).sort(
        (a, b) =>
          Number((a as HTMLElement).dataset.llWsfi) -
          Number((b as HTMLElement).dataset.llWsfi)
      );
      const answers = els.map((el) =>
        (el.textContent ?? "").replace(/\s+/g, " ").trim()
      );
      worksheetAnswers.push({ type: "fill_in_the_blank", answers });
    }
  }

  const paSections = Array.from(root.querySelectorAll("[data-ll-pa]")).sort(
    (a, b) =>
      Number((a as HTMLElement).dataset.llPa) -
      Number((b as HTMLElement).dataset.llPa)
  );

  const practiceAnswers = paSections.map((sec) => ({
    question:
      (sec.querySelector("[data-ll-paq]")?.textContent ?? "")
        .replace(/\s+/g, " ")
        .trim() || "",
    answer:
      (sec.querySelector("[data-ll-paa]")?.textContent ?? "")
        .replace(/\s+/g, " ")
        .trim() || "",
  }));

  return { label: fallbackLabel, worksheetAnswers, practiceAnswers };
}
