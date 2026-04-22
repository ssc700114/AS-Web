import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const ampol = searchParams.get("ampol");

  let where = {};
  if (ampol === "true") {
    where = { role: { in: ["AMPOL_ADMIN", "AMPOL_STAFF"] } };
  } else if (!isAmpolUser(session.role)) {
    where = { siteId: session.siteId ?? "none" };
  }

  const users = await prisma.user.findMany({
    where,
    select: {
      id: true, name: true, email: true, role: true,
      company: true, phone: true, siteId: true,
      site: { select: { name: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(users);
}
