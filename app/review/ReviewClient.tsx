"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { LoadingState } from "@/components/LoadingState";
import type { LessonLiftPayload, LessonMetadata, ReviewSessionState } from "@/lib/types";
import {
  SESSION_RESULTS_KEY,
  SESSION_REVIEW_KEY,
} from "@/lib/types";

const GRADES = [
  { value: "K-2", label: "K–2" },
  { value: "3-5", label: "3–5" },
  { value: "6-8", label: "6–8" },
  { value: "9-12", label: "9–12" },
];

export default function ReviewClient() {
  const router = useRouter();
  const [base, setBase] = useState<ReviewSessionState | null>(null);
  const [meta, setMeta] = useState<LessonMetadata | null>(null);
  const [conceptDraft, setConceptDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState<"load" | "ready" | "empty">("load");

  useEffect(() => {
    queueMicrotask(() => {
      const raw = sessionStorage.getItem(SESSION_REVIEW_KEY);
      if (!raw) {
        setPhase("empty");
        return;
      }
      try {
        const r = JSON.parse(raw) as ReviewSessionState;
        setBase(r);
        setMeta({ ...r.metadata });
        setPhase("ready");
      } catch {
        setPhase("empty");
      }
    });
  }, []);

  const removeConcept = (c: string) => {
    if (!meta) return;
    setMeta({
      ...meta,
      keyConcepts: meta.keyConcepts.filter((x) => x !== c),
    });
  };

  const addConcept = () => {
    const t = conceptDraft.trim();
    if (!t || !meta) return;
    if (meta.keyConcepts.includes(t)) {
      setConceptDraft("");
      return;
    }
    setMeta({
      ...meta,
      keyConcepts: [...meta.keyConcepts, t],
    });
    setConceptDraft("");
  };

  const confirm = useCallback(async () => {
    if (!base || !meta) return;
    setLoading(true);
    try {
      const teacherContext = base.teacherContext;
      const summaries = {
        summaryA: base.summaryA,
        summaryB: base.summaryB,
        summaryC: base.summaryC,
      };

      const [wsRes, prRes] = await Promise.all([
        fetch("/api/worksheets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...summaries, teacherContext }),
        }),
        fetch("/api/practice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...summaries, teacherContext }),
        }),
      ]);

      const wsJson = (await wsRes.json()) as {
        ok: boolean;
        data?: Pick<
          LessonLiftPayload,
          "worksheetA" | "worksheetB" | "worksheetC"
        >;
      };
      const prJson = (await prRes.json()) as {
        ok: boolean;
        data?: Pick<
          LessonLiftPayload,
          "practiceA" | "practiceB" | "practiceC"
        >;
      };
      if (
        !wsRes.ok ||
        !wsJson.ok ||
        !wsJson.data ||
        !prRes.ok ||
        !prJson.ok ||
        !prJson.data
      ) {
        throw new Error("fail");
      }

      const akRes = await fetch("/api/answerkeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...wsJson.data,
          ...prJson.data,
        }),
      });
      const akJson = (await akRes.json()) as {
        ok: boolean;
        data?: Pick<
          LessonLiftPayload,
          "answerKeyA" | "answerKeyB" | "answerKeyC"
        >;
      };
      if (!akRes.ok || !akJson.ok || !akJson.data) throw new Error("fail");

      const pipeline: LessonLiftPayload["pipeline"] = {
        inputType: base.inputType,
        lessonPlanText: base.lessonPlanText,
        topic: base.topic,
        gradeLevel: base.gradeLevel,
        teacherContext,
      };

      const full: LessonLiftPayload = {
        metadata: meta,
        pipeline,
        ...summaries,
        ...wsJson.data,
        ...prJson.data,
        ...akJson.data,
      };

      sessionStorage.setItem(SESSION_RESULTS_KEY, JSON.stringify(full));
      sessionStorage.removeItem(SESSION_REVIEW_KEY);
      router.push("/results");
    } catch {
      setLoading(false);
      alert("Something went wrong — please try again.");
    }
  }, [base, meta, router]);

  if (phase === "load") {
    return (
      <div className="ll-page min-h-[40vh]" style={{ background: "var(--bg)" }} />
    );
  }

  if (phase === "empty" || !base || !meta) {
    return (
      <div className="ll-page min-h-[70vh] text-center" style={{ background: "var(--bg)" }}>
        <p className="mb-6 text-lg font-semibold" style={{ color: "var(--text-muted)" }}>
          Nothing to review yet. Start from the home page.
        </p>
        <Link
          href="/"
          className="inline-block rounded-[0.75rem] px-6 py-3 font-bold"
          style={{ background: "var(--cta)", color: "var(--text)" }}
        >
          Start over
        </Link>
      </div>
    );
  }

  if (loading) {
    return <LoadingState mode="parallel" />;
  }

  const field =
    "w-full rounded-[0.5rem] border-2 px-3 py-2 text-sm outline-none sm:text-base";

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <main className="ll-page max-w-2xl">
        <header className="mb-8 text-center">
          <h1
            className="mb-2 text-3xl sm:text-4xl"
            style={{ fontFamily: "var(--font-display)", color: "var(--text)" }}
          >
            Does this look right? ✏️
          </h1>
          <p style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}>
            Check what we found before we build your materials.
          </p>
        </header>

        <section
          className="ll-card-border ll-card-shadow mb-8 rounded-[1rem] p-5 sm:p-6"
          style={{ background: "var(--card-bg)" }}
        >
          <div className="mb-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[var(--text-muted)]">
                Topic
              </label>
              <input
                className={field}
                style={{
                  fontFamily: "var(--font-body)",
                  borderColor: "var(--border)",
                  background: "var(--card-bg)",
                  color: "var(--text)",
                }}
                value={meta.topic}
                onChange={(e) => setMeta({ ...meta, topic: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[var(--text-muted)]">
                Grade level
              </label>
              <select
                className={field}
                style={{
                  fontFamily: "var(--font-body)",
                  borderColor: "var(--border)",
                  background: "var(--card-bg)",
                  color: "var(--text)",
                }}
                value={meta.gradeLevel}
                onChange={(e) =>
                  setMeta({ ...meta, gradeLevel: e.target.value })
                }
              >
                {!GRADES.some((g) => g.value === meta.gradeLevel) ? (
                  <option value={meta.gradeLevel}>{meta.gradeLevel}</option>
                ) : null}
                {GRADES.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[var(--text-muted)]">
                Teacher name
              </label>
              <input
                className={field}
                style={{
                  fontFamily: "var(--font-body)",
                  borderColor: "var(--border)",
                  background: "var(--card-bg)",
                  color: "var(--text)",
                }}
                value={meta.teacherName}
                onChange={(e) =>
                  setMeta({ ...meta, teacherName: e.target.value })
                }
                placeholder="e.g. Mrs. Johnson"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[var(--text-muted)]">
                Subject
              </label>
              <input
                className={field}
                style={{
                  fontFamily: "var(--font-body)",
                  borderColor: "var(--border)",
                  background: "var(--card-bg)",
                  color: "var(--text)",
                }}
                value={meta.subject}
                onChange={(e) => setMeta({ ...meta, subject: e.target.value })}
                placeholder="e.g. Biology"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-[var(--text-muted)]">
              Key concepts
            </label>
            <div className="mb-3 flex flex-wrap gap-2">
              {meta.keyConcepts.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-semibold"
                  style={{
                    fontFamily: "var(--font-body)",
                    borderColor: "var(--border)",
                    background: "var(--tier-b-light)",
                  }}
                >
                  {c}
                  <button
                    type="button"
                    className="ml-1 font-bold"
                    onClick={() => removeConcept(c)}
                    aria-label={`Remove ${c}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                className={field}
                style={{
                  fontFamily: "var(--font-body)",
                  borderColor: "var(--border)",
                  flex: 1,
                }}
                value={conceptDraft}
                onChange={(e) => setConceptDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addConcept())}
                placeholder="Add a concept and press Enter"
              />
              <button
                type="button"
                onClick={addConcept}
                className="rounded-[0.5rem] px-4 py-2 text-sm font-bold"
                style={{ background: "var(--tier-c-light)", color: "var(--text)" }}
              >
                Add
              </button>
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={confirm}
          className="ll-card-shadow mb-6 w-full rounded-[0.75rem] py-3.5 text-base font-bold"
          style={{
            fontFamily: "var(--font-body)",
            background: "var(--cta)",
            color: "var(--text)",
          }}
        >
          Looks good, generate my materials!
        </button>

        <p className="text-center">
          <Link
            href="/"
            className="font-semibold underline decoration-2 underline-offset-4"
            style={{ fontFamily: "var(--font-body)", color: "var(--tier-b)" }}
          >
            Start over
          </Link>
        </p>
      </main>
    </div>
  );
}
