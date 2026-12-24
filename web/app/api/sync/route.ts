import { db } from "@/server/db";
import { syncEvents } from "@/server/indexer";
import { LOG_RANGE, node } from "@/server/node";
import { respond } from "@/server/respond";

export const maxDuration = 60;

export async function POST() {
  return respond(() => syncEvents(db, node, LOG_RANGE));
}
