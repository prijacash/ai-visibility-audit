import { Suspense } from "react";

import { AuditScreen } from "@/components/audit-screen";

export const metadata = { title: "Free score" };

export default function AuditPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-center">Loading the audit…</p>}>
      <AuditScreen view="free" />
    </Suspense>
  );
}
