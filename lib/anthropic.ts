import Anthropic from "@anthropic-ai/sdk";
import type {
  AnswerKeyDoc,
  InputMode,
  LessonMetadata,
  PracticeDoc,
  RegenerateDocType,
  SummaryDoc,
  WorksheetDoc,
  WorksheetExercise,
} from "./types";

const MODEL = "claude-sonnet-4-20250514";

export function getAnthropicClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  return new Anthropic({ apiKey });
}

function call1ContextBlock(teacherContext: string | undefined): string {
  const t = teacherContext?.trim();
  if (!t) return "";
  return `\n\nAdditional teacher context — follow these instructions closely:\n${t}`;
}

function call234ContextBlock(teacherContext: string | undefined): string {
  const t = teacherContext?.trim();
  if (!t) return "";
  return `\n\nTeacher context: ${t}`;
}

function parseClaudeJson<T>(raw: string): T {
  let text = raw.trim();
  const m = /^```(?:json)?\s*\n?([\s\S]*?)\n?```$/m.exec(text);
  if (m) text = m[1].trim();
  return JSON.parse(text) as T;
}

export function normalizeMetadata(obj: unknown): LessonMetadata {
  if (!obj || typeof obj !== "object") {
    return {
      topic: "Your lesson",
      gradeLevel: "Not specified",
      teacherName: "",
      subject: "",
      keyConcepts: [],
    };
  }
  const o = obj as Record<string, unknown>;
  return {
    topic: typeof o.topic === "string" ? o.topic : "Your lesson",
    gradeLevel:
      typeof o.gradeLevel === "string" ? o.gradeLevel : "Not specified",
    teacherName: typeof o.teacherName === "string" ? o.teacherName : "",
    subject: typeof o.subject === "string" ? o.subject : "",
    keyConcepts: Array.isArray(o.keyConcepts)
      ? o.keyConcepts.filter((x): x is string => typeof x === "string").slice(0, 8)
      : [],
  };
}

export function normalizeSummary(obj: unknown, fallbackLabel: string): SummaryDoc {
  if (!obj || typeof obj !== "object") throw new Error("Invalid summary");
  const o = obj as Record<string, unknown>;
  const label = typeof o.label === "string" ? o.label : fallbackLabel;
  const content = typeof o.content === "string" ? o.content : "";
  if (!content.trim()) throw new Error("Empty summary");
  return { label, content };
}

function normalizePair(raw: unknown): { term: string; definition: string } {
  if (!raw || typeof raw !== "object") return { term: "", definition: "" };
  const p = raw as Record<string, unknown>;
  return {
    term: typeof p.term === "string" ? p.term : "",
    definition: typeof p.definition === "string" ? p.definition : "",
  };
}

function normalizeExercise(raw: unknown): WorksheetExercise {
  if (!raw || typeof raw !== "object") {
    return { type: "fill_in_the_blank", instruction: "", sentences: [] };
  }
  const o = raw as Record<string, unknown>;
  const instruction =
    typeof o.instruction === "string" ? o.instruction : "Complete the exercise.";
  const t = o.type;
  if (t === "matching") {
    const pairs = Array.isArray(o.pairs)
      ? o.pairs.map(normalizePair).filter((p) => p.term || p.definition)
      : [];
    return { type: "matching", instruction, pairs };
  }
  if (t === "short_answer") {
    const questions = Array.isArray(o.questions)
      ? o.questions.filter((x): x is string => typeof x === "string")
      : [];
    return { type: "short_answer", instruction, questions };
  }
  if (t === "extension") {
    return {
      type: "extension",
      instruction,
      prompt: typeof o.prompt === "string" ? o.prompt : "",
    };
  }
  const sentences = Array.isArray(o.sentences)
    ? o.sentences.filter((x): x is string => typeof x === "string")
    : [];
  return { type: "fill_in_the_blank", instruction, sentences };
}

