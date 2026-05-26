#!/bin/bash
# Smart Factory AI System - Startup Script
# 스마트 공장 AI 시스템 시작 스크립트

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "========================================"
echo "🏭 Smart Factory AI System v1.0.0"
echo "   스마트 공장 AI 설비 관리 시스템"
echo "========================================"

# Install Python dependencies
echo ""
echo "📦 [1/4] Python 패키지 설치 중..."
pip install fastapi uvicorn python-multipart pandas numpy scikit-learn scipy matplotlib plotly httpx websockets python-docx reportlab aiofiles python-jose cryptography passlib sqlalchemy aiosqlite requests pydantic-settings 2>&1 | tail -3

# Generate sample data
echo ""
echo "📊 [2/4] 샘플 데이터 생성 중..."
cd "$SCRIPT_DIR/backend"
python -c "
from app.data.sample_generator import generate_all_sample_data
generate_all_sample_data('../data/samples')
print('✅ 샘플 데이터 생성 완료')
"

# Build frontend
echo ""
echo "⚡ [3/4] 프론트엔드 빌드 중..."
cd "$SCRIPT_DIR/frontend"
npm install --silent 2>&1 | tail -2
npm run build 2>&1 | tail -5

# Start backend server
echo ""
echo "🚀 [4/4] 서버 시작 중..."
cd "$SCRIPT_DIR/backend"
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1

echo ""
echo "✅ 시스템이 시작되었습니다!"
echo "🌐 웹 브라우저에서 http://localhost:8000 으로 접속하세요"
