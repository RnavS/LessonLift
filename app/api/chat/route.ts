import { runChatRefinement, type ChatHistoryTurn } from "@/lib/anthropic";
import type { LessonMetadata } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      instruction?: string;
      currentDocuments?: Record<string, unknown>;
      metadata?: LessonMetadata;
      chatHistory?: ChatHistoryTurn[];
      teacherContext?: string;
      focusMaterialKey?: string;
      focusDocumentLabel?: string;
    };
    const instruction = typeof body.instruction === "string" ? body.instruction.trim() : "";
    if (!instruction) {
      return Response.json({ ok: false, error: "empty" }, { status: 400 });
    }
    const currentDocuments =
      body.currentDocuments && typeof body.currentDocuments === "object"
        ? body.currentDocuments
        : {};
    const metadata = body.metadata ?? ({} as LessonMetadata);
    const chatHistory = Array.isArray(body.chatHistory) ? body.chatHistory : [];

    const { message, updatedDocs } = await runChatRefinement({
      instruction,
      currentDocuments,
      metadata,
      chatHistory,
      teacherContext: body.teacherContext,
      focusMaterialKey: body.focusMaterialKey,
      focusDocumentLabel: body.focusDocumentLabel,
    });

    return Response.json({ ok: true, message, updatedDocs });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
