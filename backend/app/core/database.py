"""
Database setup and session management
"""
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean, JSON
from datetime import datetime
from app.core.config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()


class Equipment(Base):
    __tablename__ = "equipment"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    equipment_id = Column(String(50), unique=True, nullable=False)
    equipment_type = Column(String(50))
    location = Column(String(100))
    install_date = Column(DateTime)
    status = Column(String(20), default="normal")  # normal, warning, critical, offline
    created_at = Column(DateTime, default=datetime.utcnow)


class SensorData(Base):
    __tablename__ = "sensor_data"
    id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(String(50), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    temperature = Column(Float)
    vibration = Column(Float)
    pressure = Column(Float)
    current = Column(Float)
    voltage = Column(Float)
    speed = Column(Float)
    humidity = Column(Float)
    noise = Column(Float)
    extra_data = Column(JSON)


class MaintenanceRecord(Base):
    __tablename__ = "maintenance_records"
    id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(String(50), nullable=False)
    maintenance_type = Column(String(50))  # scheduled, unplanned, predictive
    description = Column(Text)
    performed_by = Column(String(100))
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    cost = Column(Float, default=0)
    result = Column(String(50))  # completed, pending, failed
    created_at = Column(DateTime, default=datetime.utcnow)


class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(String(50), nullable=False)
    alert_type = Column(String(50))  # anomaly, threshold, prediction
    severity = Column(String(20))  # low, medium, high, critical
    message = Column(Text)
    is_resolved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime)


class ChatHistory(Base):
    __tablename__ = "chat_history"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(100))
    role = Column(String(20))  # user, assistant
    content = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200))
    report_type = Column(String(50))  # daily, weekly, monthly, custom
    content = Column(Text)
    file_path = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
