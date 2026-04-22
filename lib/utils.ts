import { type ClassValue, clsx } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return inputs.filter(Boolean).join(" ");
}

export function generateTicketNo(): string {
  const date = new Date();
  const y = date.getFullYear().toString().slice(2);
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `AS-${y}${m}${d}-${rand}`;
}

export const STATUS_LABELS: Record<string, string> = {
  RECEIVED: "접수",
  ASSIGNED: "담당자배정",
  IN_PROGRESS: "처리중",
  PENDING: "보류",
  COMPLETED: "처리완료",
  CLOSED: "종결",
};

export const STATUS_COLORS: Record<string, string> = {
  RECEIVED: "bg-blue-100 text-blue-800",
  ASSIGNED: "bg-yellow-100 text-yellow-800",
  IN_PROGRESS: "bg-orange-100 text-orange-800",
  PENDING: "bg-gray-100 text-gray-800",
  COMPLETED: "bg-green-100 text-green-800",
  CLOSED: "bg-slate-100 text-slate-800",
};

export const PRIORITY_LABELS: Record<string, string> = {
  URGENT: "긴급",
  HIGH: "높음",
  NORMAL: "보통",
  LOW: "낮음",
};

export const PRIORITY_COLORS: Record<string, string> = {
  URGENT: "bg-red-100 text-red-800",
  HIGH: "bg-orange-100 text-orange-800",
  NORMAL: "bg-blue-100 text-blue-800",
  LOW: "bg-gray-100 text-gray-800",
};

export const CATEGORY_LABELS: Record<string, string> = {
  FAILURE: "장애",
  MAINTENANCE: "유지보수",
  INSPECTION: "점검",
  INSTALLATION: "설치",
  OTHER: "기타",
};

export const ASSET_CATEGORY_LABELS: Record<string, string> = {
  CCTV: "CCTV",
  DVR: "DVR",
  NVR: "NVR",
  ACCESS_CONTROL: "출입통제",
  INTERCOM: "인터폰",
  SENSOR: "감지기",
  NETWORK: "네트워크장비",
  OTHER: "기타",
};

export const ASSET_STATUS_LABELS: Record<string, string> = {
  NORMAL: "정상",
  WARNING: "주의",
  FAULT: "장애",
  MAINTENANCE: "점검중",
  DECOMMISSIONED: "폐기",
};

export const ASSET_STATUS_COLORS: Record<string, string> = {
  NORMAL: "bg-green-100 text-green-800",
  WARNING: "bg-yellow-100 text-yellow-800",
  FAULT: "bg-red-100 text-red-800",
  MAINTENANCE: "bg-blue-100 text-blue-800",
  DECOMMISSIONED: "bg-gray-100 text-gray-800",
};

export const ROLE_LABELS: Record<string, string> = {
  AMPOL_ADMIN: "엠폴 관리자",
  AMPOL_STAFF: "엠폴 직원",
  CLIENT_ADMIN: "고객사 관리자",
  CLIENT_STAFF: "고객사 직원",
};

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
