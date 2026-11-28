/**
 * Monthly re-audit subscription.
 *
 * TODO(subscription):
 * - Create a Stripe Billing price (STRIPE_SUBSCRIPTION_PRICE_ID) in test mode.
 * - Checkout mode "subscription" instead of a one-time payment.
 * - On invoice.paid, re-run runFullAudit and email the score change since the last report.
 * - Persist the score series. The JSON file store is not durable on Vercel;
 *   use a database before turning this on.
 * - Add a cancel path through the Stripe customer portal.
 *
 * Until that exists, the API records interest and does not charge anyone.
 */
export function subscriptionStubMessage(): string {
  return "Interest saved. Monthly re-audits are not built yet, and nothing was charged.";
}
