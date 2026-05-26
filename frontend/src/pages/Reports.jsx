import React, { useState, useEffect } from 'react'
import axios from 'axios'

export default function Reports() {
  const [loading, setLoading] = useState(false)
  const [reportType, setReportType] = useState('daily')
  const [report, setReport] = useState(null)
  const [previewHtml, setPreviewHtml] = useState('')
  const [showPreview, setShowPreview] = useState(false)

  async function generateReport() {
    setLoading(true)
    try {
      const res = await axios.post(`/api/reports/generate?report_type=${reportType}`)
      setReport(res.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function previewReport() {
    setLoading(true)
    try {
      const res = await axios.get(`/api/reports/preview/${reportType}`, { responseType: 'text' })
      setPreviewHtml(res.data)
      setShowPreview(true)
    } catch (e) {}
    finally { setLoading(false) }
  }

  async function downloadReport() {
    window.open(`/api/reports/download/${reportType}`, '_blank')
  }

  const SummaryCard = ({ label, value, color, icon }) => (
    <div style={{ 
      background: '#0f172a', borderRadius: 10, padding: 20, textAlign: 'center',
      border: `1px solid ${color}30`,
    }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 36, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{label}</div>
    </div>
  )

  return (
    <div style={{ padding: 24, maxWidth: 1400 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>
          <span className="gradient-text">📋 자동 보고서</span>
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 14 }}>AI가 설비 데이터를 분석하여 자동으로 보고서를 생성합니다</p>
      </div>

      {/* Controls */}
      <div style={{ 
        display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 24,
        background: '#1e293b', padding: 20, borderRadius: 12, border: '1px solid #334155',
        alignItems: 'flex-end',
      }}>
        <div>
          <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>보고서 유형</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { id: 'daily', label: '📅 일일 보고서', desc: '당일 설비 현황' },
              { id: 'weekly', label: '📆 주간 보고서', desc: '주간 트렌드 분석' },
              { id: 'monthly', label: '🗓 월간 보고서', desc: '월간 성과 분석' },
            ].map(type => (
              <button
                key={type.id}
                onClick={() => setReportType(type.id)}
                style={{
                  padding: '10px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                  background: reportType === type.id ? 'rgba(29,78,216,0.3)' : '#0f172a',
                  color: reportType === type.id ? '#60a5fa' : '#94a3b8',
                  border: `1px solid ${reportType === type.id ? '#3b82f6' : '#334155'}`,
                  fontSize: 13, transition: 'all 0.2s',
                }}
              >
                <div style={{ fontWeight: 600 }}>{type.label}</div>
                <div style={{ fontSize: 11, marginTop: 2 }}>{type.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={generateReport} disabled={loading}>
            {loading ? '⟳ 생성 중...' : '📊 보고서 생성'}
          </button>
          <button className="btn btn-secondary" onClick={previewReport} disabled={loading}>
            👁 미리보기
          </button>
          <button className="btn btn-secondary" onClick={downloadReport}>
            📥 다운로드
          </button>
        </div>
      </div>

      {/* Report Content */}
      {loading && !report ? (
        <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 48, animation: 'spin 1s linear infinite' }}>⟳</div>
          <span style={{ color: '#64748b' }}>보고서 생성 중...</span>
        </div>
      ) : report ? (
        <div>
          {/* Summary */}
          <div className="card" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
              📄 {report.data?.title}
            </h2>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>
              생성 시각: {new Date(report.data?.generated_at).toLocaleString('ko-KR')}
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16, marginBottom: 24 }}>
              <SummaryCard label="총 관리 설비" value={report.data?.summary?.total_equipment} color="#60a5fa" icon="⚙️" />
              <SummaryCard label="평균 건강도" value={`${report.data?.summary?.average_health_score?.toFixed(0)}%`} color="#4ade80" icon="💚" />
              <SummaryCard label="긴급 정비" value={report.data?.summary?.critical_count} color="#f87171" icon="🔴" />
              <SummaryCard label="예방 정비" value={report.data?.summary?.warning_count} color="#fbbf24" icon="🟡" />
              <SummaryCard label="정상 운전" value={report.data?.summary?.normal_count} color="#4ade80" icon="🟢" />
            </div>

            {/* Equipment Details Table */}
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>설비별 상세 현황</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#0f172a' }}>
                    {['설비 ID', '설비명', '위치', '건강도', '상태', '이상률', '권고사항'].map(h => (
                      <th key={h} style={{ 
                        padding: '10px 14px', textAlign: 'left', fontSize: 12, 
                        color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' 
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.data?.equipment_details?.map((eq, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #1e293b' }}>
                      <td style={{ padding: '10px 14px', fontSize: 13 }}>{eq.equipment_id}</td>
                      <td style={{ padding: '10px 14px', fontSize: 13, fontWeight: 600 }}>{eq.name}</td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: '#64748b' }}>{eq.location}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ 
                          fontWeight: 700,
                          color: eq.health_score >= 80 ? '#4ade80' : eq.health_score >= 60 ? '#fbbf24' : '#f87171'
                        }}>
                          {eq.health_score?.toFixed(0)}%
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span className={`badge badge-${eq.priority === 'critical' ? 'critical' : eq.priority === 'warning' ? 'warning' : 'normal'}`}>
                          {eq.priority === 'critical' ? '🔴 긴급' : eq.priority === 'warning' ? '🟡 주의' : '🟢 정상'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#fbbf24' }}>
                        {eq.anomaly_rate?.toFixed(1)}%
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: '#94a3b8', maxWidth: 250 }}>
                        {eq.recommendation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recommendations */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>💡 권고사항</h3>
            {report.data?.recommendations?.map((rec, i) => (
              <div key={i} style={{ 
                padding: 12, background: '#0f172a', borderRadius: 8, marginBottom: 8,
                borderLeft: '3px solid #3b82f6', fontSize: 14,
              }}>
                {rec}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ 
          height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: 16, color: '#475569',
        }}>
          <span style={{ fontSize: 64 }}>📋</span>
          <p>보고서 유형을 선택하고 생성 버튼을 클릭하세요</p>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && (
        <div style={{ 
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', 
          zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 20,
        }}>
          <div style={{ 
            width: '100%', maxWidth: 900, maxHeight: '90vh', 
            borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column',
            background: 'white',
          }}>
            <div style={{ 
              padding: '12px 20px', background: '#1e293b', 
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <span style={{ fontWeight: 600 }}>📄 보고서 미리보기</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={downloadReport}>📥 다운로드</button>
                <button className="btn btn-danger btn-sm" onClick={() => setShowPreview(false)}>✕ 닫기</button>
              </div>
            </div>
            <iframe
              srcDoc={previewHtml}
              style={{ flex: 1, border: 'none' }}
              title="Report Preview"
            />
          </div>
        </div>
      )}
    </div>
  )
}
