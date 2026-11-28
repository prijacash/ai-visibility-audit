import assert from "node:assert/strict";
import test from "node:test";
import { readPageSpeedScores } from "@/lib/website/pagespeed";
import { isBlockedHostname, isPrivateAddress } from "@/lib/website/safety";
import { auditHtml } from "@/lib/website/html";

const html = `<!doctype html>
<html><head>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"HVACBusiness","name":"Harbor & Pine HVAC","telephone":"(555) 010-0142"}
</script>
</head>
<body>
  <h1>Harbor & Pine HVAC</h1>
  <p>100 Demo Harbor Way, Irvine</p>
  <a href="tel:+15550100142">Call</a>
  <a href="/contact">Contact</a>
  <h2>Frequently asked questions</h2>
</body></html>`;

test("on-page checks read schema, FAQ, NAP, and contact from HTML", () => {
  const checks = Object.fromEntries(
    auditHtml(html, {
      businessName: "Harbor & Pine HVAC",
      phone: "(555) 010-0142",
      address: "100 Demo Harbor Way",
    }).map((check) => [check.id, check.passed]),
  );
  assert.equal(checks.faq, true);
  assert.equal(checks.schema_local, true);
  assert.equal(checks.schema_faq, false);
  assert.equal(checks.nap, true);
  assert.equal(checks.contact, true);
  assert.equal(checks.booking, false);
});

test("a mismatched phone fails the NAP check", () => {
  const nap = auditHtml(html, { businessName: "Harbor & Pine HVAC", phone: "(555) 010-0199" }).find(
    (check) => check.id === "nap",
  );
  assert.equal(nap?.passed, false);
});

test("PageSpeed scores are converted from lighthouse fractions", () => {
  const scores = readPageSpeedScores({
    lighthouseResult: { categories: { performance: { score: 0.46 }, seo: { score: 0.58 } } },
  });
  assert.deepEqual(scores, { performance: 46, seo: 58 });
  assert.deepEqual(readPageSpeedScores({}), { performance: null, seo: null });
});

test("private and local hosts are blocked before a fetch", () => {
  assert.equal(isBlockedHostname("localhost"), true);
  assert.equal(isBlockedHostname("metadata.google.internal"), true);
  assert.equal(isBlockedHostname("169.254.169.254"), true);
  assert.equal(isBlockedHostname("harborpinehvac.example"), false);
  assert.equal(isPrivateAddress("10.1.2.3"), true);
  assert.equal(isPrivateAddress("192.168.0.8"), true);
  assert.equal(isPrivateAddress("172.16.4.1"), true);
  assert.equal(isPrivateAddress("8.8.8.8"), false);
  assert.equal(isPrivateAddress("::1"), true);
});