export function normalizeWorksheet(
  obj: unknown,
  fallbackLabel: string
): WorksheetDoc {
  if (!obj || typeof obj !== "object") throw new Error("Invalid worksheet");
  const o = obj as Record<string, unknown>;
  const label = typeof o.label === "string" ? o.label : fallbackLabel;
  const wordBank = Array.isArray(o.wordBank)
    ? o.wordBank.filter((x): x is string => typeof x === "string")
    : undefined;
  const exercises = (Array.isArray(o.exercises) ? o.exercises : []).map(
    normalizeExercise
  );
  if (exercises.length === 0) throw new Error("No worksheet exercises");
  const doc: WorksheetDoc = { label, exercises };
  if (wordBank?.length) doc.wordBank = wordBank;
  return doc;
}

function normalizeQuestion(raw: unknown): PracticeDoc["questions"][number] {
  if (!raw || typeof raw !== "object") {
    return { type: "short_answer", question: String(raw) };
  }
  const q = raw as Record<string, unknown>;
  const question = typeof q.question === "string" ? q.question : "";
  const type = q.type === "multiple_choice" ? "multiple_choice" : "short_answer";
  if (type === "multiple_choice") {
    const options = Array.isArray(q.options)
      ? q.options.filter((x): x is string => typeof x === "string")
      : [];
    const answer = typeof q.answer === "string" ? q.answer : "";
    return { type: "multiple_choice", question, options, answer };
  }
  return { type: "short_answer", question };
}

export function normalizePractice(
  obj: unknown,
  fallbackLabel: string
): PracticeDoc {
  if (!obj || typeof obj !== "object") throw new Error("Invalid practice");
  const o = obj as Record<string, unknown>;
  const label = typeof o.label === "string" ? o.label : fallbackLabel;
  const questions = (Array.isArray(o.questions) ? o.questions : []).map(
    normalizeQuestion
  );
  if (questions.length === 0) throw new Error("No practice questions");
  return { label, questions };
}

function normalizeWorksheetAnswerBlock(raw: unknown): AnswerKeyDoc["worksheetAnswers"][number] {
  if (!raw || typeof raw !== "object") {
    return { type: "fill_in_the_blank", answers: [] };
  }
  const o = raw as Record<string, unknown>;
  const t = o.type;
  if (t === "matching") {
    const answers = Array.isArray(o.answers)
      ? o.answers.map(normalizePair).filter((p) => p.term || p.definition)
      : [];
    return { type: "matching", answers };
  }
  if (t === "short_answer") {
    const answers = Array.isArray(o.answers)
      ? o.answers.filter((x): x is string => typeof x === "string")
      : [];
    return { type: "short_answer", answers };
  }
  if (t === "extension") {
    return {
      type: "extension",
      answer: typeof o.answer === "string" ? o.answer : "",
    };
  }
  const answers = Array.isArray(o.answers)
    ? o.answers.filter((x): x is string => typeof x === "string")
    : [];
  return { type: "fill_in_the_blank", answers };
}

function normalizePracticeAnswerItem(raw: unknown): {
  question: string;
  answer: string;
} {
  if (!raw || typeof raw !== "object") return { question: "", answer: "" };
  const o = raw as Record<string, unknown>;
  return {
    question: typeof o.question === "string" ? o.question : "",
    answer: typeof o.answer === "string" ? o.answer : "",
  };
}

export function normalizeAnswerKey(
  obj: unknown,
  fallbackLabel: string
): AnswerKeyDoc {
  if (!obj || typeof obj !== "object") throw new Error("Invalid answer key");
  const o = obj as Record<string, unknown>;
  const label = typeof o.label === "string" ? o.label : fallbackLabel;
  const worksheetAnswers = Array.isArray(o.worksheetAnswers)
    ? o.worksheetAnswers.map(normalizeWorksheetAnswerBlock)
    : [];
  const practiceAnswers = Array.isArray(o.practiceAnswers)
    ? o.practiceAnswers.map(normalizePracticeAnswerItem)
    : [];
  return { label, worksheetAnswers, practiceAnswers };
}

