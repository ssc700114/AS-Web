import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  if (!isAmpolUser(session.role) && session.siteId !== id) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const site = await prisma.site.findUnique({
    where: { id },
    include: {
      assets: { orderBy: { name: "asc" } },
      _count: { select: { incidents: true, assets: true, users: true } },
    },
  });

  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(site);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session || !isAmpolUser(session.role)) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const site = await prisma.site.update({ where: { id }, data: body });
  return NextResponse.json(site);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session || session.role !== "AMPOL_ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const { id } = await params;
  await prisma.site.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
