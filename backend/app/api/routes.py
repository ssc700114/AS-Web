"""
Main API Router
"""
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Depends
from fastapi.responses import HTMLResponse, FileResponse
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
import json
from datetime import datetime
import asyncio

from app.core.database import get_db, ChatHistory, Alert, Equipment, SensorData
from app.services.llm_service import llm_service
from app.services.learning_memory import learning_memory
from app.services.analysis_engine import analysis_engine
from app.services.chart_service import (
    generate_trend_chart, generate_health_chart, generate_anomaly_chart,
    generate_correlation_chart, generate_multi_metric_chart, generate_gauge_chart
)
from app.services.report_service import generate_report
from app.data.sample_generator import generate_equipment_data

router = APIRouter()


# ============ Models ============
class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"
    history: List[Dict] = []
    mode: str = "adaptive"  # adaptive, analyst, creative, trainer
    learning_enabled: bool = True


class FeedbackRequest(BaseModel):
    session_id: str = "default"
    message: str
    response: str
    rating: str  # up, down
    note: Optional[str] = ""


class ChartRequest(BaseModel):
    chart_type: str  # trend, health, anomaly, correlation, multi, gauge
    equipment_id: Optional[str] = "EQ-001"
    metric: Optional[str] = "temperature"
    metrics: Optional[List[str]] = None
    hours: Optional[int] = 24
    scope: Optional[str] = "all"


class LLMConfigRequest(BaseModel):
    provider: str  # ollama, lmstudio, openai, mock
    base_url: Optional[str] = None
    model: Optional[str] = None
    api_key: Optional[str] = None


# ============ Chat API ============
@router.post("/chat")
async def chat(request: ChatRequest):
    """Chat with the AI assistant"""
    result = await llm_service.chat(
        message=request.message,
        session_id=request.session_id,
        history=request.history,
        mode=request.mode,
        learning_enabled=request.learning_enabled,
    )
    return result


@router.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    """WebSocket chat endpoint"""
    await websocket.accept()
    history = []
    
    try:
        while True:
            data = await websocket.receive_text()
            msg_data = json.loads(data)
            message = msg_data.get("message", "")
            session_id = msg_data.get("session_id", "ws_session")
            
            # Send thinking indicator
            await websocket.send_json({"type": "thinking", "status": "processing"})
            
            result = await llm_service.chat(
                message,
                session_id,
                history,
                mode=msg_data.get("mode", "adaptive"),
                learning_enabled=msg_data.get("learning_enabled", True),
            )
            
            # Update history
            history.append({"role": "user", "content": message})
            history.append({"role": "assistant", "content": result["response"]})
            
            await websocket.send_json({
                "type": "response",
                "data": result
            })
    except WebSocketDisconnect:
        pass


@router.get("/llm/memory/{session_id}")
async def get_learning_memory(session_id: str):
    """Return learned local memory for a chat session."""
    return {"success": True, "session_id": session_id, "memory": learning_memory.export_session(session_id)}


@router.delete("/llm/memory/{session_id}")
async def clear_learning_memory(session_id: str):
    """Clear learned local memory for a chat session."""
    learning_memory.clear_session(session_id)
    return {"success": True, "session_id": session_id, "message": "학습 메모리를 초기화했습니다."}


@router.post("/llm/feedback")
async def save_feedback(request: FeedbackRequest):
    """Save response feedback and optional correction note."""
    item = learning_memory.add_feedback(
        request.session_id,
        request.message,
        request.response,
        request.rating,
        request.note or "",
    )
    return {"success": True, "feedback": item}


# ============ Equipment API ============
@router.get("/equipment")
async def get_equipment_list():
    """Get all equipment"""
    equipments = generate_equipment_data()
    
    # Add current status
    result = []
    for eq in equipments:
        pred = analysis_engine.predict_maintenance(eq["equipment_id"])
        health = pred.get('overall_health_score', 85)
        priority = pred.get('priority', 'normal')
        
        result.append({
            **eq,
            "health_score": round(health, 1),
            "status": priority,
            "recommendation": pred.get('recommendation', ''),
        })
    
    return {"equipment": result, "total": len(result)}


@router.get("/equipment/{equipment_id}")
async def get_equipment_detail(equipment_id: str):
    """Get detailed equipment analysis"""
    summary = analysis_engine.get_equipment_summary(equipment_id)
    return summary


@router.get("/equipment/{equipment_id}/sensor-data")
async def get_sensor_data(equipment_id: str, hours: int = 24, metric: str = "temperature"):
    """Get sensor data for charting"""
    data = analysis_engine.get_chart_data(equipment_id, metric, hours)
    return data


# ============ Analysis API ============
@router.get("/analysis/summary")
async def get_analysis_summary():
    """Get overall factory analysis summary"""
    equipments = generate_equipment_data()
    
    total_health = 0
    critical = 0
    warning = 0
    normal = 0
    alerts = []
    
    for eq in equipments[:4]:
        pred = analysis_engine.predict_maintenance(eq["equipment_id"])
        health = pred.get('overall_health_score', 85)
        total_health += health
        priority = pred.get('priority', 'normal')
        
        if priority == 'critical':
            critical += 1
            alerts.append({
                "equipment_id": eq["equipment_id"],
                "name": eq["name"],
                "severity": "critical",
                "message": pred.get('recommendation', ''),
            })
        elif priority == 'warning':
            warning += 1
            alerts.append({
                "equipment_id": eq["equipment_id"],
                "name": eq["name"],
                "severity": "warning",
                "message": pred.get('recommendation', ''),
            })
        else:
            normal += 1
    
    return {
        "total_equipment": len(equipments),
        "average_health": round(total_health / 4, 1),
        "critical": critical,
        "warning": warning,
        "normal": normal + (len(equipments) - 4),
        "alerts": alerts,
        "timestamp": datetime.now().isoformat(),
    }


