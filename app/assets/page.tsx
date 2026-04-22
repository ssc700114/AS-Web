"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import {
  ASSET_CATEGORY_LABELS, ASSET_STATUS_LABELS, ASSET_STATUS_COLORS, formatDate
} from "@/lib/utils";

interface Asset {
  id: string;
  name: string;
  category: string;
  manufacturer: string | null;
  model: string | null;
  serialNo: string | null;
  location: string | null;
  status: string;
  installDate: string | null;
  warrantyDate: string | null;
  note: string | null;
  siteId: string;
  site: { id: string; name: string; code: string };
}

interface Site { id: string; name: string; code: string; }

function AssetModal({
  asset, sites, onClose, onSave,
}: {
  asset: Partial<Asset> | null;
  sites: Site[];
  onClose: () => void;
  onSave: () => void;
}) {
  const [form, setForm] = useState({
    name: asset?.name || "",
    category: asset?.category || "CCTV",
    manufacturer: asset?.manufacturer || "",
    model: asset?.model || "",
    serialNo: asset?.serialNo || "",
    location: asset?.location || "",
    status: asset?.status || "NORMAL",
    installDate: asset?.installDate ? new Date(asset.installDate).toISOString().split("T")[0] : "",
    warrantyDate: asset?.warrantyDate ? new Date(asset.warrantyDate).toISOString().split("T")[0] : "",
    note: asset?.note || "",
    siteId: asset?.siteId || "",
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.siteId) { alert("사이트를 선택해주세요."); return; }
    setLoading(true);
    const payload = {
      ...form,
      installDate: form.installDate ? new Date(form.installDate).toISOString() : null,
      warrantyDate: form.warrantyDate ? new Date(form.warrantyDate).toISOString() : null,
    };
    try {
      const method = asset?.id ? "PUT" : "POST";
      const url = asset?.id ? `/api/assets/${asset.id}` : "/api/assets";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) { onSave(); onClose(); }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 text-lg">{asset?.id ? "자산 정보 수정" : "자산 등록"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">자산명 *</label>
              <input required type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="자산명" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">분류 *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                {Object.entries(ASSET_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">상태</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                {Object.entries(ASSET_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">제조사</label>
              <input type="text" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="제조사" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">모델명</label>
              <input type="text" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="모델명" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">시리얼번호</label>
              <input type="text" value={form.serialNo} onChange={(e) => setForm({ ...form, serialNo: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="S/N" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">설치 위치</label>
              <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="예: 1층 로비" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">사이트 *</label>
              <select value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">사이트 선택</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">설치일</label>
              <input type="date" value={form.installDate} onChange={(e) => setForm({ ...form, installDate: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">보증만료일</label>
              <input type="date" value={form.warrantyDate} onChange={(e) => setForm({ ...form, warrantyDate: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">비고</label>
              <textarea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="특이사항" />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-xl transition-colors">
              {loading ? "저장 중..." : asset?.id ? "수정" : "등록"}
            </button>
            <button type="button" onClick={onClose}
              className="px-6 py-2.5 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors">
              취소
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AssetListContent() {
  const { isAmpol, isAdmin } = useAuth();
  const searchParams = useSearchParams();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [siteFilter, setSiteFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ open: boolean; asset: Partial<Asset> | null }>({ open: false, asset: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (siteFilter) params.set("siteId", siteFilter);
      const [assetsRes, sitesRes] = await Promise.all([
        fetch(`/api/assets?${params}`).then((r) => r.json()),
        fetch("/api/sites").then((r) => r.json()),
      ]);
      setAssets(assetsRes);
      setSites(sitesRes);
    } finally {
      setLoading(false);
    }
  }, [siteFilter]);

  useEffect(() => { load(); }, [load]);

  const filtered = assets.filter((a) =>
    (!categoryFilter || a.category === categoryFilter) &&
    (!statusFilter || a.status === statusFilter) &&
    (!search || a.name.includes(search) || (a.serialNo || "").includes(search) || a.site.name.includes(search))
  );

  const stats = {
    total: filtered.length,
    normal: filtered.filter((a) => a.status === "NORMAL").length,
    fault: filtered.filter((a) => a.status === "FAULT").length,
    warning: filtered.filter((a) => a.status === "WARNING").length,
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-5 animate-fade-in">
      {modal.open && (
        <AssetModal
          asset={modal.asset}
          sites={sites}
          onClose={() => setModal({ open: false, asset: null })}
          onSave={load}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">자산 현황</h1>
          <p className="text-slate-500 text-sm mt-1">전체 {stats.total}개 · 정상 {stats.normal} · 장애 {stats.fault} · 주의 {stats.warning}</p>
        </div>
        {(isAmpol || isAdmin) && (
          <button
            onClick={() => setModal({ open: true, asset: null })}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            자산 등록
          </button>
        )}
        <button
          onClick={() => {
            const params = new URLSearchParams();
            if (siteFilter) params.set("siteId", siteFilter);
            window.open(`/api/assets/export?${params}`, "_blank");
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
            placeholder="자산명, 시리얼번호 검색..."
            className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {isAmpol && (
            <select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)}
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">전체 사이트</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">전체 분류</option>
            {Object.entries(ASSET_CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">전체 상태</option>
            {Object.entries(ASSET_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
            </svg>
            <p className="font-medium">등록된 자산이 없습니다</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {["자산명", "분류", "상태", "제조사/모델", "위치", "사이트", "설치일", "보증만료", ""].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((asset) => (
                    <tr key={asset.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{asset.name}</p>
                        {asset.serialNo && <p className="text-xs text-slate-400 font-mono mt-0.5">{asset.serialNo}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{ASSET_CATEGORY_LABELS[asset.category] || asset.category}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${ASSET_STATUS_COLORS[asset.status]}`}>
                          {ASSET_STATUS_LABELS[asset.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <p>{asset.manufacturer || "-"}</p>
                        {asset.model && <p className="text-xs text-slate-400">{asset.model}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{asset.location || "-"}</td>
                      <td className="px-4 py-3 text-slate-600">{asset.site.name}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(asset.installDate)}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{formatDate(asset.warrantyDate)}</td>
                      <td className="px-4 py-3">
                        {(isAmpol || isAdmin) && (
                          <button
                            onClick={() => setModal({ open: true, asset })}
                            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            수정
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((asset) => (
                <div key={asset.id} className="px-4 py-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ASSET_STATUS_COLORS[asset.status]}`}>
                          {ASSET_STATUS_LABELS[asset.status]}
                        </span>
                        <span className="text-xs text-slate-400">{ASSET_CATEGORY_LABELS[asset.category]}</span>
                      </div>
                      <p className="font-medium text-slate-900">{asset.name}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {asset.site.name} · {asset.location || "위치 미지정"}
                        {asset.manufacturer && ` · ${asset.manufacturer}`}
                      </p>
                    </div>
                    {(isAmpol || isAdmin) && (
                      <button onClick={() => setModal({ open: true, asset })} className="text-xs text-blue-600 font-medium ml-3">수정</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function AssetsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>}>
      <AssetListContent />
    </Suspense>
  );
}
