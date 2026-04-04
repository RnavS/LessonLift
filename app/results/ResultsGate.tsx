"use client";

import dynamic from "next/dynamic";

const ResultsClient = dynamic(() => import("./ResultsClient"), {
  ssr: false,
  loading: () => (
    <div className="ll-page min-h-[50vh]" style={{ background: "var(--bg)" }} />
  ),
});

export default function ResultsGate() {
  return <ResultsClient />;
}
