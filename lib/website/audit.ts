import { engineKeys } from "@/lib/config";
import { fetchJson, fetchText } from "@/lib/http";
import { auditHtml, type NapExpectation } from "@/lib/website/html";
import { pageSpeedEndpoint, readPageSpeedScores } from "@/lib/website/pagespeed";
import { assertPublicHttpUrl } from "@/lib/website/safety";
import type { WebsiteAudit } from "@/lib/types";

async function fetchHtml(rawUrl: string): Promise<string> {
  let current = await assertPublicHttpUrl(rawUrl);
  for (let hop = 0; hop < 3; hop += 1) {
    const body = await fetchText(current.toString());
    if (!body.startsWith("redirect:")) return body.slice(0, 1_000_000);
    current = await assertPublicHttpUrl(new URL(body.slice("redirect:".length), current).toString());
  }
  throw new Error("Too many redirects.");
}

export async function auditWebsite(
  rawUrl: string,
  expected: NapExpectation,
): Promise<WebsiteAudit> {
  const url = (await assertPublicHttpUrl(rawUrl)).toString();
  let html = "";
  let fetchError: string | null = null;
  try {
    html = await fetchHtml(url);
  } catch (error) {
    fetchError = error instanceof Error ? error.message : "The website could not be fetched.";
  }

  const checks = html
    ? auditHtml(html, expected)
    : [
        {
          id: "contact" as const,
          label: "Page fetch",
          passed: false,
          detail: fetchError ?? "The website could not be fetched.",
        },
      ];

  let performanceScore: number | null = null;
  let seoScore: number | null = null;
  try {
    const payload = await fetchJson(
      pageSpeedEndpoint(url, engineKeys().pagespeed),
      { method: "GET" },
      20_000,
    );
    const scores = readPageSpeedScores(payload);
    performanceScore = scores.performance;
    seoScore = scores.seo;
  } catch {
    performanceScore = null;
    seoScore = null;
  }

  return {
    source: "live",
    url,
    performanceScore,
    seoScore,
    checks,
  };
}
