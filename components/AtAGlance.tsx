import type { LessonMetadata } from "@/lib/types";

type AtAGlanceProps = {
  metadata: LessonMetadata;
  documentCount?: number;
};

export function AtAGlance({ metadata, documentCount = 12 }: AtAGlanceProps) {
  const concepts = metadata.keyConcepts.slice(0, 6);

  return (
    <section
      className="ll-card-border ll-card-shadow mb-10 rounded-[1rem] p-5 sm:p-6"
      style={{
        background: "var(--card-bg)",
        borderColor: "var(--border)",
      }}
      aria-label="Lesson overview"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xl" aria-hidden>
          ⭐
        </span>
        <h2
          className="text-lg font-bold"
          style={{ fontFamily: "var(--font-body)", color: "var(--text)" }}
        >
          At a glance
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p
            className="mb-1 text-xs font-bold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Topic
          </p>
          <p
            className="text-base font-bold"
            style={{ fontFamily: "var(--font-body)", color: "var(--text)" }}
          >
            {metadata.topic}
          </p>
        </div>

        <div>
          <p
            className="mb-1 text-xs font-bold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Grade level
          </p>
          <p
            className="text-base font-semibold"
            style={{ fontFamily: "var(--font-body)", color: "var(--text)" }}
          >
            {metadata.gradeLevel}
          </p>
        </div>

        <div>
          <p
            className="mb-1 text-xs font-bold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Teacher & subject
          </p>
          <p
            className="text-sm font-semibold leading-snug"
            style={{ fontFamily: "var(--font-body)", color: "var(--text)" }}
          >
            {metadata.teacherName?.trim() || "—"}
            {metadata.subject?.trim()
              ? ` · ${metadata.subject.trim()}`
              : ""}
          </p>
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <p
            className="mb-2 text-xs font-bold uppercase tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Key concepts
          </p>
          <ul className="flex flex-wrap gap-2">
            {concepts.length === 0 ? (
              <li className="text-sm" style={{ color: "var(--text-muted)" }}>
                —
              </li>
            ) : (
              concepts.map((c) => (
                <li
                  key={c}
                  className="rounded-full border px-3 py-1 text-sm font-semibold"
                  style={{
                    fontFamily: "var(--font-body)",
                    borderColor: "var(--border)",
                    background: "var(--tier-b-light)",
                    color: "var(--text)",
                  }}
                >
                  {c}
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      <p
        className="mt-4 text-sm font-semibold"
        style={{ fontFamily: "var(--font-body)", color: "var(--text-muted)" }}
      >
        Documents generated:{" "}
        <span style={{ color: "var(--text)" }}>
          {documentCount} documents across 3 tiers
        </span>
      </p>
    </section>
  );
}