/** Call 1 — metadata + summaries */
export async function runGenerateCall1(params: {
  inputType: InputMode;
  lessonPlanText?: string;
  topic?: string;
  gradeLevel?: string;
  teacherContext?: string;
}): Promise<{
  metadata: LessonMetadata;
  summaryA: SummaryDoc;
  summaryB: SummaryDoc;
  summaryC: SummaryDoc;
}> {
  const client = getAnthropicClient();
  const ctx = call1ContextBlock(params.teacherContext);

  const inputBlock =
    params.inputType === "file" && params.lessonPlanText
      ? `Here is the lesson plan:\n\n${params.lessonPlanText}`
      : `Create a lesson on: ${params.topic ?? "the topic"} for ${params.gradeLevel ?? "K-12"} students.`;

  const user = `${inputBlock}${ctx}

Return JSON in exactly this format:
{
  "metadata": {
    "topic": "...",
    "gradeLevel": "...",
    "teacherName": "",
    "subject": "",
    "keyConcepts": ["...", "...", "...", "...", "..."]
  },
  "summaryA": {
    "label": "Walk me through it",
    "content": "..."
  },
  "summaryB": {
    "label": "On level",
    "content": "..."
  },
  "summaryC": {
    "label": "Go deeper",
    "content": "..."
  }
}`;

  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 16384,
    messages: [{ role: "user", content: user }],
    system: `You are an expert educator specializing in differentiated instruction.
Return ONLY valid JSON, no preamble, no markdown.`,
  });

  const text = msg.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No text response");
  const json = parseClaudeJson<Record<string, unknown>>(text.text);
  return {
    metadata: normalizeMetadata(json.metadata),
    summaryA: normalizeSummary(json.summaryA, "Walk me through it"),
    summaryB: normalizeSummary(json.summaryB, "On level"),
    summaryC: normalizeSummary(json.summaryC, "Go deeper"),
  };
}

/** Call 2 — worksheets */
export async function runWorksheetsCall(params: {
  summaryA: SummaryDoc;
  summaryB: SummaryDoc;
  summaryC: SummaryDoc;
  teacherContext?: string;
}): Promise<{
  worksheetA: WorksheetDoc;
  worksheetB: WorksheetDoc;
  worksheetC: WorksheetDoc;
}> {
  const client = getAnthropicClient();
  const ctx = call234ContextBlock(params.teacherContext);
  const user = `Summaries:
SUMMARY A: ${params.summaryA.content}

SUMMARY B: ${params.summaryB.content}

SUMMARY C: ${params.summaryC.content}
${ctx}

Return JSON:
{
  "worksheetA": {
    "label": "Walk me through it",
    "wordBank": ["word1", "word2"],
    "exercises": [
      { "type": "fill_in_the_blank", "instruction": "Fill in the blank using the word bank.", "sentences": ["The process of _______ allows plants to make food."] },
      { "type": "matching", "instruction": "Match each term to its definition.", "pairs": [{ "term": "...", "definition": "..." }] }
    ]
  },
  "worksheetB": {
    "label": "On level",
    "exercises": [
      { "type": "fill_in_the_blank", "instruction": "Fill in the blanks.", "sentences": ["..."] },
      { "type": "short_answer", "instruction": "Answer in 1-2 sentences.", "questions": ["..."] }
    ]
  },
  "worksheetC": {
    "label": "Go deeper",
    "exercises": [
      { "type": "fill_in_the_blank", "instruction": "Fill in the blanks.", "sentences": ["..."] },
      { "type": "short_answer", "instruction": "Answer in 2-3 sentences.", "questions": ["..."] },
      { "type": "extension", "instruction": "Think about it.", "prompt": "..." }
    ]
  }
}`;

  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 16384,
    messages: [{ role: "user", content: user }],
    system: `You are an expert educator specializing in differentiated instruction.
Generate fill-in-the-blank worksheets. Return ONLY valid JSON, no preamble, no markdown.`,
  });

  const text = msg.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No worksheet response");
  const json = parseClaudeJson<Record<string, unknown>>(text.text);
  return {
    worksheetA: normalizeWorksheet(json.worksheetA, "Walk me through it"),
    worksheetB: normalizeWorksheet(json.worksheetB, "On level"),
    worksheetC: normalizeWorksheet(json.worksheetC, "Go deeper"),
  };
}

