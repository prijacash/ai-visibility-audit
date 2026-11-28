import { connection } from "next/server";

import { summarizeEvents } from "@/lib/analytics";
import { getConfig } from "@/lib/config";
import { readEvents } from "@/lib/store";

export async function GET() {
  await connection();
  const events = await readEvents();
  return Response.json({
    mode: getConfig().mode,
    prices: getConfig().prices,
    summary: summarizeEvents(events),
    storage:
      "Counts are stored in a JSON file on this instance, or in /tmp on a host that cannot write the repo. They are not a durable analytics warehouse.",
  });
}
