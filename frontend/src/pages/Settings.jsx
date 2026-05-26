import React, { useState, useEffect } from 'react'
import axios from 'axios'

export default function Settings() {
  const [llmStatus, setLlmStatus] = useState(null)
  const [provider, setProvider] = useState('mock')
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434')
  const [ollamaModel, setOllamaModel] = useState('llama3.1')
  const [lmStudioUrl, setLmStudioUrl] = useState('http://localhost:1234/v1')
  const [openaiKey, setOpenaiKey] = useState('')
  const [openaiModel, setOpenaiModel] = useState('gpt-4o-mini')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    axios.get('/api/llm/status')
      .then(r => { setLlmStatus(r.data); setProvider(r.data.provider || 'mock') })
      .catch(() => {})
  }, [])

  async function saveConfig() {
    setSaving(true)
    setMessage('')
    try {
      const config = { provider }
      if (provider === 'ollama') { config.base_url = ollamaUrl; config.model = ollamaModel }
      if (provider === 'lmstudio') { config.base_url = lmStudioUrl }
      if (provider === 'openai') { config.api_key = openaiKey; config.model = openaiModel }

      const res = await axios.post('/api/llm/config', config)
      if (res.data.success) {
        setMessage(`✅ ${provider.toUpperCase()} 연결 성공!`)
        const status = await axios.get('/api/llm/status')
        setLlmStatus(status.data)
      } else {
        setMessage(`❌ 연결 실패: ${res.data.error || '알 수 없는 오류'}`)
      }
    } catch (e) {
      setMessage(`❌ 오류: ${e.message}`)
    } finally {
      setSaving(false)
    }
  }

  const Section = ({ title, children }) => (
    <div style={{ marginBottom: 24 }}>
      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: '#60a5fa' }}>{title}</h3>
      {children}
    </div>
  )

  const FormField = ({ label, desc, children }) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>{label}</label>
      {desc && <p style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>{desc}</p>}
      {children}
    </div>
  )

  const inputStyle = {
    width: '100%', background: '#0f172a', color: '#f1f5f9',
    border: '1px solid #334155', borderRadius: 6, padding: '10px 14px',
    fontSize: 14, outline: 'none',
  }

  return (
    <div style={{ padding: 24, maxWidth: 800 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>
          <span className="gradient-text">⚙️ 시스템 설정</span>
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 14 }}>로컬 LLM 및 시스템 연결 설정</p>
      </div>

      {/* Current Status */}
      <div className="card" style={{ marginBottom: 24, borderLeft: '3px solid #3b82f6' }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>현재 LLM 상태</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ 
            width: 12, height: 12, borderRadius: '50%',
            background: llmStatus?.connected ? '#22c55e' : '#ef4444',
            boxShadow: `0 0 8px ${llmStatus?.connected ? '#22c55e' : '#ef4444'}`,
          }} />
          <div>
            <span style={{ fontWeight: 600 }}>
              {llmStatus?.connected ? '연결됨' : '연결 안됨'}
            </span>
            <span style={{ fontSize: 13, color: '#64748b', marginLeft: 12 }}>
              Provider: {llmStatus?.provider?.toUpperCase()} | 
              Model: {llmStatus?.model || 'N/A'}
            </span>
          </div>
        </div>
        {llmStatus?.available_models && (
          <div style={{ marginTop: 12 }}>
            <p style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>사용 가능한 모델:</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {llmStatus.available_models.map(m => (
                <span key={m} style={{ 
                  background: '#1e293b', padding: '4px 10px', borderRadius: 12, fontSize: 12 
                }}>{m}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* LLM Config */}
      <div className="card" style={{ marginBottom: 20 }}>
        <Section title="🤖 LLM 엔진 설정">
          <FormField label="LLM 제공자 선택" desc="로컬 또는 클라우드 LLM을 선택하세요">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {[
                { id: 'mock', label: '🎭 Mock AI', desc: '데모용 AI (서버 불필요)', color: '#8b5cf6' },
                { id: 'ollama', label: '🦙 Ollama', desc: 'Llama, Mistral 등 로컬 LLM', color: '#22c55e' },
                { id: 'lmstudio', label: '🖥 LM Studio', desc: '다양한 로컬 모델 지원', color: '#3b82f6' },
                { id: 'openai', label: '🌐 OpenAI', desc: 'GPT-4o, ChatGPT API', color: '#06b6d4' },
              ].map(p => (
                <div
                  key={p.id}
                  onClick={() => setProvider(p.id)}
                  style={{
                    padding: 14, borderRadius: 8, cursor: 'pointer',
                    background: provider === p.id ? `${p.color}20` : '#0f172a',
                    border: `1px solid ${provider === p.id ? p.color : '#334155'}`,
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{p.label}</div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{p.desc}</div>
                </div>
              ))}
            </div>
          </FormField>

          {/* Ollama Settings */}
          {provider === 'ollama' && (
            <div style={{ marginTop: 16, padding: 16, background: '#0f172a', borderRadius: 8 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: '#22c55e' }}>
                🦙 Ollama 설정
              </h4>
              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>설치 방법:</p>
                <code style={{ 
                  display: 'block', background: '#1e293b', padding: '8px 12px', 
                  borderRadius: 6, fontSize: 12, color: '#4ade80' 
                }}>
                  curl -fsSL https://ollama.ai/install.sh | sh<br/>
                  ollama pull llama3.1<br/>
                  ollama serve
                </code>
              </div>
              <FormField label="Ollama URL">
                <input style={inputStyle} value={ollamaUrl} onChange={e => setOllamaUrl(e.target.value)} />
              </FormField>
              <FormField label="모델명">
                <input style={inputStyle} value={ollamaModel} onChange={e => setOllamaModel(e.target.value)} 
                  placeholder="llama3.1, mistral, codellama, ..." />
              </FormField>
            </div>
          )}

          {/* LM Studio Settings */}
          {provider === 'lmstudio' && (
            <div style={{ marginTop: 16, padding: 16, background: '#0f172a', borderRadius: 8 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: '#3b82f6' }}>
                🖥 LM Studio 설정
              </h4>
              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: 12, color: '#64748b' }}>
                  LM Studio를 실행하고 Local Server 탭에서 서버를 시작한 후 연결하세요.
                </p>
              </div>
              <FormField label="LM Studio URL">
                <input style={inputStyle} value={lmStudioUrl} onChange={e => setLmStudioUrl(e.target.value)} />
              </FormField>
            </div>
          )}

          {/* OpenAI Settings */}
          {provider === 'openai' && (
            <div style={{ marginTop: 16, padding: 16, background: '#0f172a', borderRadius: 8 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: '#06b6d4' }}>
                🌐 OpenAI API 설정
              </h4>
              <FormField label="API Key">
                <input style={inputStyle} type="password" value={openaiKey} onChange={e => setOpenaiKey(e.target.value)} 
                  placeholder="sk-..." />
              </FormField>
              <FormField label="모델">
                <select style={{ ...inputStyle, cursor: 'pointer' }} value={openaiModel} onChange={e => setOpenaiModel(e.target.value)}>
                  <option value="gpt-4o-mini">GPT-4o mini (추천, 저렴)</option>
                  <option value="gpt-4o">GPT-4o (최고 성능)</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo (빠름)</option>
                </select>
              </FormField>
            </div>
          )}

          {/* Mock info */}
          {provider === 'mock' && (
            <div style={{ marginTop: 16, padding: 16, background: 'rgba(139,92,246,0.1)', borderRadius: 8, border: '1px solid rgba(139,92,246,0.3)' }}>
              <p style={{ fontSize: 13, color: '#c4b5fd' }}>
                ✨ <strong>Mock AI 모드</strong>: 별도의 LLM 서버 없이 데이터 분석 기반 스마트 응답을 제공합니다.
                실제 센서 데이터를 분석하여 의미있는 인사이트를 제공하므로 기능 테스트에 적합합니다.
              </p>
            </div>
          )}
        </Section>

        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-primary" onClick={saveConfig} disabled={saving} style={{ minWidth: 140 }}>
            {saving ? '⟳ 저장 중...' : '💾 설정 저장 및 테스트'}
          </button>
        </div>

        {message && (
          <div style={{ 
            marginTop: 14, padding: '10px 14px', borderRadius: 8,
            background: message.startsWith('✅') ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
            border: `1px solid ${message.startsWith('✅') ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
            fontSize: 14,
          }}>
            {message}
          </div>
        )}
      </div>

      {/* System Info */}
      <div className="card">
        <Section title="ℹ️ 시스템 정보">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              { label: '버전', value: 'Smart Factory AI v1.0.0' },
              { label: '분석 엔진', value: 'scikit-learn + scipy' },
              { label: '이상 탐지', value: 'Isolation Forest' },
              { label: '예측 모델', value: 'Linear Regression + Trend' },
              { label: '데이터베이스', value: 'SQLite (로컬)' },
              { label: '백엔드', value: 'FastAPI + Python' },
              { label: '프론트엔드', value: 'React + Recharts' },
              { label: '지원 LLM', value: 'Ollama / LM Studio / OpenAI' },
            ].map((item, i) => (
              <div key={i} style={{ background: '#0f172a', borderRadius: 6, padding: '10px 14px' }}>
                <div style={{ fontSize: 11, color: '#475569', marginBottom: 2 }}>{item.label}</div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{item.value}</div>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
