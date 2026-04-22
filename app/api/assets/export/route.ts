import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, isAmpolUser } from "@/lib/auth";
import { ASSET_CATEGORY_LABELS, ASSET_STATUS_LABELS } from "@/lib/utils";

function formatDate(d: Date | string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("ko-KR", {
    year: "numeric", month: "2-digit", day: "2-digit",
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

  const where = isAmpolUser(session.role)
    ? siteId ? { siteId } : {}
    : { siteId: session.siteId ?? "none" };

  const assets = await prisma.asset.findMany({
    where,
    include: { site: { select: { name: true, code: true } } },
    orderBy: [{ site: { name: "asc" } }, { name: "asc" }],
  });

  const headers = [
    "자산명", "분류", "상태", "제조사", "모델명", "시리얼번호",
    "설치위치", "사이트", "사이트코드", "설치일", "보증만료일", "비고"
  ];

  const rows = assets.map((a) => [
    escapeCSV(a.name),
    escapeCSV(ASSET_CATEGORY_LABELS[a.category] || a.category),
    escapeCSV(ASSET_STATUS_LABELS[a.status] || a.status),
    escapeCSV(a.manufacturer || ""),
    escapeCSV(a.model || ""),
    escapeCSV(a.serialNo || ""),
    escapeCSV(a.location || ""),
    escapeCSV(a.site.name),
    escapeCSV(a.site.code),
    escapeCSV(formatDate(a.installDate)),
    escapeCSV(formatDate(a.warrantyDate)),
    escapeCSV(a.note || ""),
  ]);

  const csv = "﻿" + [headers, ...rows].map((r) => r.join(",")).join("\n");

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="assets_${date}.csv"`,
    },
  });
}
