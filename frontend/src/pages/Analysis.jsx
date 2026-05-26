import React, { useState } from 'react'
import axios from 'axios'

export default function Analysis() {
  const [selectedEq, setSelectedEq] = useState('EQ-001')
  const [analysisType, setAnalysisType] = useState('predict')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const EQUIPMENTS = [
    { id: 'EQ-001', name: '압축기 #1' }, { id: 'EQ-002', name: '펌프 #1' },
    { id: 'EQ-003', name: '모터 #1' }, { id: 'EQ-004', name: '컨베이어 #1' },
    { id: 'EQ-005', name: '냉각기 #1' }, { id: 'EQ-006', name: '압축기 #2' },
    { id: 'EQ-007', name: '펌프 #2' }, { id: 'EQ-008', name: '발전기 #1' },
  ]

  async function runAnalysis() {
    setLoading(true)
    setResult(null)
    try {
      let res
      if (analysisType === 'predict') res = await axios.get(`/api/analysis/${selectedEq}/predict`)
      else if (analysisType === 'anomaly') res = await axios.get(`/api/analysis/${selectedEq}/anomaly`)
      else if (analysisType === 'stats') res = await axios.get(`/api/analysis/${selectedEq}/statistics`)
      else if (analysisType === 'summary') {
        const [pred, anomaly, stats] = await Promise.all([
          axios.get(`/api/analysis/${selectedEq}/predict`),
          axios.get(`/api/analysis/${selectedEq}/anomaly`),
          axios.get(`/api/analysis/${selectedEq}/statistics`),
        ])
        res = { data: { prediction: pred.data, anomaly: anomaly.data, statistics: stats.data } }
      }
      setResult(res.data)
    } catch (e) { setResult({ error: e.message }) }
    finally { setLoading(false) }
  }

  const PredictionDisplay = ({ data }) => (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ 
            fontSize: 56, fontWeight: 800,
            color: data.overall_health_score >= 80 ? '#4ade80' : data.overall_health_score >= 60 ? '#fbbf24' : '#f87171'
          }}>
            {data.overall_health_score?.toFixed(0)}%
          </div>
          <div style={{ fontSize: 14, color: '#64748b' }}>건강도 점수</div>
        </div>
        <div style={{ flex: 1, padding: 16, background: '#0f172a', borderRadius: 8, borderLeft: '4px solid #3b82f6' }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{data.recommendation}</div>
          {data.next_maintenance_days && (
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>
              예상 정비 필요 기간: {data.next_maintenance_days}일 이내
            </div>
          )}
        </div>
      </div>
      
      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#94a3b8' }}>지표별 상세 분석</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
        {data.metrics && Object.entries(data.metrics).map(([key, metric]) => (
          <div key={key} style={{ background: '#0f172a', borderRadius: 10, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>
                {key === 'temperature' ? '🌡️ 온도' : key === 'vibration' ? '📳 진동' : '⚡ 전류'}
              </span>
              <span style={{ fontSize: 11, background: '#1e293b', padding: '2px 8px', borderRadius: 10, color: '#64748b' }}>
                {metric.trend === 'increasing' ? '↑ 증가' : metric.trend === 'decreasing' ? '↓ 감소' : '→ 안정'}
              </span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>
              {metric.current?.toFixed(1)}<span style={{ fontSize: 14, color: '#64748b' }}>{metric.unit}</span>
            </div>
            <div style={{ height: 8, background: '#1e293b', borderRadius: 4, margin: '10px 0' }}>
              <div style={{
                width: `${Math.min(metric.current / metric.threshold * 100, 100)}%`,
                height: '100%', borderRadius: 4,
                background: metric.health_score > 30 ? '#3b82f6' : '#ef4444',
              }} />
            </div>
            <div style={{ fontSize: 12, color: '#475569' }}>
              임계값: {metric.threshold}{metric.unit} | R²: {metric.r_squared}
            </div>
            {metric.days_to_threshold && (
              <div style={{ fontSize: 12, color: '#fbbf24', marginTop: 6, fontWeight: 600 }}>
                ⚠️ {metric.days_to_threshold}일 후 임계 도달
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )

  const AnomalyDisplay = ({ data }) => (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: '이상 감지 건수', value: data.anomaly_count, color: '#f87171' },
          { label: '이상률', value: `${data.anomaly_rate?.toFixed(1)}%`, color: '#fbbf24' },
          { label: '상태', value: data.status === 'critical' ? '🔴 위험' : data.status === 'warning' ? '🟡 주의' : '🟢 정상', color: '#4ade80' },
        ].map((item, i) => (
          <div key={i} style={{ background: '#0f172a', borderRadius: 10, padding: 20, textAlign: 'center' }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: item.color }}>{item.value}</div>
            <div style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>{item.label}</div>
          </div>
        ))}
      </div>
      
      {data.anomalies?.length > 0 && (
        <div>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#94a3b8' }}>이상 감지 상세</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#0f172a' }}>
                {['발생 시각', '온도 (°C)', '진동 (mm/s)', '이상 점수'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 13, color: '#64748b', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.anomalies.map((a, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #1e293b' }}>
                  <td style={{ padding: '10px 14px', fontSize: 13 }}>{new Date(a.timestamp).toLocaleString('ko-KR')}</td>
                  <td style={{ padding: '10px 14px', fontSize: 13, color: '#f87171', fontWeight: 600 }}>{a.temperature?.toFixed(2)}</td>
                  <td style={{ padding: '10px 14px', fontSize: 13 }}>{a.vibration?.toFixed(3)}</td>
                  <td style={{ padding: '10px 14px', fontSize: 13, color: '#fbbf24' }}>{a.score?.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )

  const StatsDisplay = ({ data }) => (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: '#94a3b8' }}>통계 분석 결과</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
        {Object.entries(data).map(([metric, stats]) => (
          <div key={metric} style={{ background: '#0f172a', borderRadius: 10, padding: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: '#60a5fa', textTransform: 'capitalize' }}>
              📊 {metric === 'temperature' ? '온도' : metric === 'vibration' ? '진동' : 
                  metric === 'pressure' ? '압력' : metric === 'current' ? '전류' : metric}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { label: '현재', value: stats.current?.toFixed(2) },
                { label: '평균', value: stats.mean?.toFixed(2) },
                { label: '최소', value: stats.min?.toFixed(2) },
                { label: '최대', value: stats.max?.toFixed(2) },
                { label: '표준편차', value: stats.std?.toFixed(2) },
                { label: '추세', value: stats.trend === 'increasing' ? '↑ 증가' : stats.trend === 'decreasing' ? '↓ 감소' : '→ 안정' },
              ].map((item, i) => (
                <div key={i} style={{ background: '#1e293b', borderRadius: 6, padding: 8 }}>
                  <div style={{ fontSize: 11, color: '#475569', marginBottom: 2 }}>{item.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div style={{ padding: 24, maxWidth: 1400 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>
          <span className="gradient-text">🔍 데이터 분석</span>
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 14 }}>AI 기반 예측 보전 · 이상 탐지 · 통계 분석</p>
      </div>

      {/* Controls */}
      <div style={{ 
        display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24,
        background: '#1e293b', padding: 20, borderRadius: 12, border: '1px solid #334155',
        alignItems: 'flex-end',
      }}>
        <div>
          <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>설비 선택</label>
          <select value={selectedEq} onChange={e => setSelectedEq(e.target.value)}
            style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '10px 14px', fontSize: 14 }}>
            {EQUIPMENTS.map(eq => <option key={eq.id} value={eq.id}>{eq.name} ({eq.id})</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>분석 유형</label>
          <select value={analysisType} onChange={e => setAnalysisType(e.target.value)}
            style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '10px 14px', fontSize: 14 }}>
            <option value="predict">🔮 예측 보전 분석</option>
            <option value="anomaly">🔍 이상 탐지 분석</option>
            <option value="stats">📊 통계 분석</option>
            <option value="summary">📋 종합 분석</option>
          </select>
        </div>
        <button className="btn btn-primary" onClick={runAnalysis} disabled={loading} style={{ height: 44 }}>
          {loading ? '🔄 분석 중...' : '▶ 분석 실행'}
        </button>
      </div>

      {/* Results */}
      <div className="card">
        {!result && !loading ? (
          <div style={{ 
            height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: 16, color: '#475569',
          }}>
            <span style={{ fontSize: 64 }}>🔍</span>
            <p>설비와 분석 유형을 선택하고 분석을 실행하세요</p>
          </div>
        ) : loading ? (
          <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 48, animation: 'spin 1s linear infinite' }}>⟳</div>
            <span style={{ color: '#64748b' }}>AI 분석 엔진 처리 중...</span>
          </div>
        ) : result?.error ? (
          <div style={{ color: '#f87171', padding: 20 }}>오류: {result.error}</div>
        ) : (
          <div>
            <div style={{ marginBottom: 20, padding: '12px 16px', background: '#0f172a', borderRadius: 8 }}>
              <span style={{ fontSize: 12, color: '#64748b' }}>분석 대상: </span>
              <span style={{ fontWeight: 600 }}>{selectedEq}</span>
              <span style={{ fontSize: 12, color: '#64748b', marginLeft: 16 }}>분석 유형: </span>
              <span style={{ fontWeight: 600 }}>
                {analysisType === 'predict' ? '예측 보전' : analysisType === 'anomaly' ? '이상 탐지' : 
                 analysisType === 'stats' ? '통계 분석' : '종합 분석'}
              </span>
              <span style={{ fontSize: 12, color: '#64748b', marginLeft: 16 }}>
                {new Date().toLocaleString('ko-KR')}
              </span>
            </div>
            
            {analysisType === 'predict' && <PredictionDisplay data={result} />}
            {analysisType === 'anomaly' && <AnomalyDisplay data={result} />}
            {analysisType === 'stats' && <StatsDisplay data={result} />}
            {analysisType === 'summary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
                <div><h3 style={{ color: '#60a5fa', marginBottom: 16 }}>🔮 예측 보전</h3><PredictionDisplay data={result.prediction} /></div>
                <div><h3 style={{ color: '#60a5fa', marginBottom: 16 }}>🔍 이상 탐지</h3><AnomalyDisplay data={result.anomaly} /></div>
                <div><h3 style={{ color: '#60a5fa', marginBottom: 16 }}>📊 통계 분석</h3><StatsDisplay data={result.statistics} /></div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
