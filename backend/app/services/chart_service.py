"""
Chart Generation Service - Generate chart configurations for frontend
"""
import json
import numpy as np
from typing import Dict, List, Optional
from app.services.analysis_engine import analysis_engine
from app.data.sample_generator import generate_equipment_data
from datetime import datetime


def generate_trend_chart(equipment_id: str, metric: str, hours: int = 24) -> Dict:
    """Generate trend chart data"""
    data = analysis_engine.get_chart_data(equipment_id, metric, hours)
    
    metric_labels = {
        'temperature': '온도 (°C)',
        'vibration': '진동 (mm/s)',
        'pressure': '압력 (bar)',
        'current': '전류 (A)',
        'voltage': '전압 (V)',
        'speed': '속도 (RPM)',
        'noise': '소음 (dB)',
        'humidity': '습도 (%)',
    }
    
    # Set threshold lines
    thresholds = {
        'temperature': 100,
        'vibration': 5.0,
        'current': 80,
        'pressure': 15,
        'noise': 85,
    }
    
    threshold = thresholds.get(metric)
    label = metric_labels.get(metric, metric)
    
    # Compute statistics
    values = data.get('values', [])
    avg_val = round(float(np.mean(values)), 2) if values else 0
    max_val = round(float(np.max(values)), 2) if values else 0
    
    # Color based on current vs threshold
    current = values[-1] if values else 0
    if threshold:
        ratio = current / threshold
        color = '#ef4444' if ratio > 0.9 else '#eab308' if ratio > 0.7 else '#3b82f6'
    else:
        color = '#3b82f6'
    
    return {
        "chart_type": "line",
        "title": f"{equipment_id} - {label} 트렌드",
        "labels": data.get('timestamps', []),
        "datasets": [
            {
                "label": label,
                "data": values,
                "borderColor": color,
                "backgroundColor": color + "20",
                "fill": True,
                "tension": 0.4,
                "pointRadius": 2,
            }
        ],
        "threshold": threshold,
        "stats": {
            "avg": avg_val,
            "max": max_val,
            "current": round(float(current), 2),
        },
        "metric": metric,
        "equipment_id": equipment_id,
    }


def generate_health_chart(scope: str = "all") -> Dict:
    """Generate equipment health score bar chart"""
    equipments = generate_equipment_data()
    
    labels = []
    health_scores = []
    colors = []
    
    for eq in equipments[:8]:
        pred = analysis_engine.predict_maintenance(eq["equipment_id"])
        health = pred.get('overall_health_score', 85)
        
        labels.append(f"{eq['name']}\n({eq['equipment_id']})")
        health_scores.append(round(health, 1))
        
        if health >= 80:
            colors.append('#22c55e')
        elif health >= 60:
            colors.append('#eab308')
        else:
            colors.append('#ef4444')
    
    return {
        "chart_type": "bar",
        "title": "설비별 건강도 현황",
        "labels": labels,
        "datasets": [
            {
                "label": "건강도 (%)",
                "data": health_scores,
                "backgroundColor": colors,
                "borderRadius": 6,
            }
        ],
        "yaxis_max": 100,
        "reference_line": 80,
    }


