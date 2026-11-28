import { Suspense } from "react";

import { AnalyticsScreen } from "@/components/analytics-screen";

export const metadata = { title: "Ad test stats" };

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-center">Loading stats…</p>}>
      <AnalyticsScreen />
    </Suspense>
  );
}
