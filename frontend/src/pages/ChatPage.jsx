import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'

const SESSION_ID = 'main'

const MODES = [
  { id: 'adaptive', label: 'Adaptive', hint: '자유 대화 + 학습 반영' },
  { id: 'analyst', label: 'Analyst', hint: '수치·근거 중심 분석' },
  { id: 'creative', label: 'Creative', hint: '아이디어·문안 확장' },
  { id: 'trainer', label: 'Trainer', hint: '단계별 학습 설명' },
]

const QUICK_PROMPTS = [
  '전체 설비 현황 알려줘',
  '기억해: 야간조는 EQ-002를 우선 점검해',
  'EQ-001 압축기 상태를 3줄로 분석해줘',
  '이상 감지 원인을 현장 작업자에게 설명해줘',
  '예측 정비 계획을 우선순위로 정리해줘',
  '앞으로 답변은 요약 먼저 보여줘',
]

export default function ChatPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `안녕하세요. 이제 AI 어시스턴트는 **자유 대화형 + 학습 메모리형**으로 동작합니다.

- 명령어처럼 딱 맞춰 말하지 않아도 자연어로 대화할 수 있습니다.
- "기억해", "앞으로", "정정" 같은 표현은 로컬 학습 메모리에 반영됩니다.
- 설비 질문은 실제 센서/분석 데이터와 함께 답변합니다.

예: "앞으로 답변은 3줄 요약 먼저 해줘" 또는 "요즘 EQ-001이 왜 불안정한지 쉽게 설명해줘"`,
      charts: [],
      reports: [],
      learned: [],
      memory: { memories: [], top_topics: [], memory_count: 0 },
      timestamp: new Date(),
    }
  ])
  const [input, setInput] = useState('')
  const [mode, setMode] = useState('adaptive')
  const [learningEnabled, setLearningEnabled] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [chartData, setChartData] = useState({})
  const [memory, setMemory] = useState(null)
  const [feedbackDraft, setFeedbackDraft] = useState({})
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  useEffect(() => {
    loadMemory()
  }, [])

  async function loadMemory() {
    try {
      const res = await axios.get(`/api/llm/memory/${SESSION_ID}`)
      setMemory(res.data.memory)
    } catch (e) {
      setMemory(null)
    }
  }

  async function clearMemory() {
    if (!window.confirm('이 대화의 학습 메모리를 초기화할까요?')) return
    await axios.delete(`/api/llm/memory/${SESSION_ID}`)
    await loadMemory()
  }

  async function handleSend(text) {
    const message = text || input.trim()
    if (!message || isLoading) return

    const userMsg = { role: 'user', content: message, timestamp: new Date() }
    const history = messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .slice(-14)
      .map(m => ({ role: m.role, content: m.content }))

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsLoading(true)

    try {
      const res = await axios.post('/api/chat', {
        message,
        session_id: SESSION_ID,
        history,
        mode,
        learning_enabled: learningEnabled,
      })

      const data = res.data
      const assistantMsg = {
        role: 'assistant',
        content: data.response,
        charts: data.charts || [],
        reports: data.reports || [],
        learned: data.learned || [],
        memory: data.memory || null,
        sourceMessage: message,
        timestamp: new Date(),
      }

      setMessages(prev => [...prev, assistantMsg])
      if (data.memory) setMemory(prev => ({ ...(prev || {}), ...data.memory }))

      for (const chart of data.charts || []) {
        await loadChartForMessage(chart)
      }
      await loadMemory()
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '서버 연결 또는 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
        timestamp: new Date(),
      }])
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  async function loadChartForMessage(chartCmd) {
    try {
      const key = JSON.stringify(chartCmd)
      if (chartData[key]) return
      const reqBody = { chart_type: chartCmd.type }
      if (chartCmd.equipment_id) reqBody.equipment_id = chartCmd.equipment_id
      if (chartCmd.metric) reqBody.metric = chartCmd.metric
      if (chartCmd.scope) reqBody.scope = chartCmd.scope
      const res = await axios.post('/api/charts/generate', reqBody)
      setChartData(prev => ({ ...prev, [key]: res.data.chart }))
    } catch (e) {}
  }

  async function sendFeedback(msgIndex, rating) {
    const msg = messages[msgIndex]
    const note = feedbackDraft[msgIndex] || ''
    try {
      await axios.post('/api/llm/feedback', {
        session_id: SESSION_ID,
        message: msg.sourceMessage || '',
        response: msg.content,
        rating,
        note,
      })
      setMessages(prev => prev.map((m, i) => i === msgIndex ? { ...m, feedback: rating } : m))
      setFeedbackDraft(prev => ({ ...prev, [msgIndex]: '' }))
      await loadMemory()
    } catch (e) {}
  }

  const InlineChart = ({ chartCmd }) => {
    const key = JSON.stringify(chartCmd)
    const data = chartData[key]

    if (!data) return <div className="inline-insight muted">차트 데이터 로딩 중...</div>

    if (data.chart_type === 'health' || data.chart_type === 'bar') {
      const items = data.datasets?.[0]?.data || []
      const labels = data.labels || []
      return (
        <div className="inline-card">
          <div className="inline-title">{data.title}</div>
          {labels.map((label, i) => {
            const value = items[i] || 0
            const color = value >= 80 ? '#22c55e' : value >= 60 ? '#eab308' : '#ef4444'
            return (
              <div key={i} className="mini-bar-row">
                <div className="mini-bar-label"><span>{label.replace('\n', ' ')}</span><b style={{ color }}>{value}%</b></div>
                <div className="mini-bar"><div style={{ width: `${value}%`, background: color }} /></div>
              </div>
            )
          })}
        </div>
      )
    }

    if (data.chart_type === 'line') {
      const values = data.datasets?.[0]?.data || []
      const avg = values.length ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : 0
      const max = values.length ? Math.max(...values).toFixed(2) : 0
      const current = values.length ? values[values.length - 1]?.toFixed(2) : 0
      return (
        <div className="inline-card">
          <div className="inline-title">{data.title}</div>
          <div className="stat-strip">
            <div><b>{current}</b><span>현재값</span></div>
            <div><b>{avg}</b><span>평균</span></div>
            <div><b>{max}</b><span>최대</span></div>
          </div>
          {data.threshold && <p className="inline-footnote">임계값 {data.threshold} · 상세 차트는 차트 탭에서 확인</p>}
        </div>
      )
    }

    return <div className="inline-card"><div className="inline-title">{data.title}</div><p className="inline-footnote">차트 데이터가 준비되었습니다.</p></div>
  }

  const ReportLink = ({ reportCmd }) => (
    <div className="inline-card report-card">
      <div>
        <div className="inline-title">{reportCmd.type === 'daily' ? '일일' : reportCmd.type === 'weekly' ? '주간' : '월간'} 보고서 생성 완료</div>
        <p className="inline-footnote">보고서 탭에서 미리보기와 다운로드가 가능합니다.</p>
      </div>
      <a href="/reports" className="btn btn-primary btn-sm">보기</a>
    </div>
  )

  return (
    <div className="chat-shell">
      <section className="chat-main">
        <div className="chat-hero">
          <div>
            <div className="eyebrow">Conversational Learning LLM</div>
            <h1>자유롭게 대화하고, 로컬 메모리로 학습하는 AI</h1>
            <p>설비 데이터 분석, 업무 문안, 교육형 설명까지 하나의 대화 흐름에서 처리합니다.</p>
          </div>
          <div className="hero-controls">
            <label className="toggle-pill">
              <input type="checkbox" checked={learningEnabled} onChange={e => setLearningEnabled(e.target.checked)} />
              <span>학습 메모리 {learningEnabled ? 'ON' : 'OFF'}</span>
            </label>
          </div>
        </div>

        <div className="mode-grid">
          {MODES.map(item => (
            <button key={item.id} className={`mode-card ${mode === item.id ? 'active' : ''}`} onClick={() => setMode(item.id)}>
              <b>{item.label}</b>
              <span>{item.hint}</span>
            </button>
          ))}
        </div>

        <div className="messages-panel">
          {messages.map((msg, i) => (
            <div key={i} className={`message-row ${msg.role}`}>
              <div className="avatar">{msg.role === 'user' ? 'U' : 'AI'}</div>
              <div className="message-stack">
                <div className="message-bubble">
                  {msg.role === 'assistant' ? (
                    <div className="markdown-content"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                  ) : <span>{msg.content}</span>}
                </div>

                {msg.learned?.length > 0 && (
                  <div className="learned-strip">
                    {msg.learned.map((item, idx) => <span key={idx}>학습됨: {item.content}</span>)}
                  </div>
                )}

                {msg.charts?.map((chart, ci) => <InlineChart key={ci} chartCmd={chart} />)}
                {msg.reports?.map((report, ri) => <ReportLink key={ri} reportCmd={report} />)}

                {msg.role === 'assistant' && i > 0 && (
                  <div className="feedback-row">
                    <button onClick={() => sendFeedback(i, 'up')} className={msg.feedback === 'up' ? 'selected' : ''}>좋아요</button>
                    <button onClick={() => sendFeedback(i, 'down')} className={msg.feedback === 'down' ? 'selected' : ''}>수정 필요</button>
                    <input
                      value={feedbackDraft[i] || ''}
                      onChange={e => setFeedbackDraft(prev => ({ ...prev, [i]: e.target.value }))}
                      placeholder="정정/선호를 입력하면 학습됩니다"
                    />
                  </div>
                )}

                <div className="message-time">{msg.timestamp?.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="message-row assistant">
              <div className="avatar">AI</div>
              <div className="message-bubble typing"><span /> <span /> <span /> 분석 및 메모리 검색 중...</div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="quick-prompts">
          {QUICK_PROMPTS.map(prompt => (
            <button key={prompt} onClick={() => handleSend(prompt)} disabled={isLoading}>{prompt}</button>
          ))}
        </div>

        <div className="composer">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="자유롭게 질문하세요. 예: 앞으로 핵심 요약 먼저 보여줘 / EQ-001 상태를 팀장에게 보고할 문장으로 바꿔줘"
            rows={1}
          />
          <button onClick={() => handleSend()} disabled={!input.trim() || isLoading}>전송</button>
        </div>
      </section>

      <aside className="learning-panel">
        <div className="panel-card glow-card">
          <div className="eyebrow">Learning State</div>
          <h3>학습 메모리</h3>
          <p>{memory?.memory_count ?? 0}개의 선호/사실/정정이 저장됨</p>
          <button className="btn btn-secondary btn-sm" onClick={clearMemory}>메모리 초기화</button>
        </div>

        <div className="panel-card">
          <h3>반복 관심 주제</h3>
          <div className="topic-list">
            {(memory?.top_topics || []).length ? memory.top_topics.map(t => (
              <span key={t.topic}>{t.topic} <b>{t.count}</b></span>
            )) : <p className="empty-text">대화가 쌓이면 관심 설비와 주제가 표시됩니다.</p>}
          </div>
        </div>

        <div className="panel-card">
          <h3>저장된 메모리</h3>
          <div className="memory-list">
            {['preferences', 'facts', 'corrections'].flatMap(bucket => (memory?.[bucket] || []).map((item, idx) => ({ ...item, bucket, idx }))).slice(-8).reverse().map(item => (
              <div key={`${item.bucket}-${item.idx}`} className="memory-item">
                <b>{item.bucket === 'preferences' ? '선호' : item.bucket === 'facts' ? '사실' : '정정'}</b>
                <span>{item.content}</span>
              </div>
            ))}
            {!memory || ['preferences', 'facts', 'corrections'].every(bucket => !(memory?.[bucket] || []).length) ? (
              <p className="empty-text">"기억해:" 또는 피드백으로 메모리를 추가해보세요.</p>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  )
}
