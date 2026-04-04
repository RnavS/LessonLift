"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { BuntingBanner } from "@/components/BuntingBanner";
import { LoadingState } from "@/components/LoadingState";
import { TopicInput } from "@/components/TopicInput";
import { UploadZone } from "@/components/UploadZone";
import type { ReviewSessionState } from "@/lib/types";
import { SESSION_REVIEW_KEY } from "@/lib/types";

type Tab = "upload" | "topic";

export default function Home() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [topic, setTopic] = useState("");
  const [gradeLevel, setGradeLevel] = useState("");
  const [teacherContext, setTeacherContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit =
    tab === "upload"
      ? !!file
      : topic.trim().length > 0 && gradeLevel.trim().length > 0;

  const generate = useCallback(async () => {
    if (!canSubmit) return;
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("inputType", tab === "upload" ? "file" : "topic");
      if (tab === "upload" && file) {
        fd.append("file", file);
      } else {
        fd.append("topic", topic.trim());
        fd.append("gradeLevel", gradeLevel.trim());
      }
      const tc = teacherContext.trim();
      if (tc) fd.append("teacherContext", tc);

      const res = await fetch("/api/generate", { method: "POST", body: fd });
      const json = (await res.json()) as
        | {
            ok: true;
            data: {
              metadata: ReviewSessionState["metadata"];
              summaryA: ReviewSessionState["summaryA"];
              summaryB: ReviewSessionState["summaryB"];
              summaryC: ReviewSessionState["summaryC"];
              lessonPlanText?: string;
            };
          }
        | { ok: false; code: string };

      if (!res.ok || !json.ok) {
        const code = "code" in json ? json.code : "";
        if (code === "PARSE" || code === "NO_FILE" || code === "NO_TOPIC") {
          setError(
            code === "NO_TOPIC"
              ? "Enter a topic and grade level to continue."
              : "We couldn't read that file — try a PDF or Word doc."
          );
        } else {
          setError("Something went wrong — please try again.");
        }
        setLoading(false);
        return;
      }

      const review: ReviewSessionState = {
        inputType: tab === "upload" ? "file" : "topic",
        teacherContext: tc,
        lessonPlanText:
          tab === "upload" && "lessonPlanText" in json.data
            ? (json.data as { lessonPlanText?: string }).lessonPlanText
            : undefined,
        topic: tab === "topic" ? topic.trim() : undefined,
        gradeLevel: tab === "topic" ? gradeLevel.trim() : undefined,
        metadata: {
          ...json.data.metadata,
          teacherName: json.data.metadata.teacherName ?? "",
          subject: json.data.metadata.subject ?? "",
        },
        summaryA: json.data.summaryA,
        summaryB: json.data.summaryB,
        summaryC: json.data.summaryC,
      };

      sessionStorage.setItem(SESSION_REVIEW_KEY, JSON.stringify(review));
      router.push("/review");
    } catch {
      setError("Something went wrong — please try again.");
    } finally {
      setLoading(false);
    }
  }, [
    canSubmit,
    tab,
    file,
    topic,
    gradeLevel,
    teacherContext,
    router,
  ]);

  if (loading) {
    return <LoadingState mode="call1" />;
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <main className="ll-page">
        <BuntingBanner />

        <header className="mb-10 text-center">
          <h1
            className="mb-3 text-4xl tracking-tight sm:text-5xl"
            style={{
              fontFamily: "var(--font-display)",
              color: "var(--text)",
            }}
          >
            LessonLift
          </h1>
          <p
            className="mx-auto max-w-lg text-lg sm:text-xl"
            style={{
              fontFamily: "var(--font-body)",
              color: "var(--text-muted)",
            }}
          >
            Upload one lesson plan. Get materials for every learner.{" "}
            <span className="whitespace-nowrap" aria-hidden>
              ✏️ ⭐ 🍎
            </span>
          </p>
        </header>

        <div className="mx-auto max-w-xl">
          <div
            className="mb-6 flex rounded-[0.75rem] border-2 p-1"
            style={{ borderColor: "var(--border)", background: "var(--card-bg)" }}
          >
            <button
              type="button"
              onClick={() => setTab("upload")}
              className="flex-1 rounded-[0.5rem] py-2.5 text-sm font-bold transition-colors sm:text-base"
              style={{
                fontFamily: "var(--font-body)",
                background: tab === "upload" ? "var(--cta)" : "transparent",
                color: "var(--text)",
              }}
            >
              Upload a lesson plan
            </button>
            <button
              type="button"
              onClick={() => setTab("topic")}
              className="flex-1 rounded-[0.5rem] py-2.5 text-sm font-bold transition-colors sm:text-base"
              style={{
                fontFamily: "var(--font-body)",
                background: tab === "topic" ? "var(--cta)" : "transparent",
                color: "var(--text)",
              }}
            >
              Type a topic
            </button>
          </div>

          {tab === "upload" ? (
            <UploadZone file={file} onFile={setFile} disabled={loading} />
          ) : (
            <TopicInput
              topic={topic}
              gradeLevel={gradeLevel}
              onTopic={setTopic}
              onGradeLevel={setGradeLevel}
              disabled={loading}
            />
          )}

          <div className="mt-6">
            <label
              htmlFor="teacher-context"
              className="mb-2 block text-sm font-bold"
              style={{
                fontFamily: "var(--font-body)",
                color: "var(--text)",
              }}
            >
              Any extra context for your class?
            </label>
            <textarea
              id="teacher-context"
              value={teacherContext}
              onChange={(e) => setTeacherContext(e.target.value)}
              disabled={loading}
              rows={4}
              placeholder="e.g. My lower level students need lots of analogies, advanced students love real-world connections..."
              className="ll-card-shadow w-full resize-y rounded-[0.5rem] border-2 px-3 py-2.5 text-sm leading-relaxed outline-none transition-[box-shadow,border-color] placeholder:text-[var(--text-muted)] focus:border-[var(--tier-b)] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
              style={{
                fontFamily: "var(--font-body)",
                color: "var(--text)",
                background: "var(--card-bg)",
                borderColor: "var(--border)",
              }}
            />
          </div>

          {error ? (
            <p
              className="mt-4 text-center text-sm font-semibold"
              style={{ color: "var(--tier-a)" }}
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <button
            type="button"
            disabled={!canSubmit}
            onClick={generate}
            className="ll-card-shadow mt-6 w-full rounded-[0.75rem] py-3.5 text-base font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              fontFamily: "var(--font-body)",
              background: "var(--cta)",
              color: "var(--text)",
            }}
            onMouseEnter={(e) => {
              if (!canSubmit) return;
              e.currentTarget.style.background = "var(--cta-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "var(--cta)";
            }}
          >
            Generate
          </button>
        </div>

        <section className="mx-auto mt-16 max-w-4xl">
          <h2
            className="mb-6 text-center text-xl font-bold"
            style={{ fontFamily: "var(--font-display)", color: "var(--text)" }}
          >
            How it works
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StepCard
              icon="📄"
              title="Step 1"
              text="Upload a file or type your topic"
              bg="var(--tier-a-light)"
            />
            <StepCard
              icon="✨"
              title="Step 2"
              text="We build 12 differentiated documents"
              bg="var(--tier-b-light)"
            />
            <StepCard
              icon="🎒"
              title="Step 3"
              text="Download, print, and teach"
              bg="var(--tier-c-light)"
            />
          </div>
        </section>
      </main>
    </div>
  );
}

function StepCard({
  icon,
  title,
  text,
  bg,
}: {
  icon: string;
  title: string;
  text: string;
  bg: string;
}) {
  return (
    <div
      className="ll-card-border ll-card-shadow rounded-[1rem] p-5 text-center"
      style={{ background: bg }}
    >
      <div className="mb-2 text-3xl" aria-hidden>
        {icon}
      </div>
      <p className="text-sm font-bold" style={{ fontFamily: "var(--font-body)" }}>
        {title}
      </p>
      <p
        className="mt-1 text-sm leading-snug"
        style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}
      >
        {text}
      </p>
    </div>
  );
}
