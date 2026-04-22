"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

interface Site { id: string; name: string; code: string; company: string; }
interface Asset { id: string; name: string; category: string; location: string | null; status: string; }

export default function NewIncidentPage() {
  const router = useRouter();
  const { isAmpol } = useAuth();
  const [sites, setSites] = useState<Site[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [staffList, setStaffList] = useState<Array<{ id: string; name: string; role: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "NORMAL",
    category: "FAILURE",
    siteId: "",
    assetId: "",
    assigneeId: "",
    scheduledDate: "",
  });

  useEffect(() => {
    fetch("/api/sites").then((r) => r.json()).then(setSites).catch(() => {});
    if (isAmpol) {
      fetch("/api/users?ampol=true").then((r) => r.json()).then(setStaffList).catch(() => {});
    }
  }, [isAmpol]);

  useEffect(() => {
    if (form.siteId) {
      fetch(`/api/assets?siteId=${form.siteId}`)
        .then((r) => r.json())
        .then(setAssets)
        .catch(() => setAssets([]));
    } else {
      setAssets([]);
    }
    setForm((f) => ({ ...f, assetId: "" }));
  }, [form.siteId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.siteId) { alert("사이트를 선택해주세요."); return; }
    setLoading(true);
    try {
      const payload = {
        ...form,
        assetId: form.assetId || null,
        assigneeId: form.assigneeId || null,
        scheduledDate: form.scheduledDate ? new Date(form.scheduledDate).toISOString() : null,
      };
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) { alert("접수에 실패했습니다."); return; }
      const data = await res.json();
      router.push(`/incidents/${data.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/incidents" className="p-2 hover:bg-slate-100 rounded-xl text-slate-500">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">장애 접수</h1>
          <p className="text-slate-500 text-sm">새로운 장애 또는 유지보수 요청을 접수합니다</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-5">
          <h2 className="font-semibold text-slate-900 text-lg border-b border-slate-100 pb-3">기본 정보</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">유형 *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="FAILURE">장애</option>
                <option value="MAINTENANCE">유지보수</option>
                <option value="INSPECTION">점검</option>
                <option value="INSTALLATION">설치</option>
                <option value="OTHER">기타</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">우선순위 *</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="URGENT">긴급</option>
                <option value="HIGH">높음</option>
                <option value="NORMAL">보통</option>
                <option value="LOW">낮음</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">제목 *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="장애/요청 내용을 간략히 입력해주세요"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">상세 내용 *</label>
            <textarea
              required
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="증상, 발생 시간, 영향 범위 등을 상세히 작성해주세요"
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-5">
          <h2 className="font-semibold text-slate-900 text-lg border-b border-slate-100 pb-3">사이트 / 자산 정보</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">사이트 *</label>
            <select
              value={form.siteId}
              onChange={(e) => setForm({ ...form, siteId: e.target.value })}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">사이트를 선택하세요</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>

          {form.siteId && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">관련 자산</label>
              <select
                value={form.assetId}
                onChange={(e) => setForm({ ...form, assetId: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">자산 선택 (선택사항)</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} [{a.category}]{a.location ? ` - ${a.location}` : ""}
                  </option>
                ))}
              </select>
              {assets.length === 0 && (
                <p className="text-xs text-slate-400 mt-1">이 사이트에 등록된 자산이 없습니다.</p>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-5">
          <h2 className="font-semibold text-slate-900 text-lg border-b border-slate-100 pb-3">처리 정보</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {isAmpol && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">담당자 배정</label>
                <select
                  value={form.assigneeId}
                  onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">담당자 선택</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">처리 예정일</label>
              <input
                type="datetime-local"
                value={form.scheduledDate}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 px-8 rounded-xl transition-colors"
          >
            {loading ? "접수 중..." : "장애 접수"}
          </button>
          <Link
            href="/incidents"
            className="px-6 py-3 border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
          >
            취소
          </Link>
        </div>
      </form>
    </div>
  );
}
