import { NextResponse } from "next/server";
import { runGenerateCall1 } from "@/lib/anthropic";
import { FileParseError, parseFile } from "@/lib/parseFile";
import type { InputMode } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const inputType = (form.get("inputType") as string) === "topic" ? "topic" : "file";
    const teacherContext =
      typeof form.get("teacherContext") === "string"
        ? (form.get("teacherContext") as string)
        : undefined;
    const topic =
      typeof form.get("topic") === "string" ? (form.get("topic") as string) : "";
    const gradeLevel =
      typeof form.get("gradeLevel") === "string"
        ? (form.get("gradeLevel") as string)
        : "";

    let lessonPlanText: string | undefined;
    if (inputType === "file") {
      const file = form.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { ok: false, code: "NO_FILE" as const },
          { status: 400 }
        );
      }
      const name = file.name || "upload";
      const lower = name.toLowerCase();
      if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
        return NextResponse.json(
          { ok: false, code: "PARSE" as const },
          { status: 400 }
        );
      }
      const buf = Buffer.from(await file.arrayBuffer());
      try {
        lessonPlanText = await parseFile(buf, name);
      } catch (e) {
        if (e instanceof FileParseError) {
          return NextResponse.json(
            { ok: false, code: "PARSE" as const },
            { status: 422 }
          );
        }
        throw e;
      }
    } else {
      if (!topic.trim()) {
        return NextResponse.json(
          { ok: false, code: "NO_TOPIC" as const },
          { status: 400 }
        );
      }
    }

    const mode: InputMode = inputType;
    const data = await runGenerateCall1({
      inputType: mode,
      lessonPlanText,
      topic: topic.trim() || undefined,
      gradeLevel: gradeLevel.trim() || undefined,
      teacherContext,
    });

    return NextResponse.json({
      ok: true as const,
      data: {
        ...data,
        ...(mode === "file" && lessonPlanText
          ? { lessonPlanText }
          : {}),
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, code: "GENERATE" as const },
      { status: 500 }
    );
  }
}
