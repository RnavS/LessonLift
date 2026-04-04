import { NextResponse } from "next/server";
import { runAnswerKeysCall } from "@/lib/anthropic";
import type { PracticeDoc, WorksheetDoc } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      worksheetA?: WorksheetDoc;
      worksheetB?: WorksheetDoc;
      worksheetC?: WorksheetDoc;
      practiceA?: PracticeDoc;
      practiceB?: PracticeDoc;
      practiceC?: PracticeDoc;
    };

    if (
      !body.worksheetA ||
      !body.worksheetB ||
      !body.worksheetC ||
      !body.practiceA ||
      !body.practiceB ||
      !body.practiceC
    ) {
      return NextResponse.json(
        { ok: false, code: "BAD_INPUT" as const },
        { status: 400 }
      );
    }

    const data = await runAnswerKeysCall({
      worksheetA: body.worksheetA,
      worksheetB: body.worksheetB,
      worksheetC: body.worksheetC,
      practiceA: body.practiceA,
      practiceB: body.practiceB,
      practiceC: body.practiceC,
    });

    return NextResponse.json({ ok: true as const, data });
  } catch {
    return NextResponse.json(
      { ok: false, code: "GENERATE" as const },
      { status: 500 }
    );
  }
}
