import type { NextRequest } from "next/server";
import { parseCursor, parseWallet } from "@/lib/history";
import { db } from "@/server/db";
import { readHistory } from "@/server/history";
import { badRequest, respond } from "@/server/respond";

export async function GET(request: NextRequest) {
  const walletText = request.nextUrl.searchParams.get("wallet");
  const beforeText = request.nextUrl.searchParams.get("before");
  const wallet = walletText === null ? null : parseWallet(walletText);
  const before = beforeText === null ? null : parseCursor(beforeText);

  if (walletText !== null && !wallet) return badRequest("wallet must be a 0x address");
  if (beforeText !== null && !before) return badRequest("before must look like 141186705-12");
  return respond(() => readHistory(db, wallet, before));
}
