import type { Block, ListItem } from "@/types/api";
import CmsImage from "./CmsImage";

// All `html` here has been rebuilt from an allow-list by the API (server/blocks.ts).
const html = (value: string) => ({ dangerouslySetInnerHTML: { __html: value } });

function List({ ordered, items }: { ordered: boolean; items: ListItem[] }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`${ordered ? "list-decimal" : "list-disc"} pl-6 flex flex-col gap-2 font-story text-ink text-[1.1875rem] leading-[1.65] marker:text-accent`}>
      {items.map((item, index) => (
        <li key={index}>
          <span {...html(item.html)} />
          {item.items.length > 0 && <List ordered={ordered} items={item.items} />}
        </li>
      ))}
    </Tag>
  );
}

function ContentBlock({ block }: { block: Block }) {
  switch (block.type) {
    case "paragraph":
      return <p className="font-story text-ink text-[1.1875rem] leading-[1.65]" {...html(block.html)} />;
    case "heading": {
      const Tag = `h${block.level}` as const;
      return <Tag className="font-serif font-semibold tracking-[-0.01em] text-2xl leading-snug mt-6" {...html(block.html)} />;
    }
    case "image":
      return (
        <figure className="my-4">
          <div className="overflow-hidden bg-placeholder">
            <CmsImage image={block.image} sizes="(min-width: 640px) 608px, 100vw" className="w-full object-cover" />
          </div>
          {block.captionHtml && (
            <figcaption className="text-muted text-[13px] mt-2 font-sans leading-relaxed" {...html(block.captionHtml)} />
          )}
        </figure>
      );
    case "quote":
      return (
        <figure className="border-l-2 border-ink pl-6 my-4">
          <blockquote className="font-serif text-2xl leading-snug text-ink">
            &ldquo;<span {...html(block.html)} />&rdquo;
          </blockquote>
          {block.captionHtml && <figcaption className="text-muted text-sm mt-4 font-sans" {...html(block.captionHtml)} />}
        </figure>
      );
    case "list":
      return <List ordered={block.ordered} items={block.items} />;
    case "divider":
      return <hr className="border-line my-6 w-24 mx-auto" />;
  }
}

export default function ArticleContent({ blocks }: { blocks: Block[] }) {
  return (
    <div className="rich-text flex flex-col gap-6">
      {blocks.map((block, index) => <ContentBlock key={index} block={block} />)}
    </div>
  );
}
