"""
LLM Service - Local LLM Integration (Ollama, LM Studio, OpenAI compatible)
"""
import httpx
import json
from typing import List, Dict, Optional, AsyncGenerator
from app.core.config import settings
from app.services.analysis_engine import analysis_engine
from app.services.learning_memory import learning_memory
from app.data.sample_generator import generate_equipment_data
import re


SYSTEM_PROMPT = """당신은 스마트 공장의 AI 설비 관리 전문가입니다.
공장 설비의 센서 데이터를 분석하고, 예측 보전, 이상 탐지, 보고서 생성을 도와줍니다.

## 주요 기능:
1. **설비 상태 분석**: 실시간 센서 데이터 기반 설비 건강도 평가
2. **예측 보전**: 고장 예측 및 최적 정비 시기 제안
3. **이상 탐지**: 비정상 패턴 자동 감지 및 경보
4. **보고서 생성**: 일일/주간/월간 자동 보고서 작성
5. **차트 생성**: 다양한 시각화 차트 자동 생성

## 현재 관리 설비:
- EQ-001: 압축기 #1 (1공장 A구역)
- EQ-002: 펌프 #1 (1공장 B구역)  
- EQ-003: 모터 #1 (2공장 A구역)
- EQ-004: 컨베이어 #1 (2공장 B구역)
- EQ-005~008: 냉각기, 압축기#2, 펌프#2, 발전기

## 응답 지침:
- 한국어로 응답하세요
- 사용자의 표현을 존중하면서 자유로운 대화형 톤으로 응답하세요
- 설비/공장 질문은 수치 데이터와 근거를 포함해 구체적으로 분석하세요
- 일반 질문도 자연스럽게 답하되, 공장 운영에 도움이 되는 관점이 있으면 연결해 제안하세요
- 사용자가 "기억해", "앞으로", "정정"처럼 명시하면 학습 메모리에 반영될 수 있음을 간단히 알려주세요
- 필요시 차트나 보고서 생성을 제안하세요
- 안전과 효율을 우선으로 조언하세요

## 특수 명령 (응답에 포함할 수 있음):
- [CHART:trend:EQ-001:temperature] - 트렌드 차트 생성
- [CHART:health:all] - 전체 설비 건강도 차트
- [CHART:anomaly:EQ-001] - 이상 탐지 차트
- [REPORT:daily] - 일일 보고서 생성
- [REPORT:weekly] - 주간 보고서 생성
"""


