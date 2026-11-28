import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import { formatPrice } from "@/lib/pricing";
import type { FullReport } from "@/lib/types";

function ascii(value: string): string {
  return value
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/[•·]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7E]/g, "")
    .trim();
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = ascii(text).split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export async function renderReportPdf(report: FullReport): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.11, 0.13, 0.16);
  const teal = rgb(0.05, 0.3, 0.34);
  const muted = rgb(0.33, 0.35, 0.38);
  const width = 612;
  const height = 792;
  const margin = 54;
  let page = doc.addPage([width, height]);
  let y = height - margin;

  const newPage = () => {
    page = doc.addPage([width, height]);
    y = height - margin;
  };

  const ensure = (needed: number) => {
    if (y - needed < margin) newPage();
  };

  const drawLines = (lines: string[], font: PDFFont, size: number, color = ink, gap = 4) => {
    for (const line of lines) {
      ensure(size + gap);
      page.drawText(line, { x: margin, y: y - size, size, font, color });
      y -= size + gap;
    }
  };

  const heading = (text: string) => {
    y -= 8;
    ensure(22);
    page.drawText(ascii(text), { x: margin, y: y - 14, size: 14, font: bold, color: teal });
    y -= 22;
  };

  const paragraph = (text: string, size = 11) => {
    drawLines(wrap(text, regular, size, width - margin * 2), regular, size);
    y -= 6;
  };

  if (report.sample) {
    page.drawRectangle({ x: 0, y: height - 28, width, height: 28, color: rgb(0.96, 0.84, 0.64) });
    page.drawText("SAMPLE DATA - fictional demo, not a live assistant query", {
      x: margin,
      y: height - 18,
      size: 9,
      font: bold,
      color: ink,
    });
    y = height - 48;
  }

  page.drawText("AI Visibility Audit", { x: margin, y: y - 18, size: 18, font: bold, color: teal });
  y -= 28;
  paragraph(`${report.business.name} · ${report.business.city} · ${report.business.category}`, 12);
  paragraph(`Overall score ${report.score.overall} of 100. Full report ${formatPrice(report.price.cents)}.`, 11);
  paragraph(
    `Named in ${report.score.mentions} of ${report.score.answersScored} answers, on ${report.score.enginesMentioned} of ${report.score.enginesScored} assistants.`,
  );

  heading("Assistants");
  for (const engine of report.engines) {
    const position = engine.bestPosition ? `, best #${engine.bestPosition}` : "";
    const line =
      engine.status === "mentioned"
        ? `${engine.label}: mentioned ${engine.mentionCount} of ${engine.queryCount}${position}`
        : `${engine.label}: ${engine.status.replaceAll("_", " ")}${engine.note ? ` (${engine.note})` : ""}`;
    paragraph(line, 10);
  }

  heading("What this means");
  paragraph(report.narrative);

  heading("Questions");
  for (const query of report.queries) {
    paragraph(query, 11);
    const rows = report.answers.filter((answer) => answer.query === query);
    for (const answer of rows) {
      const where = answer.mentioned
        ? answer.position
          ? `named at #${answer.position}`
          : "named, unranked"
        : "not named";
      paragraph(`${answer.engine}: ${where}. ${answer.text || answer.note || ""}`, 9);
    }
  }

  heading("Competitors named instead");
  if (report.competitors.length === 0) paragraph("No competing names were extracted.");
  for (const competitor of report.competitors) {
    paragraph(`${competitor.name} — ${competitor.mentions} answers`, 10);
  }

  heading("Website");
  paragraph(report.website.url, 10);
  paragraph(
    `FAQ: ${flag(report.website.hasFaqContent)}. Schema: ${report.website.schemaTypes.join(", ") || "none"}. Contact: ${flag(report.website.hasContact)}. Booking: ${flag(report.website.hasBooking)}.`,
    10,
  );
  paragraph(
    `NAP consistent: ${flag(report.website.nap.consistent)}. Phones: ${report.website.nap.phones.join(", ") || "none"}.`,
    10,
  );
  if (report.website.performance != null) {
    paragraph(
      `PageSpeed mobile — performance ${report.website.performance}, SEO ${report.website.seo ?? "n/a"}, accessibility ${report.website.accessibility ?? "n/a"}.`,
      10,
    );
  }
  if (report.website.pageSpeedNote) paragraph(report.website.pageSpeedNote, 9);
  for (const note of report.website.notes) paragraph(note, 10);

  heading("Google and Yelp");
  paragraph(profileLine("Google Business", report.google), 10);
  for (const note of report.google.notes) paragraph(note, 9);
  paragraph(profileLine("Yelp", report.yelp), 10);
  for (const note of report.yelp.notes) paragraph(note, 9);

  heading("Fix plan");
  report.fixes.forEach((fix, index) => {
    paragraph(`${index + 1}. [${fix.priority}] ${fix.title}`, 11);
    paragraph(fix.why, 10);
    paragraph(fix.action, 10);
  });

  heading("How to read this");
  paragraph(
    "The score is a reading of these answers only. It is not a ranking from any assistant, and it is not a prediction of revenue. Sample reports use fictional businesses or a stable stand-in when no API keys are configured.",
  );

  const pages = doc.getPages();
  pages.forEach((item: PDFPage, index) => {
    item.drawText(`${index + 1} / ${pages.length}`, {
      x: width - margin - 40,
      y: 24,
      size: 9,
      font: regular,
      color: muted,
    });
  });

  return doc.save();
}

function flag(value: boolean | null): string {
  if (value == null) return "not checked";
  return value ? "yes" : "no";
}

function profileLine(
  label: string,
  profile: FullReport["google"],
): string {
  if (profile.status !== "found") return `${label}: ${profile.status.replaceAll("_", " ")}.`;
  const bits = [
    profile.name,
    profile.rating != null ? `${profile.rating} stars` : null,
    profile.reviewCount != null ? `${profile.reviewCount} reviews` : null,
    profile.address,
    profile.phone,
  ].filter(Boolean);
  return `${label}: ${bits.join(", ")}.`;
}