/** Call 3 — practice */
export async function runPracticeCall(params: {
  summaryA: SummaryDoc;
  summaryB: SummaryDoc;
  summaryC: SummaryDoc;
  teacherContext?: string;
}): Promise<{
  practiceA: PracticeDoc;
  practiceB: PracticeDoc;
  practiceC: PracticeDoc;
}> {
  const client = getAnthropicClient();
  const ctx = call234ContextBlock(params.teacherContext);
  const user = `Summaries:
SUMMARY A: ${params.summaryA.content}

SUMMARY B: ${params.summaryB.content}

SUMMARY C: ${params.summaryC.content}
${ctx}

Return JSON:
{
  "practiceA": {
    "label": "Walk me through it",
    "questions": [
      { "type": "multiple_choice", "question": "...", "options": ["A) ...", "B) ...", "C) ...", "D) ..."], "answer": "A" }
    ]
  },
  "practiceB": {
    "label": "On level",
    "questions": []
  },
  "practiceC": {
    "label": "Go deeper",
    "questions": []
  }
}`;

  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 16384,
    messages: [{ role: "user", content: user }],
    system: `You are an expert educator specializing in differentiated instruction.
Generate practice test style question sets. Return ONLY valid JSON, no preamble, no markdown.`,
  });

  const text = msg.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No practice response");
  const json = parseClaudeJson<Record<string, unknown>>(text.text);
  return {
    practiceA: normalizePractice(json.practiceA, "Walk me through it"),
    practiceB: normalizePractice(json.practiceB, "On level"),
    practiceC: normalizePractice(json.practiceC, "Go deeper"),
  };
}

/** Call 4 — answer keys */
export async function runAnswerKeysCall(params: {
  worksheetA: WorksheetDoc;
  worksheetB: WorksheetDoc;
  worksheetC: WorksheetDoc;
  practiceA: PracticeDoc;
  practiceB: PracticeDoc;
  practiceC: PracticeDoc;
}): Promise<{
  answerKeyA: AnswerKeyDoc;
  answerKeyB: AnswerKeyDoc;
  answerKeyC: AnswerKeyDoc;
}> {
  const client = getAnthropicClient();
  const ser = (w: WorksheetDoc) => JSON.stringify(w);
  const serP = (p: PracticeDoc) => JSON.stringify(p);

  const user = `Here are the worksheets and practice sets:
WORKSHEET A: ${ser(params.worksheetA)}
WORKSHEET B: ${ser(params.worksheetB)}
WORKSHEET C: ${ser(params.worksheetC)}
PRACTICE A: ${serP(params.practiceA)}
PRACTICE B: ${serP(params.practiceB)}
PRACTICE C: ${serP(params.practiceC)}

Return JSON:
{
  "answerKeyA": {
    "label": "Walk me through it",
    "worksheetAnswers": [
      { "type": "fill_in_the_blank", "answers": ["photosynthesis"] },
      { "type": "matching", "answers": [{ "term": "Chlorophyll", "definition": "..." }] }
    ],
    "practiceAnswers": [
      { "question": "...", "answer": "..." }
    ]
  },
  "answerKeyB": { "label": "On level", "worksheetAnswers": [], "practiceAnswers": [] },
  "answerKeyC": { "label": "Go deeper", "worksheetAnswers": [], "practiceAnswers": [] }
}`;

  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 16384,
    messages: [{ role: "user", content: user }],
    system: `You are an expert educator. Generate complete answer keys for the provided worksheets and practice sets.
Return ONLY valid JSON, no preamble, no markdown.`,
  });

  const text = msg.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No answer key response");
  const json = parseClaudeJson<Record<string, unknown>>(text.text);
  return {
    answerKeyA: normalizeAnswerKey(json.answerKeyA, "Walk me through it"),
    answerKeyB: normalizeAnswerKey(json.answerKeyB, "On level"),
    answerKeyC: normalizeAnswerKey(json.answerKeyC, "Go deeper"),
  };
}

