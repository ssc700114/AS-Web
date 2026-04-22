import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const incident = await prisma.incident.findUnique({
    where: { id },
    include: {
      site: true,
      asset: true,
      assignee: { select: { id: true, name: true, phone: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      histories: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!incident) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!isAmpolUser(session.role) && incident.siteId !== session.siteId) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  return NextResponse.json(incident);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.incident.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!isAmpolUser(session.role) && existing.siteId !== session.siteId) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const { historyNote, ...updateData } = body;

  if (updateData.status === "COMPLETED" && !updateData.completedAt) {
    updateData.completedAt = new Date().toISOString();
  }

  const updated = await prisma.incident.update({
    where: { id },
    data: updateData,
    include: {
      site: true,
      asset: true,
      assignee: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      histories: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (historyNote || (updateData.status && updateData.status !== existing.status)) {
    const statusLabels: Record<string, string> = {
      RECEIVED: "접수", ASSIGNED: "담당자배정", IN_PROGRESS: "처리중",
      PENDING: "보류", COMPLETED: "처리완료", CLOSED: "종결",
    };
    await prisma.incidentHistory.create({
      data: {
        incidentId: id,
        userId: session.id,
        action: updateData.status ? statusLabels[updateData.status] || updateData.status : "업데이트",
        note: historyNote || null,
      },
    });
  }

  if (updateData.status === "COMPLETED" && existing.assetId) {
    await prisma.asset.update({
      where: { id: existing.assetId },
      data: { status: "NORMAL" },
    });
  }

  return NextResponse.json(updated);
}
