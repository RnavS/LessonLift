"use client";

import { useCallback, useRef, useState } from "react";

type UploadZoneProps = {
  file: File | null;
  onFile: (file: File | null) => void;
  disabled?: boolean;
};

export function UploadZone({ file, onFile, disabled }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const pick = useCallback(() => {
    if (!disabled) inputRef.current?.click();
  }, [disabled]);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f && (f.name.toLowerCase().endsWith(".pdf") || f.name.toLowerCase().endsWith(".docx"))) {
      onFile(f);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const f = e.dataTransfer.files?.[0];
    if (f && (f.name.toLowerCase().endsWith(".pdf") || f.name.toLowerCase().endsWith(".docx"))) {
      onFile(f);
    }
  };

  const borderColor = dragOver ? "var(--tier-a)" : "var(--tier-b)";
  const bg = dragOver ? "var(--tier-a-light)" : "var(--card-bg)";

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        onChange={onChange}
        disabled={disabled}
      />
      <button
        type="button"
        onClick={pick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") pick();
        }}
        disabled={disabled}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className="ll-card-shadow w-full cursor-pointer rounded-[1.5rem] border-2 border-dashed p-10 text-center transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60"
        style={{
          borderColor,
          background: bg,
        }}
      >
        <div className="mb-3 text-4xl" aria-hidden>
          ✏️
        </div>
        <p
          className="mb-1 text-lg font-semibold"
          style={{ fontFamily: "var(--font-body)" }}
        >
          Drop your lesson plan here!
        </p>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          PDF or Word doc accepted
        </p>
        {file ? (
          <p className="mt-4 text-sm font-semibold" style={{ color: "var(--tier-b)" }}>
            Selected: {file.name}
          </p>
        ) : null}
      </button>
    </div>
  );
}
