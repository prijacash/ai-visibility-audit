import { Suspense } from "react";

import { SuccessScreen } from "@/components/success-screen";

export const metadata = { title: "Report ready" };

export default function SuccessPage() {
  return (
    <Suspense fallback={<p className="px-4 py-16 text-center">Confirming payment…</p>}>
      <SuccessScreen />
    </Suspense>
  );
}