class LLMService:
    def __init__(self):
        self.provider = settings.LLM_PROVIDER
        self.session_contexts = {}
    
    def _build_context_from_analysis(self, query: str) -> str:
        """Build context from data analysis based on query"""
        context_parts = []
        
        equipment_ids = re.findall(r'EQ-\d{3}', query.upper())
        
        # Common keywords
        keywords_equipment = any(k in query for k in ['설비', '장비', '전체', '모든', '현황'])
        keywords_analysis = any(k in query for k in ['분석', '상태', '건강', '점검'])
        keywords_predict = any(k in query for k in ['예측', '정비', '보전', '언제', '고장'])
        keywords_anomaly = any(k in query for k in ['이상', '경보', '알람', '비정상'])
        keywords_report = any(k in query for k in ['보고서', '리포트', '요약'])
        
        if not equipment_ids and (keywords_equipment or keywords_analysis):
            equipment_ids = ['EQ-001', 'EQ-002', 'EQ-003', 'EQ-004']
        
        for eq_id in equipment_ids[:2]:  # Limit to avoid too long context
            try:
                if keywords_predict:
                    pred = analysis_engine.predict_maintenance(eq_id)
                    context_parts.append(f"\n[{eq_id} 예측 분석]\n{json.dumps(pred, ensure_ascii=False, indent=2)}")
                elif keywords_anomaly:
                    anomaly = analysis_engine.detect_anomalies(eq_id)
                    context_parts.append(f"\n[{eq_id} 이상 탐지]\n{json.dumps(anomaly, ensure_ascii=False, indent=2)}")
                elif keywords_analysis or keywords_equipment:
                    stats = analysis_engine.calculate_statistics(eq_id)
                    context_parts.append(f"\n[{eq_id} 통계]\n{json.dumps(stats, ensure_ascii=False, indent=2)}")
            except Exception as e:
                context_parts.append(f"\n[{eq_id} 데이터 로드 오류: {e}]")
        
        if keywords_report:
            try:
                report = analysis_engine.generate_report_data("daily")
                context_parts.append(f"\n[보고서 데이터]\n{json.dumps(report['summary'], ensure_ascii=False, indent=2)}")
            except:
                pass
        
        return "\n".join(context_parts)
    
    async def chat_ollama(self, messages: List[Dict]) -> str:
        """Chat with Ollama"""
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{settings.OLLAMA_BASE_URL}/api/chat",
                json={
                    "model": settings.OLLAMA_MODEL,
                    "messages": messages,
                    "stream": False
                }
            )
            data = response.json()
            return data.get("message", {}).get("content", "응답을 받지 못했습니다.")
    
    async def chat_lmstudio(self, messages: List[Dict]) -> str:
        """Chat with LM Studio"""
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"{settings.LM_STUDIO_URL}/chat/completions",
                json={
                    "model": "local-model",
                    "messages": messages,
                    "temperature": 0.7,
                    "max_tokens": 2048,
                }
            )
            data = response.json()
            return data["choices"][0]["message"]["content"]
    
    async def chat_openai(self, messages: List[Dict]) -> str:
        """Chat with OpenAI API"""
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                json={
                    "model": settings.OPENAI_MODEL,
                    "messages": messages,
                    "temperature": 0.7,
                    "max_tokens": 2048,
                }
            )
            data = response.json()
            return data["choices"][0]["message"]["content"]
    
    async def chat_mock(self, messages: List[Dict], context: str = "", mode: str = "adaptive", learned: List[Dict] = None) -> str:
        """Mock LLM response for demo (when no LLM server available)"""
        last_msg = messages[-1]["content"] if messages else ""
        query = last_msg.lower()
        learned = learned or []
        learning_note = ""
        if learned:
            learned_text = ", ".join([f"{item['content']}" for item in learned[:3]])
            learning_note = f"\n\n🧠 **학습 완료**: {learned_text}\n다음 대화부터 이 내용을 반영하겠습니다."
        
        # Extract any real data
        try:
            if any(k in query for k in ['eq-001', '압축기']):
                pred = analysis_engine.predict_maintenance('EQ-001')
                health = pred.get('overall_health_score', 85)
                rec = pred.get('recommendation', '')
                return f"""**EQ-001 압축기 #1 분석 결과**

📊 **건강도 점수**: {health:.0f}/100

{rec}

**센서 현황:**
- 온도: {pred.get('metrics', {}).get('temperature', {}).get('current', 75):.1f}°C (기준: 100°C)
- 진동: {pred.get('metrics', {}).get('vibration', {}).get('current', 2.5):.2f} mm/s (기준: 5.0 mm/s)
- 전류: {pred.get('metrics', {}).get('current', {}).get('current', 52):.1f}A (기준: 80A)

**트렌드 분석**: 온도가 시간당 약 {pred.get('metrics', {}).get('temperature', {}).get('slope_per_hour', 0.1):.2f}°C씩 증가 추세

> 💡 트렌드 차트를 보려면 상단 차트 메뉴를 이용하세요.

[CHART:trend:EQ-001:temperature]{learning_note}"""
            
            elif any(k in query for k in ['전체', '모든 설비', '현황', '요약']):
                report = analysis_engine.generate_report_data("daily")
                summary = report.get('summary', {})
                details = report.get('equipment_details', [])
                detail_text = "\n".join([
                    f"- **{d['name']}** ({d['equipment_id']}): 건강도 {d['health_score']:.0f}% / {d['recommendation']}"
                    for d in details
                ])
                return f"""**전체 설비 현황 보고**

📈 **전체 평균 건강도**: {summary.get('average_health_score', 0):.1f}%
🔴 긴급 정비 필요: {summary.get('critical_count', 0)}대
🟡 예방 정비 권장: {summary.get('warning_count', 0)}대
🟢 정상 운전: {summary.get('normal_count', 0)}대

**설비별 상태:**
{detail_text}

[CHART:health:all]
[REPORT:daily]{learning_note}"""

            elif any(k in query for k in ['이상', '알람', '경보', 'anomaly']):
                results = []
                for eq_id in ['EQ-001', 'EQ-002', 'EQ-003', 'EQ-004']:
                    anomaly = analysis_engine.detect_anomalies(eq_id)
                    if anomaly.get('anomaly_count', 0) > 0:
                        results.append(f"- **{eq_id}**: 이상 {anomaly['anomaly_count']}건 감지 (비율: {anomaly['anomaly_rate']:.1f}%)")
                
                if results:
                    return f"""**이상 탐지 분석 결과**

⚠️ 다음 설비에서 이상 패턴이 감지되었습니다:

{chr(10).join(results)}

Isolation Forest 알고리즘으로 분석한 결과입니다.
상세 이상 패턴은 차트 탭에서 확인하세요.

[CHART:anomaly:EQ-001]"""
                else:
                    return "**이상 탐지 결과**: 현재 모든 설비가 정상 범위 내에서 운전 중입니다. ✅"

            elif any(k in query for k in ['보고서', '리포트', '일일', '주간']):
                report = analysis_engine.generate_report_data("daily")
                return f"""**자동 보고서 생성**

📄 일일 설비 운영 보고서를 생성했습니다.

**주요 내용:**
- 분석 대상: {report['summary']['analyzed_equipment']}대
- 평균 건강도: {report['summary']['average_health_score']:.1f}%
- 조치 필요: {report['summary']['critical_count'] + report['summary']['warning_count']}대

**권고사항:**
{chr(10).join(report.get('recommendations', []))}

[REPORT:daily]

> 📥 보고서 다운로드 버튼을 눌러 PDF로 저장하세요."""

            elif any(k in query for k in ['차트', '그래프', '시각화']):
                return """**차트 생성 안내**

다음과 같은 차트를 생성할 수 있습니다:

1. 📈 **트렌드 차트** - 시간별 센서값 변화
2. 🌡️ **온도 분포** - 설비별 온도 비교
3. 📊 **건강도 현황** - 전체 설비 건강도 바 차트
4. 🔍 **이상 감지 산점도** - 이상 데이터 시각화
5. 🔄 **상관관계 분석** - 센서간 상관관계

원하는 설비와 지표를 말씀해주세요!
예: "EQ-001 온도 트렌드 차트 보여줘"

[CHART:health:all]"""

            else:
                tone = "창의적으로 브레인스토밍해도 좋아요." if mode == "creative" else "맥락을 기억하면서 자연스럽게 이어갈게요."
                return f"""좋아요. 저는 이제 정해진 명령형 챗봇이 아니라 **자유 대화 + 공장 데이터 분석 + 학습 메모리**를 함께 쓰는 어시스턴트로 동작합니다.

{tone}

가능한 방식:
- 그냥 편하게 질문하기: "요즘 알람이 많은 이유가 뭘까?"
- 업무형 요청: "정비팀장에게 보낼 요약문 만들어줘"
- 학습시키기: "앞으로 답변은 3줄 요약 먼저 해줘", "기억해: 야간조는 EQ-002를 우선 점검"
- 데이터 분석: "EQ-001 진동과 온도 관계를 설명해줘"

현재 질문도 자유롭게 이어서 말씀해 주세요.{learning_note}"""
        except Exception as e:
            return f"분석 중 오류가 발생했습니다: {str(e)}\n\n기본 응답: 설비 관리 AI가 준비되었습니다. 구체적인 질문을 해주세요."
    
    async def chat(self, message: str, session_id: str = "default", history: List[Dict] = None, mode: str = "adaptive", learning_enabled: bool = True) -> Dict:
        """Main chat function"""
        if history is None:
            history = []
        
        # Build context from data analysis and adaptive local memory
        context = self._build_context_from_analysis(message)
        learned = learning_memory.learn_from_interaction(session_id, message) if learning_enabled else []
        memory_context = learning_memory.build_prompt_context(session_id, message) if learning_enabled else ""
        memory_snapshot = learning_memory.get_relevant_context(session_id, message) if learning_enabled else {"memories": [], "top_topics": [], "memory_count": 0}
        
        mode_guidance = {
            "adaptive": "대화 맥락과 학습 메모리를 반영해 자연스럽게 답하세요.",
            "analyst": "근거, 수치, 리스크, 다음 조치를 우선으로 구조화해 답하세요.",
            "creative": "현장 개선 아이디어, 커뮤니케이션 문안, 대안 제시를 자유롭게 확장하세요.",
            "trainer": "사용자가 배울 수 있도록 단계별 설명, 예시, 확인 질문을 포함하세요.",
        }.get(mode, "대화 맥락과 학습 메모리를 반영해 자연스럽게 답하세요.")
        
        # Build messages
        system_content = f"{SYSTEM_PROMPT}\n\n## 현재 대화 모드\n{mode}: {mode_guidance}"
        if memory_context:
            system_content += f"\n\n{memory_context}"
        if context:
            system_content += f"\n\n## 현재 데이터 컨텍스트:\n{context}"
        
        messages = [{"role": "system", "content": system_content}]
        messages.extend(history[-14:])  # More context for freer conversation
        messages.append({"role": "user", "content": message})
        
        # Call appropriate LLM
        try:
            if self.provider == "ollama":
                response = await self.chat_ollama(messages)
            elif self.provider == "lmstudio":
                response = await self.chat_lmstudio(messages)
            elif self.provider == "openai":
                response = await self.chat_openai(messages)
            else:  # mock
                response = await self.chat_mock(messages, context, mode, learned)
        except Exception as e:
            response = await self.chat_mock(messages, context, mode, learned)
        
        # Parse special commands from response
        charts = self._parse_chart_commands(response)
        reports = self._parse_report_commands(response)
        
        # Clean response (remove command tags)
        clean_response = re.sub(r'\[CHART:[^\]]+\]', '', response).strip()
        clean_response = re.sub(r'\[REPORT:[^\]]+\]', '', clean_response).strip()
        
        return {
            "response": clean_response,
            "charts": charts,
            "reports": reports,
            "session_id": session_id,
            "mode": mode,
            "learned": learned,
            "memory": memory_snapshot,
        }
    
    def _parse_chart_commands(self, text: str) -> List[Dict]:
        """Parse chart commands from LLM response"""
        charts = []
        pattern = r'\[CHART:([^\]]+)\]'
        matches = re.findall(pattern, text)
        
        for match in matches:
            parts = match.split(':')
            if len(parts) >= 2:
                chart_type = parts[0]
                if chart_type == "trend" and len(parts) >= 4:
                    charts.append({
                        "type": "trend",
                        "equipment_id": parts[1],
                        "metric": parts[2],
                    })
                elif chart_type == "health":
                    charts.append({"type": "health", "scope": parts[1]})
                elif chart_type == "anomaly" and len(parts) >= 2:
                    charts.append({"type": "anomaly", "equipment_id": parts[1]})
        
        return charts
    
    def _parse_report_commands(self, text: str) -> List[Dict]:
        """Parse report commands from LLM response"""
        reports = []
        pattern = r'\[REPORT:([^\]]+)\]'
        matches = re.findall(pattern, text)
        for match in matches:
            reports.append({"type": match})
        return reports


# Global instance
llm_service = LLMService()
