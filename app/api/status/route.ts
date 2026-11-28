import { connection } from "next/server";

import { configuredEngines, getConfig } from "@/lib/config";
import { ENGINE_IDS } from "@/lib/types";

export async function GET() {
  await connection();
  const config = getConfig();
  const ready = new Set(configuredEngines(config));
  return Response.json({
    mode: config.mode,
    stripe: config.stripe,
    stripeWarning: config.stripeWarning ?? null,
    email: config.emailProvider,
    directory: config.directoryProvider,
    pageSpeed: Boolean(config.pageSpeedKey) || config.mode === "live",
    planner: Boolean(config.plannerKey),
    engines: Object.fromEntries(ENGINE_IDS.map((engine) => [engine, ready.has(engine)])),
    prices: config.prices,
  });
}
