import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "h2",
  "h3",
  "h4",
  "p",
  "br",
  "hr",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "blockquote",
  "code",
  "pre",
  "a",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

export function renderSafeMarkdown(markdown: string): string {
  if (!markdown || !markdown.trim()) {
    return "";
  }
  const rawHtml = marked.parse(markdown, {
    async: false,
    gfm: true,
    breaks: false,
  });
  return sanitizeHtml(typeof rawHtml === "string" ? rawHtml : "", {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "rel", "target"],
      th: ["scope"],
    },
    allowedSchemes: ["https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? "";
        const isExternal = /^https?:\/\//i.test(href);
        return {
          tagName,
          attribs: {
            ...attribs,
            ...(isExternal
              ? { rel: "noopener noreferrer", target: "_blank" }
              : {}),
          },
        };
      },
    },
  });
}
