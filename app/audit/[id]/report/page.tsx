import { Suspense } from "react";

import { AuditScreen } from "@/components/audit-screen";

export const metadata = { title: "Full report" };

export default function ReportPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-center">Loading the report…</p>}>
      <AuditScreen view="report" />
    </Suspense>
  );
}
