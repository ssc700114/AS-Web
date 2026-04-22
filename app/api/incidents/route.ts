import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";
import { generateTicketNo } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const siteId = searchParams.get("siteId");
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const baseWhere = isAmpolUser(session.role)
    ? {}
    : { siteId: session.siteId ?? "none" };

  const where = {
    ...baseWhere,
    ...(siteId && isAmpolUser(session.role) ? { siteId } : {}),
    ...(status ? { status } : {}),
  };

  const [incidents, total] = await Promise.all([
    prisma.incident.findMany({
      where,
      include: {
        site: { select: { id: true, name: true, code: true } },
        asset: { select: { id: true, name: true, category: true } },
        assignee: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.incident.count({ where }),
  ]);

  return NextResponse.json({ incidents, total, page, limit });
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const ticketNo = generateTicketNo();

    const incident = await prisma.incident.create({
      data: {
        ...body,
        ticketNo,
        createdById: session.id,
        status: "RECEIVED",
      },
      include: {
        site: true,
        asset: true,
        assignee: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    await prisma.incidentHistory.create({
      data: {
        incidentId: incident.id,
        userId: session.id,
        action: "접수",
        note: "장애가 접수되었습니다.",
      },
    });

    if (body.assetId) {
      await prisma.asset.update({
        where: { id: body.assetId },
        data: { status: "FAULT" },
      });
    }

    return NextResponse.json(incident, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 });
  }
}
