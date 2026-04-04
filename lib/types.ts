export type Tier = "a" | "b" | "c";

export type InputMode = "file" | "topic";

export interface LessonMetadata {
  topic: string;
  gradeLevel: string;
  teacherName: string;
  subject: string;
  keyConcepts: string[];
}

export interface SummaryDoc {
  label: string;
  content: string;
}

export interface FillInBlankExercise {
  type: "fill_in_the_blank";
  instruction: string;
  sentences: string[];
}

export interface MatchingExercise {
  type: "matching";
  instruction: string;
  pairs: { term: string; definition: string }[];
}

export interface ShortAnswerBlockExercise {
  type: "short_answer";
  instruction: string;
  questions: string[];
}

export interface ExtensionExercise {
  type: "extension";
  instruction: string;
  prompt: string;
}

export type WorksheetExercise =
  | FillInBlankExercise
  | MatchingExercise
  | ShortAnswerBlockExercise
  | ExtensionExercise;

export interface WorksheetDoc {
  label: string;
  wordBank?: string[];
  exercises: WorksheetExercise[];
}

export interface MultipleChoiceQuestion {
  type: "multiple_choice";
  question: string;
  options: string[];
  answer: string;
}

export interface ShortAnswerQuestion {
  type: "short_answer";
  question: string;
}

export type PracticeQuestion = MultipleChoiceQuestion | ShortAnswerQuestion;

export interface PracticeDoc {
  label: string;
  questions: PracticeQuestion[];
}

export interface PracticeAnswerItem {
  question: string;
  answer: string;
}

export type WorksheetAnswerBlock =
  | { type: "fill_in_the_blank"; answers: string[] }
  | { type: "matching"; answers: { term: string; definition: string }[] }
  | { type: "short_answer"; answers: string[] }
  | { type: "extension"; answer: string };

export interface AnswerKeyDoc {
  label: string;
  worksheetAnswers: WorksheetAnswerBlock[];
  practiceAnswers: PracticeAnswerItem[];
}

/** Carried for single-doc regeneration */
export interface LessonPipelineContext {
  inputType: InputMode;
  lessonPlanText?: string;
  topic?: string;
  gradeLevel?: string;
  teacherContext: string;
}

export interface LessonLiftPayload {
  metadata: LessonMetadata;
  pipeline: LessonPipelineContext;
  summaryA: SummaryDoc;
  summaryB: SummaryDoc;
  summaryC: SummaryDoc;
  worksheetA: WorksheetDoc;
  worksheetB: WorksheetDoc;
  worksheetC: WorksheetDoc;
  practiceA: PracticeDoc;
  practiceB: PracticeDoc;
  practiceC: PracticeDoc;
  answerKeyA: AnswerKeyDoc;
  answerKeyB: AnswerKeyDoc;
  answerKeyC: AnswerKeyDoc;
}

/** After Call 1 — stored for /review */
export interface ReviewSessionState {
  inputType: InputMode;
  teacherContext: string;
  lessonPlanText?: string;
  topic?: string;
  gradeLevel?: string;
  metadata: LessonMetadata;
  summaryA: SummaryDoc;
  summaryB: SummaryDoc;
  summaryC: SummaryDoc;
}

export const SESSION_REVIEW_KEY = "lessonlift_review";
export const SESSION_RESULTS_KEY = "lessonlift_results";

export type RegenerateDocType =
  | "summary"
  | "worksheet"
  | "practice"
  | "answerkey";
