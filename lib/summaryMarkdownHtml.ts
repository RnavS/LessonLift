import DOMPurify from "dompurify";
import { marked } from "marked";
import TurndownService from "turndown";

marked.use({ breaks: true, gfm: true });

const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
});

const SANITIZE: {
  ALLOWED_TAGS: string[];
  ALLOWED_ATTR: string[];
} = {
  ALLOWED_TAGS: [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "ul",
    "ol",
    "li",
    "h1",
    "h2",
    "h3",
    "h4",
    "blockquote",
  ],
  ALLOWED_ATTR: [],
};

export function markdownToEditableHtml(markdown: string): string {
  const raw = marked.parse(markdown || "", { async: false }) as string;
  return DOMPurify.sanitize(raw, SANITIZE);
}

export function editableHtmlToMarkdown(html: string): string {
  const trimmed = html.trim();
  if (!trimmed) return "";
  return turndown.turndown(trimmed).trim();
}