@router.get("/analysis/{equipment_id}/predict")
async def predict_maintenance(equipment_id: str):
    """Predict maintenance for specific equipment"""
    return analysis_engine.predict_maintenance(equipment_id)


@router.get("/analysis/{equipment_id}/anomaly")
async def detect_anomaly(equipment_id: str):
    """Detect anomalies for specific equipment"""
    return analysis_engine.detect_anomalies(equipment_id)


@router.get("/analysis/{equipment_id}/statistics")
async def get_statistics(equipment_id: str):
    """Get statistics for specific equipment"""
    return analysis_engine.calculate_statistics(equipment_id)


# ============ Chart API ============
@router.post("/charts/generate")
async def generate_chart(request: ChartRequest):
    """Generate chart data"""
    try:
        if request.chart_type == "trend":
            chart_data = generate_trend_chart(
                request.equipment_id, request.metric, request.hours
            )
        elif request.chart_type == "health":
            chart_data = generate_health_chart(request.scope)
        elif request.chart_type == "anomaly":
            chart_data = generate_anomaly_chart(request.equipment_id)
        elif request.chart_type == "correlation":
            chart_data = generate_correlation_chart(request.equipment_id)
        elif request.chart_type == "multi":
            chart_data = generate_multi_metric_chart(
                request.equipment_id,
                request.metrics or ['temperature', 'vibration', 'current'],
                request.hours
            )
        elif request.chart_type == "gauge":
            chart_data = generate_gauge_chart(request.equipment_id)
        else:
            raise HTTPException(status_code=400, detail=f"Unknown chart type: {request.chart_type}")
        
        return {"success": True, "chart": chart_data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/charts/trend/{equipment_id}/{metric}")
async def get_trend_chart(equipment_id: str, metric: str, hours: int = 24):
    """Get trend chart data"""
    return generate_trend_chart(equipment_id, metric, hours)


@router.get("/charts/health")
async def get_health_chart():
    """Get health overview chart"""
    return generate_health_chart()


@router.get("/charts/gauge/{equipment_id}")
async def get_gauge_chart(equipment_id: str):
    """Get gauge chart for equipment"""
    return generate_gauge_chart(equipment_id)


# ============ Report API ============
@router.post("/reports/generate")
async def create_report(report_type: str = "daily"):
    """Generate a report"""
    result = await generate_report(report_type)
    return {
        "success": True,
        "filename": result["filename"],
        "data": result["data"],
    }


@router.get("/reports/preview/{report_type}")
async def preview_report(report_type: str = "daily"):
    """Preview report as HTML"""
    result = await generate_report(report_type)
    return HTMLResponse(content=result["html_content"])


@router.get("/reports/download/{report_type}")
async def download_report(report_type: str = "daily"):
    """Download report as HTML file"""
    result = await generate_report(report_type)
    return FileResponse(
        path=result["html_path"],
        filename=f"factory_report_{report_type}_{datetime.now().strftime('%Y%m%d')}.html",
        media_type="text/html"
    )


# ============ LLM Config API ============
@router.post("/llm/config")
async def configure_llm(config: LLMConfigRequest):
    """Configure LLM provider"""
    from app.core.config import settings
    
    llm_service.provider = config.provider
    
    if config.base_url:
        if config.provider == "ollama":
            settings.OLLAMA_BASE_URL = config.base_url
        elif config.provider == "lmstudio":
            settings.LM_STUDIO_URL = config.base_url
    
    if config.model:
        if config.provider == "ollama":
            settings.OLLAMA_MODEL = config.model
        elif config.provider == "openai":
            settings.OPENAI_MODEL = config.model
    
    if config.api_key and config.provider == "openai":
        settings.OPENAI_API_KEY = config.api_key
    
    # Test connection
    try:
        if config.provider == "ollama":
            import httpx
            async with httpx.AsyncClient(timeout=5) as client:
                resp = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
                models = resp.json().get("models", [])
                return {"success": True, "provider": config.provider, "available_models": [m["name"] for m in models]}
        elif config.provider == "mock":
            return {"success": True, "provider": "mock", "message": "Mock LLM 활성화됨"}
    except Exception as e:
        return {"success": False, "provider": config.provider, "error": str(e)}
    
    return {"success": True, "provider": config.provider}


@router.get("/llm/status")
async def get_llm_status():
    """Get current LLM status"""
    status = {
        "provider": llm_service.provider,
        "model": None,
        "connected": False,
    }
    
    try:
        if llm_service.provider == "ollama":
            import httpx
            from app.core.config import settings
            async with httpx.AsyncClient(timeout=3) as client:
                resp = await client.get(f"{settings.OLLAMA_BASE_URL}/api/tags")
                models = resp.json().get("models", [])
                status["connected"] = True
                status["model"] = settings.OLLAMA_MODEL
                status["available_models"] = [m["name"] for m in models]
        elif llm_service.provider == "mock":
            status["connected"] = True
            status["model"] = "Mock AI (Demo)"
    except:
        pass
    
    return status


@router.get("/health")
async def health_check():
    """API health check"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0",
    }
