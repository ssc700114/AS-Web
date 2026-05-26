"""
FastAPI Main Application Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from contextlib import asynccontextmanager
import os

from app.core.config import settings
from app.core.database import init_db
from app.api.routes import router
from app.data.sample_generator import generate_all_sample_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    print("🚀 Starting Smart Factory AI System...")
    
    # Initialize database
    await init_db()
    print("✅ Database initialized")
    
    # Generate sample data if not exists
    sample_dir = settings.SAMPLE_DATA_DIR
    if not os.path.exists(os.path.join(sample_dir, "equipment_list.json")):
        print("📊 Generating sample data...")
        generate_all_sample_data(sample_dir)
        print("✅ Sample data generated")
    
    print(f"✅ {settings.APP_NAME} v{settings.VERSION} ready!")
    print(f"📡 LLM Provider: {settings.LLM_PROVIDER}")
    
    yield
    
    print("👋 Shutting down...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(router, prefix="/api")

# Serve static frontend files
_current_dir = os.path.dirname(os.path.abspath(__file__))
frontend_dist = os.path.join(_current_dir, "..", "frontend", "dist")
frontend_dist = os.path.normpath(frontend_dist)

print(f"Frontend dist path: {frontend_dist}")
print(f"Frontend exists: {os.path.exists(frontend_dist)}")

if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    
    @app.get("/")
    async def serve_root():
        return FileResponse(os.path.join(frontend_dist, "index.html"))
    
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Don't intercept API calls
        if full_path.startswith("api/"):
            return HTMLResponse("API route not found", status_code=404)
        file_path = os.path.join(frontend_dist, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        index_path = os.path.join(frontend_dist, "index.html")
        if os.path.exists(index_path):
            return FileResponse(index_path)
        return HTMLResponse("<h1>Frontend not built. Run: cd frontend && npm run build</h1>")
else:
    @app.get("/")
    async def serve_placeholder():
        return HTMLResponse("""
        <html><body style="font-family:sans-serif;padding:40px;background:#0f172a;color:white">
        <h1>🏭 Smart Factory AI Backend</h1>
        <p>API is running. Frontend not built yet.</p>
        <p>Run: <code>cd frontend && npm run build</code></p>
        <p><a href="/docs" style="color:#60a5fa">📚 API Documentation</a></p>
        </body></html>
        """)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=False,
        log_level="info",
    )
