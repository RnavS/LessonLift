"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  practiceDocToStudentText,
  summaryToPlainText,
  worksheetToPlainText,
} from "@/lib/plainText";
import type { LessonLiftPayload } from "@/lib/types";
import { SESSION_RESULTS_KEY } from "@/lib/types";

function parsePayload(raw: string): LessonLiftPayload | null {
  try {
    return JSON.parse(raw) as LessonLiftPayload;
  } catch {
    return null;
  }
}

export default function PrintClient() {
  const [phase, setPhase] = useState<"init" | "ready" | "empty">("init");
  const [payload, setPayload] = useState<LessonLiftPayload | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const raw = sessionStorage.getItem(SESSION_RESULTS_KEY);
      if (!raw) {
        setPhase("empty");
        return;
      }
      const p = parsePayload(raw);
      if (!p) {
        setPhase("empty");
        return;
      }
      setPayload(p);
      setPhase("ready");
    });
  }, []);

  useEffect(() => {
    if (phase !== "ready" || !payload) return undefined;
    const t = window.setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [phase, payload]);

  if (phase === "init") {
    return (
      <div className="p-8 text-center" style={{ fontFamily: "var(--font-body)" }}>
        Loading…
      </div>
    );
  }

  if (phase === "empty" || !payload) {
    return (
      <div className="p-8 text-center">
        <p className="mb-4">No materials to print.</p>
        <Link href="/">Home</Link>
      </div>
    );
  }

  const p = payload;
  const blocks: { title: string; body: string }[] = [
    {
      title: `Lesson Summary — ${p.summaryA.label}`,
      body: summaryToPlainText(p.summaryA.content),
    },
    {
      title: `Lesson Summary — ${p.summaryB.label}`,
      body: summaryToPlainText(p.summaryB.content),
    },
    {
      title: `Lesson Summary — ${p.summaryC.label}`,
      body: summaryToPlainText(p.summaryC.content),
    },
    {
      title: `Worksheet — ${p.worksheetA.label}`,
      body: worksheetToPlainText(p.worksheetA),
    },
    {
      title: `Worksheet — ${p.worksheetB.label}`,
      body: worksheetToPlainText(p.worksheetB),
    },
    {
      title: `Worksheet — ${p.worksheetC.label}`,
      body: worksheetToPlainText(p.worksheetC),
    },
    {
      title: `Practice Set — ${p.practiceA.label}`,
      body: practiceDocToStudentText(p.practiceA),
    },
    {
      title: `Practice Set — ${p.practiceB.label}`,
      body: practiceDocToStudentText(p.practiceB),
    },
    {
      title: `Practice Set — ${p.practiceC.label}`,
      body: practiceDocToStudentText(p.practiceC),
    },
  ];

  return (
    <div className="print-root bg-white text-black">
      <div className="no-print mb-4 p-4 text-center">
        <p className="mb-2 text-sm">Print dialog should open automatically. Answer keys are not included.</p>
        <button
          type="button"
          className="rounded-lg border px-4 py-2 font-bold"
          onClick={() => window.print()}
        >
          Print again
        </button>
      </div>
      {blocks.map((b, i) => (
        <section
          key={b.title}
          className={`print-doc px-8 py-10 ${i > 0 ? "print-break" : ""}`}
        >
          <h1 className="mb-4 text-xl font-bold">{b.title}</h1>
          <div
            className="whitespace-pre-wrap text-sm leading-relaxed"
            style={{ fontFamily: "Georgia, serif" }}
          >
            {b.body}
          </div>
        </section>
      ))}
    </div>
  );
}
