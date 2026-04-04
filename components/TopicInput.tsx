"use client";

type TopicInputProps = {
  topic: string;
  gradeLevel: string;
  onTopic: (v: string) => void;
  onGradeLevel: (v: string) => void;
  disabled?: boolean;
};

const GRADES = [
  { value: "", label: "Select grade level" },
  { value: "K-2", label: "K–2" },
  { value: "3-5", label: "3–5" },
  { value: "6-8", label: "6–8" },
  { value: "9-12", label: "9–12" },
];

export function TopicInput({
  topic,
  gradeLevel,
  onTopic,
  onGradeLevel,
  disabled,
}: TopicInputProps) {
  const field =
    "w-full rounded-[0.5rem] border-2 px-3 py-2.5 text-sm outline-none transition-[border-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base";

  return (
    <div className="space-y-4 text-left">
      <div>
        <label
          htmlFor="lesson-topic"
          className="mb-2 block text-sm font-bold"
          style={{ fontFamily: "var(--font-body)", color: "var(--text)" }}
        >
          What&apos;s the lesson topic?
        </label>
        <input
          id="lesson-topic"
          type="text"
          value={topic}
          onChange={(e) => onTopic(e.target.value)}
          disabled={disabled}
          placeholder="e.g. Pythagorean theorem"
          className={`ll-card-shadow ${field}`}
          style={{
            fontFamily: "var(--font-body)",
            color: "var(--text)",
            background: "var(--card-bg)",
            borderColor: "var(--border)",
          }}
        />
      </div>
      <div>
        <label
          htmlFor="grade-level"
          className="mb-2 block text-sm font-bold"
          style={{ fontFamily: "var(--font-body)", color: "var(--text)" }}
        >
          Grade level
        </label>
        <select
          id="grade-level"
          value={gradeLevel}
          onChange={(e) => onGradeLevel(e.target.value)}
          disabled={disabled}
          className={`ll-card-shadow ${field}`}
          style={{
            fontFamily: "var(--font-body)",
            color: "var(--text)",
            background: "var(--card-bg)",
            borderColor: "var(--border)",
          }}
        >
          {GRADES.map((g) => (
            <option key={g.value || "empty"} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
