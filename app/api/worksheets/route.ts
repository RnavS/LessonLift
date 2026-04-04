import { NextResponse } from "next/server";
import { runWorksheetsCall } from "@/lib/anthropic";
import type { SummaryDoc } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      summaryA?: SummaryDoc;
      summaryB?: SummaryDoc;
      summaryC?: SummaryDoc;
      teacherContext?: string;
    };

    if (!body.summaryA || !body.summaryB || !body.summaryC) {
      return NextResponse.json(
        { ok: false, code: "BAD_INPUT" as const },
        { status: 400 }
      );
    }

    const data = await runWorksheetsCall({
      summaryA: body.summaryA,
      summaryB: body.summaryB,
      summaryC: body.summaryC,
      teacherContext: body.teacherContext,
    });

    return NextResponse.json({ ok: true as const, data });
  } catch {
    return NextResponse.json(
      { ok: false, code: "GENERATE" as const },
      { status: 500 }
    );
  }
}
