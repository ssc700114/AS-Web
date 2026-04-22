"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { STATUS_LABELS, STATUS_COLORS, PRIORITY_COLORS, PRIORITY_LABELS, CATEGORY_LABELS, formatDateTime } from "@/lib/utils";

interface DashboardData {
  totalIncidents: number;
  receivedCount: number;
  inProgressCount: number;
  completedCount: number;
  totalAssets: number;
  faultAssets: number;
  recentIncidents: Array<{
    id: string;
    ticketNo: string;
    title: string;
    priority: string;
    status: string;
    category: string;
    createdAt: string;
    site: { name: string };
    assignee: { name: string } | null;
  }>;
  monthlyStats: Array<{ status: string; _count: { status: number } }>;
  categoryStats: Array<{ category: string; _count: { category: number } }>;
}

function StatCard({ label, value, color, icon, href }: {
  label: string; value: number; color: string; icon: React.ReactNode; href?: string;
}) {
  const content = (
    <div className={`bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>{value.toLocaleString()}</p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color.replace("text-", "bg-").replace("-600", "-50").replace("-700", "-50").replace("-800", "-50")}`}>
          {icon}
        </div>
      </div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

export default function DashboardPage() {
  const { user, isAmpol } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">대시보드</h1>
          <p className="text-slate-500 text-sm mt-1">
            안녕하세요, <span className="font-medium text-slate-700">{user?.name}</span>님
            {!isAmpol && user?.company && (
              <span> ({user.company})</span>
            )}
          </p>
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
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="col-span-2 lg:col-span-3 xl:col-span-2">
          <StatCard
            label="전체 접수"
            value={data?.totalIncidents || 0}
            color="text-slate-700"
            href="/incidents"
            icon={<svg className="w-6 h-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
          />
        </div>
        <StatCard
          label="신규 접수"
          value={data?.receivedCount || 0}
          color="text-blue-600"
          href="/incidents?status=RECEIVED"
          icon={<svg className="w-6 h-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" /></svg>}
        />
        <StatCard
          label="처리 중"
          value={data?.inProgressCount || 0}
          color="text-orange-600"
          href="/incidents?status=IN_PROGRESS"
          icon={<svg className="w-6 h-6 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatCard
          label="처리 완료"
          value={data?.completedCount || 0}
          color="text-green-600"
          href="/incidents?status=COMPLETED"
          icon={<svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <StatCard
          label="장애 자산"
          value={data?.faultAssets || 0}
          color="text-red-600"
          href="/assets?status=FAULT"
          icon={<svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent incidents */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">최근 접수 현황</h2>
            <Link href="/incidents" className="text-sm text-blue-600 hover:underline">전체 보기</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {data?.recentIncidents.length === 0 && (
              <div className="px-6 py-8 text-center text-slate-400 text-sm">접수된 장애가 없습니다.</div>
            )}
            {data?.recentIncidents.map((inc) => (
              <Link key={inc.id} href={`/incidents/${inc.id}`} className="flex items-start gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xs font-mono text-slate-400">{inc.ticketNo}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[inc.status]}`}>
                      {STATUS_LABELS[inc.status]}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[inc.priority]}`}>
                      {PRIORITY_LABELS[inc.priority]}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 truncate">{inc.title}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {inc.site.name} · {CATEGORY_LABELS[inc.category]} · {formatDateTime(inc.createdAt)}
                    {inc.assignee && ` · 담당: ${inc.assignee.name}`}
                  </p>
                </div>
                <svg className="w-4 h-4 text-slate-300 flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
        </div>

        {/* Stats sidebar */}
        <div className="space-y-4">
          {/* Status breakdown */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="font-semibold text-slate-900 mb-4">상태별 현황</h2>
            <div className="space-y-3">
              {data?.monthlyStats.map((s) => (
                <div key={s.status} className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[s.status]}`}>
                    {STATUS_LABELS[s.status]}
                  </span>
                  <span className="text-sm font-bold text-slate-700">{s._count.status}건</span>
                </div>
              ))}
            </div>
          </div>

          {/* Category breakdown */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="font-semibold text-slate-900 mb-4">유형별 현황</h2>
            <div className="space-y-3">
              {data?.categoryStats.map((c) => (
                <div key={c.category} className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">{CATEGORY_LABELS[c.category] || c.category}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-slate-100 rounded-full h-1.5">
                      <div
                        className="bg-blue-500 h-1.5 rounded-full"
                        style={{ width: `${Math.min(100, (c._count.category / (data?.totalIncidents || 1)) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-500 w-6 text-right">{c._count.category}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="bg-blue-50 rounded-2xl p-5">
            <h2 className="font-semibold text-blue-900 mb-3 text-sm">빠른 메뉴</h2>
            <div className="space-y-2">
              <Link href="/incidents/new" className="flex items-center gap-2 text-sm text-blue-700 hover:text-blue-900 font-medium">
                <span>+</span> 장애 접수
              </Link>
              <Link href="/incidents" className="flex items-center gap-2 text-sm text-blue-700 hover:text-blue-900 font-medium">
                <span>→</span> 접수 현황 전체 보기
              </Link>
              <Link href="/assets" className="flex items-center gap-2 text-sm text-blue-700 hover:text-blue-900 font-medium">
                <span>→</span> 자산 현황 보기
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
