"""
Sample data generator for demo purposes
"""
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import json
import os
import random


def generate_equipment_data():
    """Generate sample equipment list"""
    equipments = [
        {"equipment_id": "EQ-001", "name": "압축기 #1", "type": "compressor", "location": "1공장 A구역"},
        {"equipment_id": "EQ-002", "name": "펌프 #1", "type": "pump", "location": "1공장 B구역"},
        {"equipment_id": "EQ-003", "name": "모터 #1", "type": "motor", "location": "2공장 A구역"},
        {"equipment_id": "EQ-004", "name": "컨베이어 #1", "type": "conveyor", "location": "2공장 B구역"},
        {"equipment_id": "EQ-005", "name": "냉각기 #1", "type": "cooler", "location": "3공장 A구역"},
        {"equipment_id": "EQ-006", "name": "압축기 #2", "type": "compressor", "location": "1공장 C구역"},
        {"equipment_id": "EQ-007", "name": "펌프 #2", "type": "pump", "location": "3공장 B구역"},
        {"equipment_id": "EQ-008", "name": "발전기 #1", "type": "generator", "location": "전기실"},
    ]
    return equipments


def generate_sensor_time_series(equipment_id: str, days: int = 30):
    """Generate time series sensor data for an equipment"""
    np.random.seed(hash(equipment_id) % 1000)
    
    # Base parameters per equipment type
    base_params = {
        "EQ-001": {"temp_base": 75, "vib_base": 2.5, "pressure_base": 8.5},
        "EQ-002": {"temp_base": 45, "vib_base": 1.2, "pressure_base": 6.0},
        "EQ-003": {"temp_base": 65, "vib_base": 3.0, "pressure_base": 5.5},
        "EQ-004": {"temp_base": 35, "vib_base": 1.8, "pressure_base": 3.0},
        "EQ-005": {"temp_base": 15, "vib_base": 0.8, "pressure_base": 4.0},
        "EQ-006": {"temp_base": 80, "vib_base": 2.8, "pressure_base": 9.0},
        "EQ-007": {"temp_base": 50, "vib_base": 1.5, "pressure_base": 7.0},
        "EQ-008": {"temp_base": 55, "vib_base": 2.0, "pressure_base": 5.0},
    }
    
    params = base_params.get(equipment_id, {"temp_base": 60, "vib_base": 2.0, "pressure_base": 6.0})
    
    timestamps = []
    current_time = datetime.now() - timedelta(days=days)
    
    records = []
    # Simulate gradual degradation trend in last 5 days
    for i in range(days * 24 * 6):  # Every 10 minutes
        timestamp = current_time + timedelta(minutes=i * 10)
        
        # Add daily pattern
        hour = timestamp.hour
        daily_factor = 1.0 + 0.1 * np.sin(2 * np.pi * hour / 24)
        
        # Add degradation trend for recent data
        progress = i / (days * 24 * 6)
        degradation = 1.0 + 0.3 * max(0, progress - 0.7) / 0.3
        
        temp = params["temp_base"] * daily_factor * degradation + np.random.normal(0, 2)
        vib = params["vib_base"] * daily_factor * degradation + np.random.normal(0, 0.2)
        pressure = params["pressure_base"] * daily_factor + np.random.normal(0, 0.3)
        current_val = 50 + 10 * daily_factor * degradation + np.random.normal(0, 2)
        voltage = 380 + np.random.normal(0, 5)
        speed = 1450 + np.random.normal(0, 20)
        humidity = 45 + 5 * np.sin(2 * np.pi * i / (24 * 6)) + np.random.normal(0, 3)
        noise = 65 + 5 * daily_factor * degradation + np.random.normal(0, 2)
        
        # Add occasional spikes (anomalies)
        if np.random.random() < 0.005:
            temp *= 1.2
            vib *= 1.5
        
        records.append({
            "equipment_id": equipment_id,
            "timestamp": timestamp.isoformat(),
            "temperature": round(temp, 2),
            "vibration": round(vib, 3),
            "pressure": round(pressure, 2),
            "current": round(current_val, 2),
            "voltage": round(voltage, 1),
            "speed": round(speed, 1),
            "humidity": round(humidity, 1),
            "noise": round(noise, 1),
        })
    
    return records


def generate_maintenance_history(equipment_id: str):
    """Generate maintenance history"""
    records = []
    base_date = datetime.now() - timedelta(days=180)
    
    maintenance_types = [
        {"type": "scheduled", "desc": "정기 점검", "result": "completed"},
        {"type": "scheduled", "desc": "오일 교체", "result": "completed"},
        {"type": "unplanned", "desc": "긴급 수리 - 과열", "result": "completed"},
        {"type": "predictive", "desc": "베어링 교체 (예측 정비)", "result": "completed"},
        {"type": "scheduled", "desc": "필터 청소", "result": "completed"},
    ]
    
    for i, mt in enumerate(maintenance_types):
        start = base_date + timedelta(days=i * 35 + random.randint(0, 10))
        end = start + timedelta(hours=random.randint(2, 8))
        records.append({
            "equipment_id": equipment_id,
            "maintenance_type": mt["type"],
            "description": mt["desc"],
            "performed_by": random.choice(["김철수", "이영희", "박민준", "최지원"]),
            "start_time": start.isoformat(),
            "end_time": end.isoformat(),
            "cost": random.randint(50000, 500000),
            "result": mt["result"],
        })
    
    return records


def generate_all_sample_data(output_dir: str):
    """Generate all sample data files"""
    os.makedirs(output_dir, exist_ok=True)
    
    equipments = generate_equipment_data()
    
    # Save equipment list
    with open(os.path.join(output_dir, "equipment_list.json"), "w", encoding="utf-8") as f:
        json.dump(equipments, f, ensure_ascii=False, indent=2)
    
    # Generate sensor data for each equipment
    all_sensor_data = []
    for eq in equipments[:4]:  # First 4 equipments for demo (performance)
        records = generate_sensor_time_series(eq["equipment_id"], days=7)
        all_sensor_data.extend(records)
        
        # Save individual CSV
        df = pd.DataFrame(records)
        csv_path = os.path.join(output_dir, f"sensor_{eq['equipment_id']}.csv")
        df.to_csv(csv_path, index=False)
    
    print(f"✅ Generated {len(all_sensor_data)} sensor records")
    
    # Generate maintenance records
    all_maintenance = []
    for eq in equipments:
        records = generate_maintenance_history(eq["equipment_id"])
        all_maintenance.extend(records)
    
    with open(os.path.join(output_dir, "maintenance_history.json"), "w", encoding="utf-8") as f:
        json.dump(all_maintenance, f, ensure_ascii=False, indent=2)
    
    print(f"✅ Generated {len(all_maintenance)} maintenance records")
    return equipments, all_sensor_data, all_maintenance


if __name__ == "__main__":
    generate_all_sample_data("../../data/samples")
