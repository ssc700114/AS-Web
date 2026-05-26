"""
Report Generation Service - PDF, JSON reports
"""
import json
import os
from datetime import datetime
from typing import Dict, List
from app.services.analysis_engine import analysis_engine
from app.core.config import settings


def generate_html_report(report_data: Dict) -> str:
    """Generate HTML report from data"""
    summary = report_data.get('summary', {})
    details = report_data.get('equipment_details', [])
    recommendations = report_data.get('recommendations', [])
    
    # Color coding
    def health_color(score):
        if score >= 80: return "#22c55e"
        elif score >= 60: return "#eab308"
        else: return "#ef4444"
    
    detail_rows = ""
    for d in details:
        color = health_color(d.get('health_score', 0))
        status_icon = "🔴" if d.get('priority') == 'critical' else "🟡" if d.get('priority') == 'warning' else "🟢"
        detail_rows += f"""
        <tr>
            <td>{d.get('equipment_id', '')}</td>
            <td>{d.get('name', '')}</td>
            <td>{d.get('location', '')}</td>
            <td><span style="color:{color};font-weight:bold">{d.get('health_score', 0):.0f}%</span></td>
            <td>{status_icon} {d.get('priority', '').upper()}</td>
            <td>{d.get('anomaly_rate', 0):.1f}%</td>
            <td style="font-size:12px">{d.get('recommendation', '')}</td>
        </tr>
        """
    
    rec_html = "".join([f"<li>{r}</li>" for r in recommendations])
    
    now = datetime.now().strftime("%Y년 %m월 %d일 %H:%M")
    
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<title>{report_data.get('title', '설비 보고서')}</title>
<style>
  body {{ font-family: 'Malgun Gothic', sans-serif; margin: 40px; color: #1f2937; background: #f9fafb; }}
  h1 {{ color: #1d4ed8; border-bottom: 3px solid #1d4ed8; padding-bottom: 10px; }}
  h2 {{ color: #374151; margin-top: 30px; }}
  .summary-grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin: 20px 0; }}
  .summary-card {{ background: white; border-radius: 12px; padding: 20px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }}
  .summary-card .value {{ font-size: 36px; font-weight: bold; margin: 10px 0; }}
  .summary-card .label {{ font-size: 14px; color: #6b7280; }}
  table {{ width: 100%; border-collapse: collapse; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }}
  th {{ background: #1d4ed8; color: white; padding: 12px; text-align: left; }}
  td {{ padding: 12px; border-bottom: 1px solid #e5e7eb; }}
  tr:hover {{ background: #f0f9ff; }}
  .rec-box {{ background: white; border-left: 4px solid #1d4ed8; padding: 20px; border-radius: 8px; margin-top: 20px; }}
  .footer {{ text-align: center; color: #9ca3af; margin-top: 40px; font-size: 12px; }}
  .badge-normal {{ background: #dcfce7; color: #166534; padding: 3px 8px; border-radius: 12px; }}
  .badge-warning {{ background: #fef9c3; color: #854d0e; padding: 3px 8px; border-radius: 12px; }}
  .badge-critical {{ background: #fee2e2; color: #991b1b; padding: 3px 8px; border-radius: 12px; }}
</style>
</head>
<body>
<h1>🏭 {report_data.get('title', '설비 운영 보고서')}</h1>
<p>생성 일시: {now} | 보고서 유형: {report_data.get('report_type', '').upper()}</p>

<h2>📊 전체 요약</h2>
<div class="summary-grid">
  <div class="summary-card">
    <div class="label">총 관리 설비</div>
    <div class="value" style="color:#1d4ed8">{summary.get('total_equipment', 0)}</div>
    <div class="label">대</div>
  </div>
  <div class="summary-card">
    <div class="label">평균 건강도</div>
    <div class="value" style="color:#22c55e">{summary.get('average_health_score', 0):.1f}</div>
    <div class="label">%</div>
  </div>
  <div class="summary-card">
    <div class="label">긴급 정비</div>
    <div class="value" style="color:#ef4444">{summary.get('critical_count', 0)}</div>
    <div class="label">대</div>
  </div>
  <div class="summary-card">
    <div class="label">예방 정비</div>
    <div class="value" style="color:#eab308">{summary.get('warning_count', 0)}</div>
    <div class="label">대</div>
  </div>
</div>

<h2>🔧 설비별 상세 현황</h2>
<table>
  <thead>
    <tr>
      <th>설비 ID</th>
      <th>설비명</th>
      <th>위치</th>
      <th>건강도</th>
      <th>상태</th>
      <th>이상률</th>
      <th>권고사항</th>
    </tr>
  </thead>
  <tbody>
    {detail_rows}
  </tbody>
</table>

<h2>💡 권고사항</h2>
<div class="rec-box">
  <ul>
    {rec_html}
  </ul>
</div>

<div class="footer">
  <p>본 보고서는 스마트 공장 AI 시스템에 의해 자동 생성되었습니다.<br>
  생성 시각: {now}</p>
</div>
</body>
</html>"""


async def generate_report(report_type: str = "daily") -> Dict:
    """Generate a complete report"""
    report_data = analysis_engine.generate_report_data(report_type)
    html_content = generate_html_report(report_data)
    
    # Save report
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"report_{report_type}_{timestamp}"
    
    os.makedirs(settings.REPORTS_DIR, exist_ok=True)
    html_path = os.path.join(settings.REPORTS_DIR, f"{filename}.html")
    json_path = os.path.join(settings.REPORTS_DIR, f"{filename}.json")
    
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(html_content)
    
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(report_data, f, ensure_ascii=False, indent=2)
    
    return {
        "success": True,
        "filename": filename,
        "html_path": html_path,
        "data": report_data,
        "html_content": html_content,
    }
