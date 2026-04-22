"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/components/AuthProvider";
import { STATUS_LABELS, STATUS_COLORS, CATEGORY_LABELS, ASSET_CATEGORY_LABELS, ASSET_STATUS_LABELS, ASSET_STATUS_COLORS, formatDate, formatDateTime } from "@/lib/utils";

interface Site { id: string; name: string; code: string; company: string; }
interface ReportData {
  incidents: Array<{
    id: string; ticketNo: string; title: string; status: string;
    category: string; priority: string; createdAt: string;
    scheduledDate: string | null; completedAt: string | null;
    site: { name: string; code: string };
    assignee: { name: string } | null;
    asset: { name: string } | null;
  }>;
  assets: Array<{
    id: string; name: string; category: string; status: string;
    manufacturer: string | null; model: string | null; serialNo: string | null;
    location: string | null; installDate: string | null; warrantyDate: string | null;
    site: { name: string; code: string };
  }>;
}

export default function ReportsPage() {
  const { isAmpol } = useAuth();
  const [sites, setSites] = useState<Site[]>([]);
  const [siteFilter, setSiteFilter] = useState("");
  const [tab, setTab] = useState<"incidents" | "assets">("incidents");
  const [statusFilter, setStatusFilter] = useState("");
  const [data, setData] = useState<ReportData>({ incidents: [], assets: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/sites").then((r) => r.json()).then(setSites).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const incParams = new URLSearchParams({ limit: "1000" });
      if (siteFilter) incParams.set("siteId", siteFilter);
      if (statusFilter) incParams.set("status", statusFilter);

      const assetParams = new URLSearchParams();
      if (siteFilter) assetParams.set("siteId", siteFilter);

      const [incRes, assetRes] = await Promise.all([
        fetch(`/api/incidents?${incParams}`).then((r) => r.json()),
        fetch(`/api/assets?${assetParams}`).then((r) => r.json()),
      ]);
      setData({ incidents: incRes.incidents || [], assets: assetRes || [] });
    } finally {
      setLoading(false);
    }
  }, [siteFilter, statusFilter]);

  useEffect(() => { load(); }, [load]);

  function exportCSV(type: "incidents" | "assets") {
    const params = new URLSearchParams();
    if (siteFilter) params.set("siteId", siteFilter);
    if (type === "incidents" && statusFilter) params.set("status", statusFilter);
    window.open(`/api/${type}/export?${params}`, "_blank");
  }

  const stats = {
    total: data.incidents.length,
    completed: data.incidents.filter((i) => i.status === "COMPLETED" || i.status === "CLOSED").length,
    inProgress: data.incidents.filter((i) => i.status === "IN_PROGRESS" || i.status === "ASSIGNED").length,
    received: data.incidents.filter((i) => i.status === "RECEIVED").length,
    faultAssets: data.assets.filter((a) => a.status === "FAULT").length,
    totalAssets: data.assets.length,
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">보고서 / 현황 장표</h1>
          <p className="text-slate-500 text-sm mt-1">접수 현황 및 자산 현황 조회 및 내보내기</p>
        </div>
        <button
          onClick={() => exportCSV(tab)}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          CSV 내보내기
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {isAmpol && (
            <select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)}
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">전체 사이트</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          )}
          {tab === "incidents" && (
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">전체 상태</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "전체 접수", val: stats.total, color: "text-slate-700" },
          { label: "신규 접수", val: stats.received, color: "text-blue-600" },
          { label: "처리 중", val: stats.inProgress, color: "text-orange-600" },
          { label: "처리 완료", val: stats.completed, color: "text-green-600" },
          { label: "전체 자산", val: stats.totalAssets, color: "text-slate-600" },
          { label: "장애 자산", val: stats.faultAssets, color: "text-red-600" },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 text-center">
            <p className="text-xs text-slate-500 mb-1">{item.label}</p>
            <p className={`text-2xl font-bold ${item.color}`}>{item.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab("incidents")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === "incidents" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          장애 접수 현황 ({data.incidents.length})
        </button>
        <button
          onClick={() => setTab("assets")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === "assets" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          자산 현황 ({data.assets.length})
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tab === "incidents" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {["티켓번호", "상태", "유형", "제목", "사이트", "담당자", "접수일", "처리예정일", "완료일"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.incidents.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-10 text-slate-400">데이터가 없습니다</td></tr>
                ) : data.incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => window.open(`/incidents/${inc.id}`, "_blank")}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">{inc.ticketNo}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[inc.status]}`}>
                        {STATUS_LABELS[inc.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{CATEGORY_LABELS[inc.category]}</td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="truncate font-medium text-slate-900">{inc.title}</p>
                      {inc.asset && <p className="text-xs text-slate-400 truncate">{inc.asset.name}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{inc.site.name}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{inc.assignee?.name || "-"}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{formatDate(inc.createdAt)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{formatDate(inc.scheduledDate)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{formatDate(inc.completedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {["자산명", "분류", "상태", "제조사/모델", "시리얼번호", "위치", "사이트", "설치일", "보증만료"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.assets.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-10 text-slate-400">데이터가 없습니다</td></tr>
                ) : data.assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{asset.name}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{ASSET_CATEGORY_LABELS[asset.category]}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ASSET_STATUS_COLORS[asset.status]}`}>
                        {ASSET_STATUS_LABELS[asset.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{asset.manufacturer || "-"}</p>
                      {asset.model && <p className="text-xs text-slate-400">{asset.model}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{asset.serialNo || "-"}</td>
                    <td className="px-4 py-3 text-slate-600">{asset.location || "-"}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{asset.site.name}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{formatDate(asset.installDate)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{formatDate(asset.warrantyDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
