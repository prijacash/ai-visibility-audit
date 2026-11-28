export type SubscriptionStub = {
  id: "visibility-monthly";
  status: "stub";
  pitch: string;
};

/**
 * Monthly re-audit. Not for sale in this version.
 *
 * TODO: Create a recurring Stripe price and set STRIPE_SUBSCRIPTION_PRICE_ID.
 * TODO: Open Checkout with mode "subscription" from the report page.
 * TODO: On invoice.paid, run a full audit and append { at, score } to a history record.
 * TODO: Persist that history in a database. The file under /tmp cannot power a tracker.
 * TODO: Add a Vercel Cron on /api/cron/reaudit for schedules that are due.
 */
export function getSubscriptionStub(): SubscriptionStub {
  return {
    id: "visibility-monthly",
    status: "stub",
    pitch: "Re-run this audit every month and chart whether assistants start naming the business.",
  };
}