export async function runRegenerateDocument(params: {
  docType: RegenerateDocType;
  tier: "a" | "b" | "c";
  teacherContext?: string;
  metadata: LessonMetadata;
  inputType: InputMode;
  lessonPlanText?: string;
  topic?: string;
  gradeLevel?: string;
  summaryA: SummaryDoc;
  summaryB: SummaryDoc;
  summaryC: SummaryDoc;
  worksheetA?: WorksheetDoc;
  worksheetB?: WorksheetDoc;
  worksheetC?: WorksheetDoc;
  practiceA?: PracticeDoc;
  practiceB?: PracticeDoc;
  practiceC?: PracticeDoc;
}): Promise<
  | { docType: "summary"; doc: SummaryDoc }
  | { docType: "worksheet"; doc: WorksheetDoc }
  | { docType: "practice"; doc: PracticeDoc }
  | { docType: "answerkey"; doc: AnswerKeyDoc }
> {
  const client = getAnthropicClient();
  const tierName =
    params.tier === "a"
      ? "A (Walk me through it)"
      : params.tier === "b"
        ? "B (On level)"
        : "C (Go deeper)";
  const ctx = params.teacherContext?.trim()
    ? `\n\nTeacher context: ${params.teacherContext.trim()}`
    : "";

  if (params.docType === "summary") {
    const inputBlock =
      params.inputType === "file" && params.lessonPlanText
        ? `Lesson plan:\n${params.lessonPlanText}`
        : `Topic: ${params.topic} for ${params.gradeLevel} students.`;

    const user = `${inputBlock}${ctx}

Regenerate ONLY the Tier ${tierName} lesson summary. Keep the same difficulty level and label style.

Return JSON only: { "summary": { "label": "...", "content": "..." } }`;

    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 8192,
      messages: [{ role: "user", content: user }],
      system: `You are an expert educator. Return ONLY valid JSON, no markdown.`,
    });
    const text = msg.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") throw new Error("No response");
    const json = parseClaudeJson<{ summary: unknown }>(text.text);
    const fallbacks = {
      a: "Walk me through it",
      b: "On level",
      c: "Go deeper",
    } as const;
    const doc = normalizeSummary(
      json.summary,
      fallbacks[params.tier]
    );
    return { docType: "summary", doc };
  }

  if (params.docType === "worksheet") {
    const user = `Summaries:
A: ${params.summaryA.content}
B: ${params.summaryB.content}
C: ${params.summaryC.content}
${ctx}

Regenerate ONLY the Tier ${tierName} worksheet (one worksheet object). Match structure: wordBank optional, exercises array with fill_in_the_blank, matching, short_answer, extension as appropriate.

Return JSON only: { "worksheet": { "label": "...", "wordBank": [], "exercises": [] } }`;

    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 8192,
      messages: [{ role: "user", content: user }],
      system: `You are an expert educator. Return ONLY valid JSON.`,
    });
    const text = msg.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") throw new Error("No response");
    const json = parseClaudeJson<{ worksheet: unknown }>(text.text);
    const fallbacks = {
      a: "Walk me through it",
      b: "On level",
      c: "Go deeper",
    } as const;
    const doc = normalizeWorksheet(json.worksheet, fallbacks[params.tier]);
    return { docType: "worksheet", doc };
  }

  if (params.docType === "practice") {
    const user = `Summaries:
A: ${params.summaryA.content}
B: ${params.summaryB.content}
C: ${params.summaryC.content}
${ctx}

Regenerate ONLY the Tier ${tierName} practice set.

Return JSON only: { "practice": { "label": "...", "questions": [] } }`;

    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 8192,
      messages: [{ role: "user", content: user }],
      system: `You are an expert educator. Return ONLY valid JSON.`,
    });
    const text = msg.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") throw new Error("No response");
    const json = parseClaudeJson<{ practice: unknown }>(text.text);
    const fallbacks = {
      a: "Walk me through it",
      b: "On level",
      c: "Go deeper",
    } as const;
    const doc = normalizePractice(json.practice, fallbacks[params.tier]);
    return { docType: "practice", doc };
  }

  const wa = params.worksheetA;
  const wb = params.worksheetB;
  const wc = params.worksheetC;
  const pa = params.practiceA;
  const pb = params.practiceB;
  const pc = params.practiceC;
  if (!wa || !wb || !wc || !pa || !pb || !pc) {
    throw new Error("Missing worksheets or practice for answer key regen");
  }

  const w =
    params.tier === "a" ? wa : params.tier === "b" ? wb : wc;
  const p =
    params.tier === "a" ? pa : params.tier === "b" ? pb : pc;

  const user = `WORKSHEET: ${JSON.stringify(w)}
PRACTICE: ${JSON.stringify(p)}
${ctx}

Regenerate ONLY the answer key for this tier (worksheet + practice answers).

Return JSON only: { "answerKey": { "label": "...", "worksheetAnswers": [], "practiceAnswers": [] } }`;

  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    messages: [{ role: "user", content: user }],
    system: `You are an expert educator. Return ONLY valid JSON.`,
  });
  const text = msg.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No response");
  const json = parseClaudeJson<{ answerKey: unknown }>(text.text);
  const fallbacks = {
    a: "Walk me through it",
    b: "On level",
    c: "Go deeper",
  } as const;
  const doc = normalizeAnswerKey(json.answerKey, fallbacks[params.tier]);
  return { docType: "answerkey", doc };
}

