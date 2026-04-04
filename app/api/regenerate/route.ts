import { NextResponse } from "next/server";
import { runRegenerateDocument } from "@/lib/anthropic";
import type {
  InputMode,
  LessonMetadata,
  PracticeDoc,
  RegenerateDocType,
  SummaryDoc,
  Tier,
  WorksheetDoc,
} from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      docType?: RegenerateDocType;
      tier?: Tier;
      teacherContext?: string;
      metadata?: LessonMetadata;
      inputType?: InputMode;
      lessonPlanText?: string;
      topic?: string;
      gradeLevel?: string;
      summaryA?: SummaryDoc;
      summaryB?: SummaryDoc;
      summaryC?: SummaryDoc;
      worksheetA?: WorksheetDoc;
      worksheetB?: WorksheetDoc;
      worksheetC?: WorksheetDoc;
      practiceA?: PracticeDoc;
      practiceB?: PracticeDoc;
      practiceC?: PracticeDoc;
    };

    if (
      !body.docType ||
      !body.tier ||
      !body.metadata ||
      !body.inputType ||
      !body.summaryA ||
      !body.summaryB ||
      !body.summaryC
    ) {
      return NextResponse.json(
        { ok: false, code: "BAD_INPUT" as const },
        { status: 400 }
      );
    }

    const result = await runRegenerateDocument({
      docType: body.docType,
      tier: body.tier,
      teacherContext: body.teacherContext,
      metadata: body.metadata,
      inputType: body.inputType,
      lessonPlanText: body.lessonPlanText,
      topic: body.topic,
      gradeLevel: body.gradeLevel,
      summaryA: body.summaryA,
      summaryB: body.summaryB,
      summaryC: body.summaryC,
      worksheetA: body.worksheetA,
      worksheetB: body.worksheetB,
      worksheetC: body.worksheetC,
      practiceA: body.practiceA,
      practiceB: body.practiceB,
      practiceC: body.practiceC,
    });

    return NextResponse.json({
      ok: true as const,
      docType: result.docType,
      doc: result.doc,
    });
  } catch {
    return NextResponse.json(
      { ok: false, code: "GENERATE" as const },
      { status: 500 }
    );
  }
}
