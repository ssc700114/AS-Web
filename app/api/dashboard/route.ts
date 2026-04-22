import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const siteFilter = isAmpolUser(session.role) ? {} : { siteId: session.siteId ?? "none" };

  const [
    totalIncidents,
    receivedCount,
    inProgressCount,
    completedCount,
    totalAssets,
    faultAssets,
    recentIncidents,
    monthlyStats,
    categoryStats,
  ] = await Promise.all([
    prisma.incident.count({ where: siteFilter }),
    prisma.incident.count({ where: { ...siteFilter, status: "RECEIVED" } }),
    prisma.incident.count({ where: { ...siteFilter, status: { in: ["ASSIGNED", "IN_PROGRESS"] } } }),
    prisma.incident.count({ where: { ...siteFilter, status: "COMPLETED" } }),
    prisma.asset.count({ where: siteFilter }),
    prisma.asset.count({ where: { ...siteFilter, status: "FAULT" } }),
    prisma.incident.findMany({
      where: siteFilter,
      include: {
        site: { select: { name: true } },
        assignee: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.incident.groupBy({
      by: ["status"],
      where: siteFilter,
      _count: { status: true },
    }),
    prisma.incident.groupBy({
      by: ["category"],
      where: siteFilter,
      _count: { category: true },
    }),
  ]);

  return NextResponse.json({
    totalIncidents,
    receivedCount,
    inProgressCount,
    completedCount,
    totalAssets,
    faultAssets,
    recentIncidents,
    monthlyStats,
    categoryStats,
  });
}
