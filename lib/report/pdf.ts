import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { ENGINE_LABELS } from "@/lib/types";
import type { AuditRecord } from "@/lib/types";

const NAVY = rgb(0.043, 0.122, 0.227);
const TEAL = rgb(0.059, 0.541, 0.408);
const INK = rgb(0.12, 0.16, 0.22);
const MUTED = rgb(0.35, 0.4, 0.48);

function pdfText(value: string): string {
  return value
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "");
}

type Cursor = { page: PDFPage; y: number };

function addPage(doc: PDFDocument, font: PDFFont): Cursor {
  const page = doc.addPage([612, 792]);
  page.drawRectangle({ x: 0, y: 760, width: 612, height: 32, color: NAVY });
  page.drawText("AI Visibility Audit", {
    x: 48,
    y: 772,
    size: 11,
    font,
    color: rgb(1, 1, 1),
  });
  return { page, y: 736 };
}

function ensure(doc: PDFDocument, font: PDFFont, cursor: Cursor, needed: number): Cursor {
  if (cursor.y - needed > 48) return cursor;
  return addPage(doc, font);
}

function drawParagraph(
  doc: PDFDocument,
  font: PDFFont,
  cursor: Cursor,
  text: string,
  options: { size?: number; color?: ReturnType<typeof rgb>; gap?: number; indent?: number } = {},
): Cursor {
  const size = options.size ?? 11;
  const maxWidth = 516 - (options.indent ?? 0);
  const words = pdfText(text).split(/\s+/).filter(Boolean);
  let line = "";
  let current = cursor;
  const flush = (value: string) => {
    current = ensure(doc, font, current, size + 6);
    current.page.drawText(value, {
      x: 48 + (options.indent ?? 0),
      y: current.y,
      size,
      font,
      color: options.color ?? INK,
    });
    current = { page: current.page, y: current.y - size - 4 };
  };
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > maxWidth && line) {
      flush(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) flush(line);
  return { page: current.page, y: current.y - (options.gap ?? 8) };
}

export async function buildPdf(record: AuditRecord): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let cursor = addPage(doc, bold);

  cursor = drawParagraph(doc, bold, cursor, record.input.businessName, { size: 22, color: NAVY, gap: 4 });
  cursor = drawParagraph(
    doc,
    font,
    cursor,
    `${record.input.category} · ${record.input.city}`,
    { size: 12, color: MUTED, gap: 8 },
  );
  cursor = drawParagraph(doc, bold, cursor, `AI Visibility Score: ${record.score.overall} / 100`, {
    size: 16,
    color: TEAL,
    gap: 6,
  });
  cursor = drawParagraph(doc, font, cursor, record.verdict, { gap: 8 });

  if (record.dataLabel !== "live") {
    cursor = drawParagraph(
      doc,
      font,
      cursor,
      "Sample data. This report was not retrieved from ChatGPT.",
      { size: 10, color: MUTED, gap: 10 },
    );
  }

  cursor = drawParagraph(doc, bold, cursor, "What's missing", { size: 14, color: NAVY, gap: 6 });
  if (record.gaps.length === 0) {
    cursor = drawParagraph(doc, font, cursor, "No structural gaps were confirmed in this audit.", { gap: 6 });
  }
  for (const gap of record.gaps) {
    cursor = drawParagraph(doc, bold, cursor, gap.title, { size: 11, color: rgb(0.62, 0.07, 0.22), gap: 2 });
    cursor = drawParagraph(doc, font, cursor, gap.detail, { gap: 6 });
  }

  cursor = drawParagraph(doc, bold, cursor, "How to improve your GEO", { size: 14, color: NAVY, gap: 6 });
  record.fixes.forEach((fix, index) => {
    cursor = drawParagraph(doc, bold, cursor, `${index + 1}. ${fix.title} (${fix.impact} impact, ${fix.effort} effort)`, {
      gap: 2,
    });
    cursor = drawParagraph(doc, font, cursor, fix.why, { gap: 2 });
    cursor = drawParagraph(doc, font, cursor, `Do this: ${fix.action}`, { gap: 8 });
  });

  cursor = drawParagraph(doc, bold, cursor, "ChatGPT", { size: 14, color: NAVY, gap: 6 });
  for (const engine of record.engines) {
    const position =
      engine.status === "mentioned"
        ? engine.bestPosition
          ? `mentioned, best position ${engine.bestPosition}`
          : "mentioned, unranked"
        : engine.status === "absent"
          ? "not mentioned"
          : "not checked";
    const competitors = engine.competitors.length > 0 ? ` Competitors: ${engine.competitors.join(", ")}.` : "";
    cursor = drawParagraph(
      doc,
      font,
      cursor,
      `${ENGINE_LABELS[engine.engine]}: ${position} (${engine.mentionCount} of ${engine.queryCount}).${competitors}`,
      { gap: 4 },
    );
  }

  if (record.website) {
    cursor = drawParagraph(doc, bold, cursor, "Website", { size: 14, color: NAVY, gap: 6 });
    const speed =
      record.website.performanceScore == null
        ? "PageSpeed was not available."
        : `Mobile performance ${record.website.performanceScore}, SEO ${record.website.seoScore ?? "n/a"}.`;
    cursor = drawParagraph(doc, font, cursor, `${record.website.url}. ${speed}`, { gap: 4 });
    for (const check of record.website.checks) {
      cursor = drawParagraph(
        doc,
        font,
        cursor,
        `${check.passed ? "Pass" : "Fail"} - ${check.label}: ${check.detail}`,
        { gap: 3 },
      );
    }
  }

  if (record.listings.length > 0) {
    cursor = drawParagraph(doc, bold, { ...cursor, y: cursor.y - 6 }, "Listings", {
      size: 14,
      color: NAVY,
      gap: 6,
    });
    for (const listing of record.listings) {
      const label = listing.platform === "google" ? "Google Business" : "Yelp";
      const summary = listing.found
        ? `${listing.name ?? record.input.businessName}, rating ${listing.rating ?? "n/a"}, ${listing.reviewCount ?? "n/a"} reviews.`
        : "Not found.";
      cursor = drawParagraph(doc, font, cursor, `${label}: ${summary} ${listing.note}`, { gap: 4 });
    }
  }

  cursor = drawParagraph(doc, bold, { ...cursor, y: cursor.y - 6 }, "Prompts", {
    size: 14,
    color: NAVY,
    gap: 6,
  });
  for (const query of record.queries) {
    cursor = drawParagraph(
      doc,
      bold,
      cursor,
      `${query.branded ? "Brand check" : "Local prompt"}: ${query.text}`,
      { size: 11, gap: 3 },
    );
    const rows = record.mentions.filter((mention) => mention.queryId === query.id);
    for (const mention of rows) {
      const where = mention.mentioned
        ? mention.position
          ? `named at #${mention.position}`
          : "named, unranked"
        : "not named";
      cursor = drawParagraph(doc, font, cursor, `${ENGINE_LABELS[mention.engine]}: ${where}.`, {
        size: 10,
        color: MUTED,
        indent: 12,
        gap: 1,
      });
    }
    cursor = { ...cursor, y: cursor.y - 6 };
  }

  const pages = doc.getPages();
  pages.forEach((page, index) => {
    page.drawText(`Page ${index + 1} of ${pages.length}`, {
      x: 48,
      y: 28,
      size: 9,
      font,
      color: MUTED,
    });
  });

  doc.setTitle(`AI Visibility Audit - ${pdfText(record.input.businessName)}`);
  doc.setAuthor("AI Visibility Audit");
  return doc.save();
}
