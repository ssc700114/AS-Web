# Smart Factory AI System - 스마트 공장 AI 설비 관리 시스템

## 🏭 시스템 개요

로컬에서 완전히 운영되는 AI 기반 스마트 공장 설비 관리 시스템입니다.
**별도 인터넷 연결 없이** 로컬 LLM으로 자연어 대화 기반 설비 관리가 가능합니다.

## ✨ 주요 기능

| 기능 | 설명 |
|------|------|
| 🤖 **AI 채팅** | 자연어로 설비 상태 질문, 분석 요청, 보고서 생성 |
| 🔍 **데이터 분석** | 예측 보전, 이상 탐지, 통계 분석 |
| 📊 **자동 차트** | 트렌드, 건강도, 이상탐지, 게이지 차트 자동 생성 |
| 📋 **자동 보고서** | 일일/주간/월간 보고서 자동 생성 및 HTML 다운로드 |
| ⚙️ **설비 모니터링** | 8개 설비 실시간 건강도 모니터링 |
| 🔮 **예측 보전** | 선형회귀 기반 고장 예측 및 정비 시기 추천 |
| ⚠️ **이상 탐지** | Isolation Forest 알고리즘 기반 이상 패턴 감지 |

## 🚀 빠른 시작

### 1. 서버 시작
```bash
cd /home/user/webapp
chmod +x start.sh
./start.sh
```

### 2. 브라우저 접속
```
http://localhost:8000
```

### 3. AI 채팅 사용
- "전체 설비 현황 알려줘"
- "EQ-001 압축기 상태 분석해줘"
- "이상 감지된 설비 있어?"
- "일일 보고서 만들어줘"
- "온도 트렌드 차트 보여줘"

## 🦙 로컬 LLM 연결 (선택사항)

### Ollama 사용 (추천)
```bash
# 1. Ollama 설치
curl -fsSL https://ollama.ai/install.sh | sh

# 2. 모델 다운로드 (한국어 지원)
ollama pull llama3.1       # 8B - 범용 (8GB RAM 필요)
ollama pull gemma2         # 9B - 구글
ollama pull qwen2.5        # 7B - 알리바바 (한국어 우수)

# 3. Ollama 서버 실행
ollama serve

# 4. 웹에서 설정
# 설정 페이지 → Ollama 선택 → 모델명 입력 → 저장
```

### LM Studio 사용
1. https://lmstudio.ai 에서 다운로드
2. 원하는 모델 다운로드 (Llama, Mistral, Qwen 등)
3. Local Server 탭에서 서버 시작
4. 설정 페이지에서 LM Studio 선택 후 저장

## 📁 프로젝트 구조

```
webapp/
├── backend/
│   ├── main.py                     # FastAPI 앱 진입점
│   └── app/
│       ├── api/routes.py           # API 엔드포인트
│       ├── core/
│       │   ├── config.py           # 설정
│       │   └── database.py         # DB 모델
│       ├── services/
│       │   ├── llm_service.py      # LLM 통신 (Ollama/LM Studio/OpenAI)
│       │   ├── analysis_engine.py  # 데이터 분석 (예측보전, 이상탐지)
│       │   ├── chart_service.py    # 차트 생성
│       │   └── report_service.py   # 보고서 생성
│       └── data/
│           └── sample_generator.py # 샘플 데이터 생성
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.jsx       # 메인 대시보드
│       │   ├── ChatPage.jsx        # AI 채팅 인터페이스
│       │   ├── Equipment.jsx       # 설비 관리
│       │   ├── Analysis.jsx        # 데이터 분석
│       │   ├── Charts.jsx          # 차트 분석
│       │   ├── Reports.jsx         # 보고서
│       │   └── Settings.jsx        # 설정
│       └── components/
│           └── Sidebar.jsx         # 사이드바 네비게이션
├── data/
│   ├── samples/                    # 샘플 센서 데이터 (CSV)
│   └── reports/                    # 생성된 보고서 (HTML)
└── start.sh                        # 시작 스크립트
```

## 🔌 API 엔드포인트

| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/api/chat` | AI 채팅 |
| GET | `/api/equipment` | 설비 목록 |
| GET | `/api/analysis/summary` | 전체 요약 |
| GET | `/api/analysis/{id}/predict` | 예측 보전 |
| GET | `/api/analysis/{id}/anomaly` | 이상 탐지 |
| POST | `/api/charts/generate` | 차트 데이터 생성 |
| POST | `/api/reports/generate` | 보고서 생성 |
| GET | `/api/reports/download/{type}` | 보고서 다운로드 |
| POST | `/api/llm/config` | LLM 설정 변경 |

## ⚙️ 기술 스택

- **Backend**: Python 3.11, FastAPI, SQLite
- **AI/ML**: scikit-learn (Isolation Forest), scipy (Linear Regression)
- **Frontend**: React 18, Recharts, React Router
- **LLM**: Ollama / LM Studio / OpenAI (선택)
- **차트**: Recharts (Line, Bar, Scatter, Area, Radar)
- **보고서**: HTML/CSS 자동 생성
