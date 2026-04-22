"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { STATUS_LABELS, STATUS_COLORS, PRIORITY_COLORS, PRIORITY_LABELS, CATEGORY_LABELS, formatDateTime } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";

interface Incident {
  id: string;
  ticketNo: string;
  title: string;
  priority: string;
  status: string;
  category: string;
  createdAt: string;
  scheduledDate: string | null;
  site: { name: string; code: string };
  asset: { name: string; category: string } | null;
  assignee: { name: string } | null;
  createdBy: { name: string };
}

function IncidentListContent() {
  const { isAmpol } = useAuth();
  const searchParams = useSearchParams();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/incidents?${params}`);
      const data = await res.json();
      setIncidents(data.incidents || []);
      setTotal(data.total || 0);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const filtered = incidents.filter((i) =>
    !search ||
    i.title.includes(search) ||
    i.ticketNo.includes(search) ||
    i.site.name.includes(search)
  );

  const statuses = ["", "RECEIVED", "ASSIGNED", "IN_PROGRESS", "PENDING", "COMPLETED", "CLOSED"];

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">장애 접수 현황</h1>
          <p className="text-slate-500 text-sm mt-1">전체 {total.toLocaleString()}건</p>
        </div>
        <Link
          href="/incidents/new"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          장애 접수
        </Link>
        <button
          onClick={() => {
            const params = new URLSearchParams();
            if (statusFilter) params.set("status", statusFilter);
            window.open(`/api/incidents/export?${params}`, "_blank");
          }}
          className="flex items-center gap-2 border border-green-600 text-green-600 hover:bg-green-50 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="티켓번호, 제목, 사이트명 검색..."
            className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>{s ? STATUS_LABELS[s] : "전체 상태"}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <svg className="w-12 h-12 mx-auto mb-3 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="font-medium">접수된 장애가 없습니다</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">티켓번호</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">상태</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">우선순위</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">제목</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">사이트</th>
                    {isAmpol && <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">담당자</th>}
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">접수일시</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">처리예정일</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((inc) => (
                    <tr key={inc.id} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => window.location.href = `/incidents/${inc.id}`}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{inc.ticketNo}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[inc.status]}`}>
                          {STATUS_LABELS[inc.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${PRIORITY_COLORS[inc.priority]}`}>
                          {PRIORITY_LABELS[inc.priority]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 truncate max-w-xs">{inc.title}</p>
                        {inc.asset && <p className="text-xs text-slate-400 mt-0.5">{inc.asset.name}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{inc.site.name}</td>
                      {isAmpol && <td className="px-4 py-3 text-slate-600">{inc.assignee?.name || "-"}</td>}
                      <td className="px-4 py-3 text-slate-500 text-xs">{formatDateTime(inc.createdAt)}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{inc.scheduledDate ? formatDateTime(inc.scheduledDate) : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((inc) => (
                <Link key={inc.id} href={`/incidents/${inc.id}`} className="block px-4 py-4 hover:bg-slate-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs font-mono text-slate-400">{inc.ticketNo}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[inc.status]}`}>{STATUS_LABELS[inc.status]}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[inc.priority]}`}>{PRIORITY_LABELS[inc.priority]}</span>
                      </div>
                      <p className="font-medium text-slate-900 text-sm">{inc.title}</p>
                      <p className="text-xs text-slate-400 mt-1">{inc.site.name} · {CATEGORY_LABELS[inc.category]} · {formatDateTime(inc.createdAt)}</p>
                    </div>
                    <svg className="w-4 h-4 text-slate-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">{((page - 1) * 20) + 1}-{Math.min(page * 20, total)} / {total}건</p>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="px-4 py-2 border border-slate-200 rounded-lg text-sm disabled:opacity-40 hover:bg-slate-50"
            >
              이전
            </button>
            <button
              disabled={page * 20 >= total}
              onClick={() => setPage(page + 1)}
              className="px-4 py-2 border border-slate-200 rounded-lg text-sm disabled:opacity-40 hover:bg-slate-50"
            >
              다음
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function IncidentsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>}>
      <IncidentListContent />
    </Suspense>
  );
}
