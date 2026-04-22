"use client";

import { useEffect, useState, useRef, use } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import {
  STATUS_LABELS, STATUS_COLORS, PRIORITY_COLORS, PRIORITY_LABELS,
  CATEGORY_LABELS, ASSET_CATEGORY_LABELS, formatDateTime, formatDate
} from "@/lib/utils";

interface Incident {
  id: string;
  ticketNo: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  category: string;
  resolution: string | null;
  signature: string | null;
  signedBy: string | null;
  scheduledDate: string | null;
  completedAt: string | null;
  createdAt: string;
  site: { id: string; name: string; code: string; address: string; phone: string | null };
  asset: { id: string; name: string; category: string; location: string | null; manufacturer: string | null; model: string | null } | null;
  assignee: { id: string; name: string; phone: string | null; email: string } | null;
  createdBy: { id: string; name: string };
  histories: Array<{
    id: string;
    action: string;
    note: string | null;
    createdAt: string;
    user: { name: string };
  }>;
}

interface Staff { id: string; name: string; }

export default function IncidentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, isAmpol, isAdmin } = useAuth();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [signMode, setSignMode] = useState(false);
  const [signedBy, setSignedBy] = useState("");
  const [updateForm, setUpdateForm] = useState({
    status: "", assigneeId: "", resolution: "", historyNote: "", scheduledDate: "",
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/incidents/${id}`);
      const data = await res.json();
      setIncident(data);
      setUpdateForm({
        status: data.status,
        assigneeId: data.assigneeId || "",
        resolution: data.resolution || "",
        historyNote: "",
        scheduledDate: data.scheduledDate ? new Date(data.scheduledDate).toISOString().slice(0, 16) : "",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (isAmpol) {
      fetch("/api/users?ampol=true").then((r) => r.json()).then(setStaffList).catch(() => {});
    }
  }, [isAmpol]);

  async function handleUpdate() {
    const payload = {
      ...updateForm,
      assigneeId: updateForm.assigneeId || null,
      scheduledDate: updateForm.scheduledDate ? new Date(updateForm.scheduledDate).toISOString() : null,
    };
    const res = await fetch(`/api/incidents/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setEditMode(false);
      load();
    }
  }

  async function handleSign() {
    if (!signedBy.trim()) { alert("서명자 이름을 입력해주세요."); return; }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sigData = canvas.toDataURL("image/png");
    const res = await fetch(`/api/incidents/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        signature: sigData,
        signedBy: signedBy,
        status: "COMPLETED",
        completedAt: new Date().toISOString(),
        historyNote: `${signedBy}님이 처리 완료 서명하였습니다.`,
      }),
    });
    if (res.ok) {
      setSignMode(false);
      load();
    }
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function getPos(canvas: HTMLCanvasElement, e: React.MouseEvent | React.TouchEvent) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: ((e as React.MouseEvent).clientX - rect.left) * scaleX,
      y: ((e as React.MouseEvent).clientY - rect.top) * scaleY,
    };
  }

  function startDraw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDrawing(true);
    setLastPos(getPos(canvas, e));
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault();
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pos = getPos(canvas, e);
    ctx.beginPath();
    ctx.moveTo(lastPos.x, lastPos.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.stroke();
    setLastPos(pos);
  }

  function stopDraw() { setDrawing(false); }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!incident) {
    return <div className="p-8 text-slate-500">접수 정보를 찾을 수 없습니다.</div>;
  }

  const canEdit = isAdmin || isAmpol || incident.createdBy.id === user?.id;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <Link href="/incidents" className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 mt-1">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="font-mono text-sm text-slate-400">{incident.ticketNo}</span>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${STATUS_COLORS[incident.status]}`}>
              {STATUS_LABELS[incident.status]}
            </span>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${PRIORITY_COLORS[incident.priority]}`}>
              {PRIORITY_LABELS[incident.priority]}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">{incident.title}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {CATEGORY_LABELS[incident.category]} · 접수: {formatDateTime(incident.createdAt)} by {incident.createdBy.name}
          </p>
        </div>

        <div className="flex gap-2 flex-shrink-0 flex-wrap justify-end">
          <button
            onClick={() => window.open(`/incidents/${id}/print`, "_blank")}
            className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            인쇄
          </button>
          {canEdit && !editMode && incident.status !== "CLOSED" && (
            <>
            <button
              onClick={() => setEditMode(true)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition-colors"
            >
              편집
            </button>
            {incident.status !== "COMPLETED" && (
              <button
                onClick={() => setSignMode(true)}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition-colors"
              >
                처리완료 서명
              </button>
            )}
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Description */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="font-semibold text-slate-900 mb-3">장애 내용</h2>
            <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">{incident.description}</p>
          </div>

          {/* Resolution */}
          {incident.resolution && (
            <div className="bg-green-50 rounded-2xl border border-green-100 p-6">
              <h2 className="font-semibold text-green-900 mb-3">처리 결과</h2>
              <p className="text-green-800 text-sm leading-relaxed whitespace-pre-wrap">{incident.resolution}</p>
              {incident.completedAt && (
                <p className="text-green-600 text-xs mt-3">처리완료: {formatDateTime(incident.completedAt)}</p>
              )}
            </div>
          )}

          {/* Signature */}
          {incident.signature && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <h2 className="font-semibold text-slate-900 mb-3">처리 확인 서명</h2>
              <div className="border-2 border-slate-200 rounded-xl p-3 inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={incident.signature} alt="서명" className="max-w-full h-32 object-contain" />
              </div>
              <p className="text-sm text-slate-500 mt-2">서명자: {incident.signedBy}</p>
            </div>
          )}

          {/* Edit form */}
          {editMode && (
            <div className="bg-blue-50 rounded-2xl border border-blue-100 p-6 space-y-4">
              <h2 className="font-semibold text-blue-900">정보 수정</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">처리 상태</label>
                  <select
                    value={updateForm.status}
                    onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {Object.entries(STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                {isAmpol && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">담당자</label>
                    <select
                      value={updateForm.assigneeId}
                      onChange={(e) => setUpdateForm({ ...updateForm, assigneeId: e.target.value })}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">담당자 미지정</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">처리 예정일</label>
                <input
                  type="datetime-local"
                  value={updateForm.scheduledDate}
                  onChange={(e) => setUpdateForm({ ...updateForm, scheduledDate: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">처리 내용</label>
                <textarea
                  rows={4}
                  value={updateForm.resolution}
                  onChange={(e) => setUpdateForm({ ...updateForm, resolution: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="처리 결과 및 조치 내용"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">이력 메모</label>
                <input
                  type="text"
                  value={updateForm.historyNote}
                  onChange={(e) => setUpdateForm({ ...updateForm, historyNote: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="변경 사유 또는 메모"
                />
              </div>

              <div className="flex gap-3">
                <button onClick={handleUpdate} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors">
                  저장
                </button>
                <button onClick={() => setEditMode(false)} className="border border-slate-200 text-slate-700 px-6 py-2.5 rounded-xl text-sm hover:bg-slate-50 transition-colors">
                  취소
                </button>
              </div>
            </div>
          )}

          {/* Sign mode */}
          {signMode && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
              <h2 className="font-semibold text-slate-900">처리 완료 서명</h2>
              <p className="text-sm text-slate-500">처리 완료 확인 후 아래에 서명해주세요.</p>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">서명자 이름 *</label>
                <input
                  type="text"
                  value={signedBy}
                  onChange={(e) => setSignedBy(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="서명자 이름 입력"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">서명</label>
                <div className="border-2 border-slate-300 rounded-xl overflow-hidden bg-white touch-none">
                  <canvas
                    ref={canvasRef}
                    width={600}
                    height={180}
                    className="w-full cursor-crosshair"
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                  />
                </div>
                <button onClick={clearCanvas} className="mt-2 text-xs text-slate-400 hover:text-slate-600">초기화</button>
              </div>

              <div className="flex gap-3">
                <button onClick={handleSign} className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors">
                  서명 완료
                </button>
                <button onClick={() => setSignMode(false)} className="border border-slate-200 text-slate-700 px-6 py-2.5 rounded-xl text-sm hover:bg-slate-50 transition-colors">
                  취소
                </button>
              </div>
            </div>
          )}

          {/* History */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="font-semibold text-slate-900 mb-4">처리 이력</h2>
            <div className="space-y-3">
              {incident.histories.map((h, idx) => (
                <div key={h.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${idx === incident.histories.length - 1 ? "bg-blue-500" : "bg-slate-300"}`} />
                    {idx < incident.histories.length - 1 && <div className="w-px flex-1 bg-slate-100 mt-1" />}
                  </div>
                  <div className="pb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-700">{h.action}</span>
                      <span className="text-xs text-slate-400">by {h.user.name}</span>
                      <span className="text-xs text-slate-400">· {formatDateTime(h.createdAt)}</span>
                    </div>
                    {h.note && <p className="text-sm text-slate-500 mt-1">{h.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          {/* Site info */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <h3 className="font-semibold text-slate-900 mb-3 text-sm">사이트 정보</h3>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-xs text-slate-400">사이트명</p>
                <p className="font-medium text-slate-800">{incident.site.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">코드</p>
                <p className="font-mono text-slate-600">{incident.site.code}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">주소</p>
                <p className="text-slate-600">{incident.site.address}</p>
              </div>
              {incident.site.phone && (
                <div>
                  <p className="text-xs text-slate-400">연락처</p>
                  <p className="text-slate-600">{incident.site.phone}</p>
                </div>
              )}
            </div>
          </div>

          {/* Asset info */}
          {incident.asset && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              <h3 className="font-semibold text-slate-900 mb-3 text-sm">관련 자산</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <p className="text-xs text-slate-400">자산명</p>
                  <p className="font-medium text-slate-800">{incident.asset.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">분류</p>
                  <p className="text-slate-600">{ASSET_CATEGORY_LABELS[incident.asset.category] || incident.asset.category}</p>
                </div>
                {incident.asset.manufacturer && (
                  <div>
                    <p className="text-xs text-slate-400">제조사 / 모델</p>
                    <p className="text-slate-600">{incident.asset.manufacturer} {incident.asset.model}</p>
                  </div>
                )}
                {incident.asset.location && (
                  <div>
                    <p className="text-xs text-slate-400">설치 위치</p>
                    <p className="text-slate-600">{incident.asset.location}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Assignee */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <h3 className="font-semibold text-slate-900 mb-3 text-sm">처리 정보</h3>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-xs text-slate-400">담당자</p>
                <p className="font-medium text-slate-800">{incident.assignee?.name || "미배정"}</p>
                {incident.assignee?.phone && <p className="text-slate-500">{incident.assignee.phone}</p>}
              </div>
              {incident.scheduledDate && (
                <div>
                  <p className="text-xs text-slate-400">처리 예정일</p>
                  <p className="text-slate-600">{formatDate(incident.scheduledDate)}</p>
                </div>
              )}
              {incident.completedAt && (
                <div>
                  <p className="text-xs text-slate-400">처리 완료일</p>
                  <p className="text-slate-600">{formatDateTime(incident.completedAt)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