def generate_anomaly_chart(equipment_id: str) -> Dict:
    """Generate anomaly scatter chart"""
    df = analysis_engine.load_sensor_data(equipment_id)
    
    if df.empty:
        return {"chart_type": "scatter", "title": "이상 탐지", "datasets": []}
    
    from sklearn.ensemble import IsolationForest
    from sklearn.preprocessing import StandardScaler
    
    features = ['temperature', 'vibration']
    feature_df = df[features].dropna()
    
    if len(feature_df) < 50:
        return {"chart_type": "scatter", "title": "이상 탐지 (데이터 부족)", "datasets": []}
    
    try:
        scaler = StandardScaler()
        X = scaler.fit_transform(feature_df)
        clf = IsolationForest(contamination=0.05, random_state=42)
        preds = clf.fit_predict(X)
        
        # Sample 200 points max
        step = max(1, len(feature_df) // 200)
        
        normal_points = []
        anomaly_points = []
        
        for i in range(0, len(feature_df), step):
            row = feature_df.iloc[i]
            point = {"x": round(float(row['temperature']), 2), "y": round(float(row['vibration']), 3)}
            if preds[i] == 1:
                normal_points.append(point)
            else:
                anomaly_points.append(point)
        
        return {
            "chart_type": "scatter",
            "title": f"{equipment_id} 이상 탐지 (온도 vs 진동)",
            "datasets": [
                {
                    "label": f"정상 ({len(normal_points)}개)",
                    "data": normal_points,
                    "backgroundColor": "rgba(59, 130, 246, 0.5)",
                    "pointRadius": 4,
                },
                {
                    "label": f"이상 ({len(anomaly_points)}개)",
                    "data": anomaly_points,
                    "backgroundColor": "rgba(239, 68, 68, 0.8)",
                    "pointRadius": 6,
                }
            ],
            "x_label": "온도 (°C)",
            "y_label": "진동 (mm/s)",
        }
    except Exception as e:
        return {"chart_type": "scatter", "title": "이상 탐지 오류", "error": str(e), "datasets": []}


def generate_correlation_chart(equipment_id: str) -> Dict:
    """Generate correlation heatmap data"""
    df = analysis_engine.load_sensor_data(equipment_id)
    
    if df.empty:
        return {"chart_type": "heatmap", "title": "상관관계 분석", "data": []}
    
    metrics = ['temperature', 'vibration', 'pressure', 'current', 'noise']
    available = [m for m in metrics if m in df.columns]
    
    corr_matrix = df[available].corr().round(3)
    
    data = []
    labels = available
    matrix = []
    
    for i, row_label in enumerate(labels):
        row = []
        for j, col_label in enumerate(labels):
            val = corr_matrix.loc[row_label, col_label]
            row.append(round(float(val), 3))
        matrix.append(row)
    
    return {
        "chart_type": "heatmap",
        "title": f"{equipment_id} 센서 상관관계 분석",
        "labels": labels,
        "matrix": matrix,
    }


def generate_multi_metric_chart(equipment_id: str, metrics: List[str] = None, hours: int = 24) -> Dict:
    """Generate multi-metric comparison chart"""
    if metrics is None:
        metrics = ['temperature', 'vibration', 'current']
    
    colors = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#8b5cf6']
    datasets = []
    all_labels = []
    
    for i, metric in enumerate(metrics):
        data = analysis_engine.get_chart_data(equipment_id, metric, hours)
        if data.get('values'):
            if not all_labels:
                all_labels = data.get('timestamps', [])
            
            datasets.append({
                "label": metric.capitalize(),
                "data": data.get('values', []),
                "borderColor": colors[i % len(colors)],
                "backgroundColor": "transparent",
                "tension": 0.4,
                "yAxisID": f"y{i}",
            })
    
    return {
        "chart_type": "multi_line",
        "title": f"{equipment_id} 다중 지표 비교",
        "labels": all_labels,
        "datasets": datasets,
        "equipment_id": equipment_id,
    }


def generate_gauge_chart(equipment_id: str) -> Dict:
    """Generate gauge chart for current sensor values"""
    stats = analysis_engine.calculate_statistics(equipment_id)
    
    gauges = []
    thresholds = {'temperature': 100, 'vibration': 5.0, 'current': 80, 'pressure': 15, 'noise': 85}
    
    for metric, threshold in thresholds.items():
        if metric in stats:
            current = stats[metric].get('current', 0)
            ratio = (current / threshold * 100) if threshold else 0
            gauges.append({
                "metric": metric,
                "current": current,
                "threshold": threshold,
                "ratio": round(ratio, 1),
                "status": "critical" if ratio > 90 else "warning" if ratio > 70 else "normal",
            })
    
    return {
        "chart_type": "gauge",
        "title": f"{equipment_id} 현재 상태 게이지",
        "gauges": gauges,
    }
