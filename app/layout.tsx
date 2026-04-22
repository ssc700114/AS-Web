import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "엠폴 물리보안 유지보수 관리시스템",
  description: "물리보안 장비 유지보수 장애 접수 및 처리 현황 관리",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full">
      <body className="h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
