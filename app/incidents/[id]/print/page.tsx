import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import {
  STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS,
  ASSET_CATEGORY_LABELS, formatDateTime, formatDate
} from "@/lib/utils";

export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const incident = await prisma.incident.findUnique({
    where: { id },
    include: {
      site: true,
      asset: true,
      assignee: { select: { name: true, phone: true, email: true } },
      createdBy: { select: { name: true } },
      histories: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!incident) notFound();

  return (
    <html lang="ko">
      <head>
        <title>장애처리보고서 - {incident.ticketNo}</title>
        <style>{`
          @page { margin: 20mm; size: A4; }
          * { box-sizing: border-box; }
          body { font-family: 'Malgun Gothic', '맑은 고딕', sans-serif; font-size: 11pt; color: #000; }
          h1 { font-size: 16pt; font-weight: bold; text-align: center; margin-bottom: 8px; }
          .subtitle { text-align: center; font-size: 9pt; color: #555; margin-bottom: 20px; }
          .section { margin-bottom: 16px; }
          .section-title { font-size: 12pt; font-weight: bold; border-bottom: 2px solid #333; padding-bottom: 4px; margin-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; }
          td, th { border: 1px solid #ccc; padding: 6px 10px; font-size: 10pt; }
          th { background: #f0f0f0; font-weight: bold; width: 25%; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 9pt; font-weight: bold; }
          .history-item { padding: 6px 0; border-bottom: 1px solid #eee; }
          .history-meta { font-size: 9pt; color: #666; }
          .sign-box { border: 2px solid #333; width: 220px; height: 90px; display: inline-block; text-align: center; padding-top: 60px; font-size: 9pt; color: #999; }
          .no-print { display: none; }
          @media screen { .no-print { display: block; } body { max-width: 800px; margin: 0 auto; padding: 20px; } }
        `}</style>
      </head>
      <body>
        <div className="no-print" style={{ textAlign: "right", marginBottom: "16px" }}>
          <button onClick={() => window.print()} style={{ background: "#1e40af", color: "white", border: "none", borderRadius: "8px", padding: "8px 20px", cursor: "pointer", fontSize: "14px" }}>
            인쇄 / PDF 저장
          </button>
          <button onClick={() => window.history.back()} style={{ marginLeft: "8px", background: "#6b7280", color: "white", border: "none", borderRadius: "8px", padding: "8px 20px", cursor: "pointer", fontSize: "14px" }}>
            돌아가기
          </button>
        </div>

        <h1>장 애 처 리 보 고 서</h1>
        <p className="subtitle">물리보안 유지보수 관리시스템 | 엠폴</p>

        {/* 기본정보 */}
        <div className="section">
          <div className="section-title">기본 정보</div>
          <table>
            <tbody>
              <tr>
                <th>티켓번호</th>
                <td style={{ fontFamily: "monospace" }}>{incident.ticketNo}</td>
                <th>접수일시</th>
                <td>{formatDateTime(incident.createdAt)}</td>
              </tr>
              <tr>
                <th>처리 상태</th>
                <td>{STATUS_LABELS[incident.status] || incident.status}</td>
                <th>우선순위</th>
                <td>{PRIORITY_LABELS[incident.priority] || incident.priority}</td>
              </tr>
              <tr>
                <th>유형</th>
                <td>{CATEGORY_LABELS[incident.category] || incident.category}</td>
                <th>접수자</th>
                <td>{incident.createdBy.name}</td>
              </tr>
              <tr>
                <th>처리 예정일</th>
                <td>{formatDate(incident.scheduledDate)}</td>
                <th>처리 완료일</th>
                <td>{formatDateTime(incident.completedAt)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 사이트/자산 정보 */}
        <div className="section">
          <div className="section-title">사이트 / 자산 정보</div>
          <table>
            <tbody>
              <tr>
                <th>사이트명</th>
                <td>{incident.site.name} ({incident.site.code})</td>
                <th>주소</th>
                <td>{incident.site.address}</td>
              </tr>
              {incident.asset && (
                <tr>
                  <th>관련 자산</th>
                  <td>{incident.asset.name} [{ASSET_CATEGORY_LABELS[incident.asset.category] || incident.asset.category}]</td>
                  <th>설치 위치</th>
                  <td>{incident.asset.location || "-"}</td>
                </tr>
              )}
              <tr>
                <th>담당자</th>
                <td>{incident.assignee?.name || "미배정"}</td>
                <th>담당자 연락처</th>
                <td>{incident.assignee?.phone || "-"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 장애 내용 */}
        <div className="section">
          <div className="section-title">장애 내용</div>
          <table>
            <tbody>
              <tr>
                <th>제목</th>
                <td colSpan={3} style={{ fontWeight: "bold" }}>{incident.title}</td>
              </tr>
              <tr>
                <th>상세 내용</th>
                <td colSpan={3} style={{ whiteSpace: "pre-wrap", lineHeight: "1.6", minHeight: "80px" }}>
                  {incident.description}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 처리 결과 */}
        {incident.resolution && (
          <div className="section">
            <div className="section-title">처리 결과</div>
            <table>
              <tbody>
                <tr>
                  <td style={{ whiteSpace: "pre-wrap", lineHeight: "1.6", minHeight: "60px" }}>
                    {incident.resolution}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* 처리 이력 */}
        <div className="section">
          <div className="section-title">처리 이력</div>
          <table>
            <thead>
              <tr>
                <th style={{ width: "20%" }}>일시</th>
                <th style={{ width: "15%" }}>처리자</th>
                <th style={{ width: "15%" }}>상태</th>
                <th>내용</th>
              </tr>
            </thead>
            <tbody>
              {incident.histories.map((h) => (
                <tr key={h.id}>
                  <td style={{ fontSize: "9pt" }}>{formatDateTime(h.createdAt)}</td>
                  <td>{h.user.name}</td>
                  <td>{h.action}</td>
                  <td>{h.note || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 서명 */}
        <div className="section">
          <div className="section-title">처리 완료 확인</div>
          <div style={{ display: "flex", gap: "40px", alignItems: "flex-start", marginTop: "12px" }}>
            <div>
              <p style={{ fontSize: "10pt", marginBottom: "8px" }}>
                <strong>서명자:</strong> {incident.signedBy || "_____________"}
              </p>
              {incident.signature ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={incident.signature} alt="서명" style={{ border: "2px solid #333", padding: "4px", maxWidth: "220px", maxHeight: "90px" }} />
              ) : (
                <div className="sign-box">서명</div>
              )}
            </div>
            <div style={{ fontSize: "9pt", color: "#666", marginTop: "40px" }}>
              <p>위 장애 처리 내용을 확인하였습니다.</p>
              <p style={{ marginTop: "4px" }}>완료일: {formatDate(incident.completedAt) || "____________"}</p>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
