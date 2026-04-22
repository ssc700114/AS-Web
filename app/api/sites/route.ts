import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sites = isAmpolUser(session.role)
    ? await prisma.site.findMany({ orderBy: { name: "asc" } })
    : await prisma.site.findMany({
        where: { id: session.siteId ?? "none" },
        orderBy: { name: "asc" },
      });

  return NextResponse.json(sites);
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session || !isAmpolUser(session.role)) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const site = await prisma.site.create({ data: body });
    return NextResponse.json(site, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 });
  }
}
