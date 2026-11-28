import { getCheckoutMode } from "@/lib/config";
import { profileById } from "@/lib/demo/catalog";
import { auditIdFor } from "@/lib/ids";
import { verifyAuditToken } from "@/lib/billing/token";
import { readPaidSession } from "@/lib/billing/stripe";
import { findLatestOrder, findOrder } from "@/lib/store/orders";
import type { AuditInput, PriceVariant, Utm } from "@/lib/types";

export type ReportAccess =
  | { ok: true; input: AuditInput; variant: PriceVariant; utm: Utm; sessionId?: string }
  | { ok: false; error: string; status: number };

export async function authorizeReport(options: {
  id: string;
  input?: AuditInput;
  token?: string;
  sessionId?: string;
  variant?: PriceVariant;
  utm?: Utm;
}): Promise<ReportAccess> {
  if (options.sessionId?.startsWith("cs_")) {
    if (getCheckoutMode() !== "stripe") {
      return { ok: false, error: "Stripe checkout is not configured.", status: 400 };
    }
    const paid = await readPaidSession(options.sessionId);
    if (!paid || paid.auditId !== options.id) {
      return { ok: false, error: "That Stripe payment was not confirmed for this audit.", status: 402 };
    }
    return {
      ok: true,
      input: paid.input,
      variant: paid.variant,
      utm: paid.utm,
      sessionId: options.sessionId,
    };
  }

  if (options.sessionId?.startsWith("sim_")) {
    const order = findOrder(options.sessionId);
    if (!order || order.auditId !== options.id) {
      return { ok: false, error: "That test checkout was not found.", status: 402 };
    }
    return {
      ok: true,
      input: order.input,
      variant: order.variant,
      utm: order.utm ?? {},
      sessionId: options.sessionId,
    };
  }

  if (options.token) {
    if (getCheckoutMode() !== "simulated") {
      return { ok: false, error: "This deployment confirms payment with Stripe.", status: 402 };
    }
    if (!verifyAuditToken(options.id, options.token)) {
      return { ok: false, error: "The checkout token is not valid.", status: 402 };
    }
    const input = options.input ?? findLatestOrder(options.id)?.input ?? profileInput(options.id);
    if (!input) {
      return { ok: false, error: "Run the audit again from this browser so the report can be rebuilt.", status: 404 };
    }
    if (auditIdFor(input) !== options.id) {
      return { ok: false, error: "This business does not match the paid audit.", status: 400 };
    }
    return {
      ok: true,
      input,
      variant: options.variant ?? findLatestOrder(options.id)?.variant ?? "a",
      utm: options.utm ?? findLatestOrder(options.id)?.utm ?? {},
    };
  }

  return { ok: false, error: "Checkout has not been confirmed.", status: 402 };
}

function profileInput(id: string): AuditInput | undefined {
  return profileById(id)?.input;
}
