"use client";

import JSZip from "jszip";
import { saveAs } from "file-saver";
import { buildAllPdfFiles } from "./generatePDF";
import type { LessonLiftPayload } from "./types";

export async function downloadAllZip(payload: LessonLiftPayload): Promise<void> {
  const zip = new JSZip();
  for (const { path, blob } of buildAllPdfFiles(payload)) {
    zip.file(path, blob);
  }
  const out = await zip.generateAsync({ type: "blob" });
  saveAs(out, "LessonLift_Materials.zip");
}
