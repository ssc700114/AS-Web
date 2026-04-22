"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

interface Site {
  id: string;
  name: string;
  code: string;
  company: string;
  address: string;
  phone: string | null;
  manager: string | null;
  createdAt: string;
}

function SiteModal({
  site, onClose, onSave,
}: {
  site: Partial<Site> | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const [form, setForm] = useState({
    name: site?.name || "",
    code: site?.code || "",
    company: site?.company || "",
    address: site?.address || "",
    phone: site?.phone || "",
    manager: site?.manager || "",
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const method = site?.id ? "PUT" : "POST";
      const url = site?.id ? `/api/sites/${site.id}` : "/api/sites";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) { onSave(); onClose(); }
      else { const d = await res.json(); alert(d.error || "저장 실패"); }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 text-lg">{site?.id ? "사이트 수정" : "사이트 등록"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">사이트명 *</label>
              <input required type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="사이트명" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">사이트 코드 *</label>
              <input required type="text" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                placeholder="SITE-001" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">고객사명 *</label>
              <input required type="text" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="고객사명" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">주소 *</label>
              <input required type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="사이트 주소" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">연락처</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="02-0000-0000" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">담당자</label>
              <input type="text" value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="담당자명" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-xl transition-colors">
              {loading ? "저장 중..." : site?.id ? "수정" : "등록"}
            </button>
            <button type="button" onClick={onClose}
              className="px-6 py-2.5 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50">
              취소
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SitesPage() {
  const { isAmpol } = useAuth();
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<{ open: boolean; site: Partial<Site> | null }>({ open: false, site: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sites");
      setSites(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = sites.filter((s) =>
    !search || s.name.includes(search) || s.company.includes(search) || s.code.includes(search)
  );

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-5 animate-fade-in">
      {modal.open && (
        <SiteModal
          site={modal.site}
          onClose={() => setModal({ open: false, site: null })}
          onSave={load}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">사이트 관리</h1>
          <p className="text-slate-500 text-sm mt-1">전체 {filtered.length}개 사이트</p>
        </div>
        {isAmpol && (
          <button
            onClick={() => setModal({ open: true, site: null })}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            사이트 등록
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="사이트명, 고객사명, 코드 검색..."
          className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((site) => (
            <div key={site.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{site.name}</h3>
                  <p className="text-sm text-slate-500">{site.company}</p>
                </div>
                <span className="font-mono text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-lg">{site.code}</span>
              </div>
              <div className="space-y-1.5 text-sm text-slate-500">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="truncate">{site.address}</span>
                </div>
                {site.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    {site.phone}
                  </div>
                )}
                {site.manager && (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    담당: {site.manager}
                  </div>
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex gap-3">
                <Link
                  href={`/incidents?siteId=${site.id}`}
                  className="flex-1 text-center text-xs text-blue-600 hover:text-blue-800 font-medium py-1"
                >
                  접수현황
                </Link>
                <Link
                  href={`/assets?siteId=${site.id}`}
                  className="flex-1 text-center text-xs text-blue-600 hover:text-blue-800 font-medium py-1"
                >
                  자산현황
                </Link>
                {isAmpol && (
                  <button
                    onClick={() => setModal({ open: true, site })}
                    className="flex-1 text-center text-xs text-slate-500 hover:text-slate-700 font-medium py-1"
                  >
                    수정
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
