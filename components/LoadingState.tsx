"use client";

import { useEffect, useState } from "react";

const PARALLEL_MESSAGES = [
  "Crafting summaries for every learner...",
  "Building worksheets...",
  "Putting together practice sets...",
  "Writing answer keys...",
  "Almost ready!",
] as const;

type LoadingStateProps = {
  mode: "call1" | "parallel";
};

export function LoadingState({ mode }: LoadingStateProps) {
  const messages =
    mode === "call1"
      ? (["Reading your lesson plan..."] as const)
      : PARALLEL_MESSAGES;
  const [i, setI] = useState(0);

  useEffect(() => {
    if (messages.length <= 1) return undefined;
    const id = setInterval(() => {
      setI((n) => (n + 1) % messages.length);
    }, 2000);
    return () => clearInterval(id);
  }, [messages.length]);

  const msg = messages[mode === "call1" ? 0 : i];

  return (
    <div
      className="ll-page flex min-h-[70vh] flex-col items-center justify-center gap-8 text-center"
      style={{ background: "var(--tier-b-light)" }}
    >
      <div className="relative w-full max-w-xs px-4">
        <div className="ll-pencil-wrap inline-block text-5xl" aria-hidden>
          ✏️
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white/80">
          <div className="ll-writing-line mx-auto w-full max-w-[200px]" />
        </div>
      </div>
      <p
        className="min-h-[3rem] text-xl font-semibold transition-opacity duration-300"
        style={{
          fontFamily: "var(--font-body)",
          color: "var(--text)",
        }}
        key={msg}
      >
        {msg}
      </p>
    </div>
  );
}
