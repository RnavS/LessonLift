import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LessonLift",
  description:
    "Upload one lesson plan. Get differentiated summaries and practice sets for every learner.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
