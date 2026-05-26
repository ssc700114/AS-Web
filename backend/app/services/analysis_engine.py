"""
Data Analysis Engine - Predictive Maintenance, Anomaly Detection, Statistics
"""
import pandas as pd
import numpy as np
from scipy import stats
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any
import json
import os
from pathlib import Path


class DataAnalysisEngine:
    def __init__(self, data_dir: str = "./data/samples"):
        self.data_dir = data_dir
        self.scaler = StandardScaler()
        self.anomaly_detector = IsolationForest(contamination=0.05, random_state=42)
        self._cache = {}
    
    def load_sensor_data(self, equipment_id: str, hours: int = 168) -> pd.DataFrame:
        """Load sensor data for specific equipment"""
        cache_key = f"{equipment_id}_{hours}"
        if cache_key in self._cache:
            return self._cache[cache_key]
        
        csv_path = os.path.join(self.data_dir, f"sensor_{equipment_id}.csv")
        if not os.path.exists(csv_path):
            # Generate demo data on the fly
            from app.data.sample_generator import generate_sensor_time_series
            records = generate_sensor_time_series(equipment_id, days=7)
            df = pd.DataFrame(records)
        else:
            df = pd.read_csv(csv_path)
        
        df['timestamp'] = pd.to_datetime(df['timestamp'])
        df = df.sort_values('timestamp')
        
        # Filter to recent data
        cutoff = datetime.now() - timedelta(hours=hours)
        df = df[df['timestamp'] >= cutoff].reset_index(drop=True)
        
        self._cache[cache_key] = df
        return df
    
    def calculate_statistics(self, equipment_id: str) -> Dict:
        """Calculate comprehensive statistics for equipment"""
        df = self.load_sensor_data(equipment_id)
        if df.empty:
            return {}
        
        numeric_cols = ['temperature', 'vibration', 'pressure', 'current', 'voltage', 'speed', 'noise']
        stats_result = {}
        
        for col in numeric_cols:
            if col in df.columns:
                series = df[col].dropna()
                stats_result[col] = {
                    "mean": round(float(series.mean()), 3),
                    "std": round(float(series.std()), 3),
                    "min": round(float(series.min()), 3),
                    "max": round(float(series.max()), 3),
                    "current": round(float(series.iloc[-1]), 3) if len(series) > 0 else None,
                    "trend": self._calculate_trend(series),
                }
        
        return stats_result
    
    def _calculate_trend(self, series: pd.Series) -> str:
        """Calculate trend direction"""
        if len(series) < 10:
            return "stable"
        
        recent = series.tail(20)
        older = series.head(20)
        
        diff = recent.mean() - older.mean()
        pct_change = diff / (older.mean() + 1e-10)
        
        if pct_change > 0.05:
            return "increasing"
        elif pct_change < -0.05:
            return "decreasing"
        else:
            return "stable"
    
    def detect_anomalies(self, equipment_id: str) -> Dict:
        """Detect anomalies using Isolation Forest"""
        df = self.load_sensor_data(equipment_id)
        if df.empty or len(df) < 50:
            return {"anomaly_count": 0, "anomaly_rate": 0, "anomalies": []}
        
        features = ['temperature', 'vibration', 'pressure', 'current']
        feature_df = df[features].dropna()
        
        if len(feature_df) < 50:
            return {"anomaly_count": 0, "anomaly_rate": 0, "anomalies": []}
        
        try:
            X = self.scaler.fit_transform(feature_df)
            predictions = self.anomaly_detector.fit_predict(X)
            scores = self.anomaly_detector.score_samples(X)
            
            anomaly_mask = predictions == -1
            anomaly_count = int(anomaly_mask.sum())
            anomaly_rate = round(anomaly_count / len(feature_df) * 100, 2)
            
            # Get top anomalies
            anomaly_indices = np.where(anomaly_mask)[0]
            anomaly_scores = scores[anomaly_mask]
            top_idx = anomaly_indices[np.argsort(anomaly_scores)[:5]]
            
            anomalies = []
            for idx in top_idx:
                if idx < len(df):
                    row = df.iloc[idx]
                    anomalies.append({
                        "timestamp": str(row['timestamp']),
                        "temperature": float(row['temperature']),
                        "vibration": float(row['vibration']),
                        "score": float(scores[idx])
                    })
            
            return {
                "anomaly_count": anomaly_count,
                "anomaly_rate": anomaly_rate,
                "anomalies": anomalies,
                "status": "critical" if anomaly_rate > 10 else "warning" if anomaly_rate > 5 else "normal"
            }
        except Exception as e:
            return {"anomaly_count": 0, "anomaly_rate": 0, "anomalies": [], "error": str(e)}
    
    def predict_maintenance(self, equipment_id: str) -> Dict:
        """Predict when maintenance will be needed"""
        df = self.load_sensor_data(equipment_id)
        if df.empty:
            return {}
        
        # Analyze degradation trend using temperature and vibration
        predictions = {}
        
        for metric, threshold, unit in [
            ('temperature', 100, '°C'),
            ('vibration', 5.0, 'mm/s'),
            ('current', 80, 'A'),
        ]:
            if metric not in df.columns:
                continue
            
            series = df[metric].dropna()
            if len(series) < 20:
                continue
            
            # Linear regression on recent data
            x = np.arange(len(series))
            slope, intercept, r_value, p_value, std_err = stats.linregress(x, series)
            
            current_val = float(series.iloc[-1])
            trend_pct = (slope * len(series)) / (series.mean() + 1e-10)
            
            # Estimate time to threshold
            if slope > 0 and current_val < threshold:
                steps_to_threshold = (threshold - current_val) / (slope + 1e-10)
                # Each step = 10 minutes
                days_to_threshold = steps_to_threshold * 10 / (60 * 24)
                days_to_threshold = min(days_to_threshold, 365)
            else:
                days_to_threshold = None
            
            predictions[metric] = {
                "current": round(current_val, 2),
                "threshold": threshold,
                "unit": unit,
                "trend": "increasing" if slope > 0 else "decreasing" if slope < 0 else "stable",
                "slope_per_hour": round(slope * 6, 4),
                "days_to_threshold": round(days_to_threshold, 1) if days_to_threshold else None,
                "health_score": max(0, min(100, 100 - (current_val / threshold * 100))),
                "r_squared": round(r_value ** 2, 3),
            }
        
        # Overall health score
        health_scores = [p["health_score"] for p in predictions.values() if "health_score" in p]
        overall_health = round(np.mean(health_scores), 1) if health_scores else 85
        
        # Maintenance recommendation
        min_days = min(
            [p["days_to_threshold"] for p in predictions.values() if p.get("days_to_threshold")],
            default=None
        )
        
        if min_days is not None and min_days < 7:
            recommendation = f"🔴 긴급 정비 필요 (약 {int(min_days)}일 이내)"
            priority = "critical"
        elif min_days is not None and min_days < 30:
            recommendation = f"🟡 예방 정비 권장 (약 {int(min_days)}일 이내)"
            priority = "warning"
        else:
            recommendation = "🟢 정상 운전 중. 정기 점검 유지"
            priority = "normal"
        
        return {
            "equipment_id": equipment_id,
            "overall_health_score": overall_health,
            "recommendation": recommendation,
            "priority": priority,
            "next_maintenance_days": min_days,
            "metrics": predictions,
            "analyzed_at": datetime.now().isoformat()
        }
    
    def get_equipment_summary(self, equipment_id: str) -> Dict:
        """Get comprehensive equipment summary"""
        stats = self.calculate_statistics(equipment_id)
        anomalies = self.detect_anomalies(equipment_id)
        prediction = self.predict_maintenance(equipment_id)
        
        return {
            "equipment_id": equipment_id,
            "statistics": stats,
            "anomaly_detection": anomalies,
            "predictive_maintenance": prediction,
            "generated_at": datetime.now().isoformat()
        }
    
    def get_chart_data(self, equipment_id: str, metric: str, hours: int = 24) -> Dict:
        """Get data formatted for chart rendering"""
        df = self.load_sensor_data(equipment_id, hours=hours)
        if df.empty:
            return {"timestamps": [], "values": [], "metric": metric}
        
        if metric not in df.columns:
            return {"timestamps": [], "values": [], "metric": metric}
        
        # Resample to reduce data points
        df_indexed = df.set_index('timestamp')
        freq = '1H' if hours > 48 else '10T'
        df_resampled = df_indexed[metric].resample(freq).mean().dropna()
        
        return {
            "timestamps": [t.isoformat() for t in df_resampled.index],
            "values": [round(v, 3) for v in df_resampled.values],
            "metric": metric,
            "equipment_id": equipment_id,
        }
    
    def compare_equipment(self, equipment_ids: List[str], metric: str) -> Dict:
        """Compare multiple equipment on a specific metric"""
        result = {"metric": metric, "equipment": {}}
        
        for eq_id in equipment_ids:
            df = self.load_sensor_data(eq_id, hours=24)
            if not df.empty and metric in df.columns:
                series = df[metric].dropna()
                result["equipment"][eq_id] = {
                    "mean": round(float(series.mean()), 2),
                    "max": round(float(series.max()), 2),
                    "current": round(float(series.iloc[-1]), 2),
                    "trend": self._calculate_trend(series)
                }
        
        return result
    
    def generate_report_data(self, report_type: str = "daily") -> Dict:
        """Generate data for automated report"""
        from app.data.sample_generator import generate_equipment_data
        
        equipments = generate_equipment_data()
        
        report = {
            "title": f"{'일일' if report_type == 'daily' else '주간' if report_type == 'weekly' else '월간'} 설비 운영 보고서",
            "generated_at": datetime.now().isoformat(),
            "report_type": report_type,
            "summary": {},
            "equipment_details": [],
            "alerts": [],
            "recommendations": []
        }
        
        total_health = 0
        critical_count = 0
        warning_count = 0
        
        for eq in equipments[:4]:  # First 4 for demo
            summary = self.get_equipment_summary(eq["equipment_id"])
            pred = summary.get("predictive_maintenance", {})
            anomaly = summary.get("anomaly_detection", {})
            
            health = pred.get("overall_health_score", 85)
            total_health += health
            
            priority = pred.get("priority", "normal")
            if priority == "critical":
                critical_count += 1
            elif priority == "warning":
                warning_count += 1
            
            report["equipment_details"].append({
                "equipment_id": eq["equipment_id"],
                "name": eq["name"],
                "location": eq["location"],
                "health_score": health,
                "priority": priority,
                "recommendation": pred.get("recommendation", ""),
                "anomaly_rate": anomaly.get("anomaly_rate", 0),
                "anomaly_count": anomaly.get("anomaly_count", 0),
            })
        
        avg_health = total_health / len(equipments[:4]) if equipments[:4] else 0
        
        report["summary"] = {
            "total_equipment": len(equipments),
            "analyzed_equipment": len(equipments[:4]),
            "average_health_score": round(avg_health, 1),
            "critical_count": critical_count,
            "warning_count": warning_count,
            "normal_count": len(equipments[:4]) - critical_count - warning_count,
        }
        
        if critical_count > 0:
            report["recommendations"].append("🔴 긴급 정비가 필요한 설비가 있습니다. 즉시 조치 바랍니다.")
        if warning_count > 0:
            report["recommendations"].append("🟡 예방 정비가 권장되는 설비가 있습니다. 일정을 수립하세요.")
        report["recommendations"].append("📊 설비 건강도를 지속적으로 모니터링하고 예측 정비를 강화하세요.")
        
        return report


# Global instance
analysis_engine = DataAnalysisEngine()
