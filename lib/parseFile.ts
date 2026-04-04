import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

export class FileParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FileParseError";
  }
}

export async function parseFile(
  buffer: Buffer,
  fileName: string
): Promise<string> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ buffer });
    const text = (result.value ?? "").trim();
    if (!text) {
      throw new FileParseError("empty");
    }
    return text;
  }

  if (lower.endsWith(".pdf")) {
    const parser = new PDFParse({ data: buffer });
    try {
      const data = await parser.getText();
      const text = (data.text ?? "").trim();
      if (!text) {
        throw new FileParseError("empty");
      }
      return text;
    } finally {
      await parser.destroy();
    }
  }

  throw new FileParseError("unsupported");
}
