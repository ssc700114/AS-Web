import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";
import { STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS } from "@/lib/utils";

function formatDate(d: Date | string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleString("ko-KR", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}

function escapeCSV(val: string | null | undefined): string {
  if (!val) return "";
  if (val.includes(",") || val.includes('"') || val.includes("\n")) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const siteId = searchParams.get("siteId");
  const status = searchParams.get("status");

  const baseWhere = isAmpolUser(session.role) ? {} : { siteId: session.siteId ?? "none" };
  const where = {
    ...baseWhere,
    ...(siteId && isAmpolUser(session.role) ? { siteId } : {}),
    ...(status ? { status } : {}),
  };

  const incidents = await prisma.incident.findMany({
    where,
    include: {
      site: { select: { name: true, code: true } },
      asset: { select: { name: true, category: true } },
      assignee: { select: { name: true } },
      createdBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const headers = [
    "티켓번호", "상태", "우선순위", "유형", "제목",
    "사이트", "사이트코드", "관련자산", "담당자", "접수자",
    "접수일시", "처리예정일", "처리완료일", "처리내용", "서명자"
  ];

  const rows = incidents.map((inc) => [
    escapeCSV(inc.ticketNo),
    escapeCSV(STATUS_LABELS[inc.status] || inc.status),
    escapeCSV(PRIORITY_LABELS[inc.priority] || inc.priority),
    escapeCSV(CATEGORY_LABELS[inc.category] || inc.category),
    escapeCSV(inc.title),
    escapeCSV(inc.site.name),
    escapeCSV(inc.site.code),
    escapeCSV(inc.asset?.name || ""),
    escapeCSV(inc.assignee?.name || ""),
    escapeCSV(inc.createdBy.name),
    escapeCSV(formatDate(inc.createdAt)),
    escapeCSV(formatDate(inc.scheduledDate)),
    escapeCSV(formatDate(inc.completedAt)),
    escapeCSV(inc.resolution || ""),
    escapeCSV(inc.signedBy || ""),
  ]);

  const csv = "﻿" + [headers, ...rows].map((r) => r.join(",")).join("\n");

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="incidents_${date}.csv"`,
    },
  });
}