export type ChatHistoryTurn = { role: "user" | "assistant"; content: string };

/** Natural-language refinement: returns assistant message + partial document updates. */
export async function runChatRefinement(params: {
  instruction: string;
  currentDocuments: Record<string, unknown>;
  metadata: LessonMetadata;
  chatHistory: ChatHistoryTurn[];
  teacherContext?: string;
  /** Modal preview: JSON key e.g. summaryB — nudge model toward single-doc updates when appropriate */
  focusMaterialKey?: string;
  focusDocumentLabel?: string;
}): Promise<{ message: string; updatedDocs: Record<string, unknown> }> {
  const client = getAnthropicClient();
  const historyText = params.chatHistory
    .slice(-12)
    .map((m) => `${m.role === "user" ? "Teacher" : "Assistant"}: ${m.content}`)
    .join("\n\n");
  const ctx = params.teacherContext?.trim()
    ? `\nTeacher context (honor when rewriting): ${params.teacherContext.trim()}\n`
    : "";
  const focus =
    params.focusMaterialKey?.trim() && params.focusDocumentLabel?.trim()
      ? `\nPreview focus: The teacher is viewing "${params.focusMaterialKey.trim()}" (${params.focusDocumentLabel.trim()}) in the preview. If their instruction applies only to this document, return updatedDocs with ONLY that key (and no metadata). If they ask to change multiple tiers, all summaries, grade level, or similar, include every key you update.\n`
      : "";

  const user = `Current materials (JSON):
${JSON.stringify(params.currentDocuments)}

Metadata:
${JSON.stringify(params.metadata)}
${ctx}${focus}
Recent conversation:
${historyText || "(none)"}

Teacher instruction: ${JSON.stringify(params.instruction)}

Determine which documents to change. Return ONLY valid JSON, no markdown:
{
  "message": "Short warm confirmation, e.g. Updated Worksheet A to be simpler ✓",
  "updatedDocs": {
  }
}

Rules:
- Include ONLY keys that changed. Allowed keys: metadata, summaryA, summaryB, summaryC, worksheetA, worksheetB, worksheetC, practiceA, practiceB, practiceC, answerKeyA, answerKeyB, answerKeyC.
- Preserve each document's JSON shape exactly as in the input (same fields and structure).
- If you modify worksheetA/B/C or practiceA/B/C, include the matching answerKeyA/B/C with corrected answers.
- For metadata-only tweaks (e.g. grade level), update metadata and regenerate every student-facing document (summaries, worksheets, practices) and all answer keys if needed.`;

  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 16384,
    messages: [{ role: "user", content: user }],
    system: `You are an intelligent teaching assistant helping a teacher refine classroom materials.
The teacher gives natural-language instructions to modify generated documents.
Determine which documents need updates and return regenerated content for those only.
Return ONLY valid JSON, no preamble, no markdown fences.`,
  });

  const text = msg.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No chat response");
  const json = parseClaudeJson<{
    message?: unknown;
    updatedDocs?: unknown;
  }>(text.text);
  const message =
    typeof json.message === "string" && json.message.trim()
      ? json.message.trim()
      : "Your materials are updated.";
  const raw = json.updatedDocs;
  const updatedDocs: Record<string, unknown> =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  return { message, updatedDocs };
}
