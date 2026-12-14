import type { Block, Image, ListItem } from "../src/types/api";

const MEDIA_PATH = "/api/v1/media";
const INLINE_TAGS = new Set(["b", "strong", "i", "em", "u", "mark", "code", "sup", "sub", "s"]);
const SAFE_LINK = /^(https?:\/\/|mailto:|\/(?!\/)|#)/i;

export const mediaUrl = (id: string) => `${MEDIA_PATH}/${id}`;

export const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const decodeAmpersands = (value: string) => value.replace(/&amp;/gi, "&");

/**
 * Rebuilds inline HTML from an allow-list. Attributes are never copied across:
 * tags are re-emitted from scratch, and links only when their address is safe.
 */
export function sanitiseInline(value: unknown): string {
  if (typeof value !== "string") return "";
  const openLinks: boolean[] = [];
  return value
    .split(/(<[^<>]*>)/)
    .map((part) => {
      const tag = /^<(\/?)([a-z0-9]+)\b([^<>]*)>$/i.exec(part);
      if (!tag) {
        return part
          .replace(/&(?!(?:[a-z][a-z0-9]*|#\d+|#x[\da-f]+);)/gi, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
      }
      const [, closing, rawName, attributes] = tag;
      const name = rawName!.toLowerCase();
      if (name === "br") return "<br>";
      if (INLINE_TAGS.has(name)) return `<${closing}${name}>`;
      if (name !== "a") return "";
      if (closing) return openLinks.pop() ? "</a>" : "";
      const href = decodeAmpersands(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attributes!)?.slice(1).find(Boolean) ?? "").trim();
      const safe = SAFE_LINK.test(href);
      openLinks.push(safe);
      if (!safe) return "";
      const external = /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${escapeHtml(href)}"${external}>`;
    })
    .join("");
}

/** Plain text of an inline HTML string, for word counts and descriptions. */
export const toText = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

interface EditorBlock {
  type?: string;
  data?: Record<string, unknown>;
}

export function toImage(fileId: unknown, externalUrl: unknown, alt: unknown): Image | null {
  const text = typeof alt === "string" ? alt : "";
  if (typeof fileId === "string" && fileId) return { src: mediaUrl(fileId), alt: text };
  if (typeof externalUrl === "string" && /^https:\/\//i.test(externalUrl)) return { src: externalUrl, alt: text };
  return null;
}

function toListItems(items: unknown): ListItem[] {
  if (!Array.isArray(items)) return [];
  return items.map((item: unknown) => {
    if (typeof item === "string") return { html: sanitiseInline(item), items: [] };
    const entry = (item ?? {}) as { content?: unknown; text?: unknown; items?: unknown };
    return { html: sanitiseInline(entry.content ?? entry.text), items: toListItems(entry.items) };
  });
}

function toBlock({ type, data = {} }: EditorBlock): Block | null {
  switch (type) {
    case "paragraph": {
      const html = sanitiseInline(data.text);
      return toText(html) ? { type: "paragraph", html } : null;
    }
    case "header": {
      const level = Math.min(4, Math.max(2, Number(data.level) || 2)) as 2 | 3 | 4;
      return { type: "heading", level, html: sanitiseInline(data.text) };
    }
    case "image": {
      const file = (data.file ?? {}) as { fileId?: unknown; url?: unknown };
      const captionHtml = sanitiseInline(data.caption);
      const image = toImage(file.fileId, file.url, data.alt || toText(captionHtml));
      return image && { type: "image", image, captionHtml };
    }
    case "quote":
      return { type: "quote", html: sanitiseInline(data.text), captionHtml: sanitiseInline(data.caption) };
    case "list":
    case "nestedlist":
      return { type: "list", ordered: data.style === "ordered", items: toListItems(data.items) };
    case "delimiter":
      return { type: "divider" };
    default:
      return null;
  }
}

export function toBlocks(content: unknown): Block[] {
  const blocks = (content as { blocks?: unknown } | null)?.blocks;
  if (!Array.isArray(blocks)) return [];
  return blocks.map((block: EditorBlock) => toBlock(block ?? {})).filter((block): block is Block => block !== null);
}

const listText = (items: ListItem[]): string => items.map((item) => `${item.html} ${listText(item.items)}`).join(" ");

export function readingMinutes(blocks: Block[]): number {
  const words = blocks
    .map((block) => ("html" in block ? block.html : block.type === "list" ? listText(block.items) : ""))
    .reduce((total, html) => total + toText(html).split(" ").filter(Boolean).length, 0);
  return Math.max(1, Math.round(words / 220));
}
