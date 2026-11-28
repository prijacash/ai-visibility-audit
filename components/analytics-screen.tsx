"use client";

import { useEffect, useState } from "react";

import { Frame } from "@/components/shell";
import type { AnalyticsSummary, Bucket } from "@/lib/analytics";
import { formatPrice } from "@/lib/pricing";

type Payload = {
  mode: "demo" | "live";
  prices: { a: number; b: number };
  summary: AnalyticsSummary;
  storage: string;
};

export function AnalyticsScreen() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/analytics/summary")
      .then(async (response) => {
        if (!response.ok) throw new Error("Stats are unavailable.");
        setData((await response.json()) as Payload);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Stats are unavailable."));
  }, []);

  return (
    <Frame mode={data?.mode ?? "unknown"}>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
        <header>
          <h1 className="display text-4xl text-teal-deep">Ad test stats</h1>
          <p className="mt-3 max-w-3xl text-muted">
            These counts are the inputs for cost per sale: price variant, business category, UTM source, free audits,
            and paid reports. Pair them with ad spend outside this app. This page does not import ad costs.
          </p>
        </header>
        {error ? <p>{error}</p> : null}
        {!data && !error ? <p>Loading stats…</p> : null}
        {data ? (
          <>
            <p className="text-sm text-muted">
              Variant A is {formatPrice(data.prices.a)}. Variant B is {formatPrice(data.prices.b)}. {data.storage}
            </p>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Free audits" value={String(data.summary.freeAudits)} />
              <Stat label="Checkouts started" value={String(data.summary.checkouts)} />
              <Stat label="Paid reports" value={String(data.summary.paid)} />
              <Stat
                label="Conversion"
                value={data.summary.conversion == null ? "—" : `${Math.round(data.summary.conversion * 100)}%`}
              />
            </dl>
            <BucketTable title="By price variant" rows={data.summary.byVariant} />
            <BucketTable title="By category" rows={data.summary.byCategory} />
            <BucketTable title="By UTM source" rows={data.summary.bySource} />
          </>
        ) : null}
      </div>
    </Frame>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="display mt-1 text-3xl">{value}</dd>
    </div>
  );
}

function BucketTable({ title, rows }: { title: string; rows: Bucket[] }) {
  return (
    <section className="card overflow-x-auto p-5">
      <h2 className="display text-2xl">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Nothing recorded yet. Run a sample audit, then open checkout.</p>
      ) : (
        <table className="mt-4 w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="text-muted">
              <th className="py-2 font-medium">Group</th>
              <th className="py-2 font-medium">Free</th>
              <th className="py-2 font-medium">Checkouts</th>
              <th className="py-2 font-medium">Paid</th>
              <th className="py-2 font-medium">Revenue</th>
              <th className="py-2 font-medium">Conversion</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-line">
                <td className="py-2">{row.label}</td>
                <td>{row.freeAudits}</td>
                <td>{row.checkouts}</td>
                <td>{row.paid}</td>
                <td>{formatPrice(row.revenueCents)}</td>
                <td>{row.conversion == null ? "—" : `${Math.round(row.conversion * 100)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
