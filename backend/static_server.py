"""Serve frontend static files"""
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

def setup_static(app, frontend_dist):
    if not os.path.exists(frontend_dist):
        return
    
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    
    @app.get("/")
    async def serve_root():
        return FileResponse(os.path.join(frontend_dist, "index.html"))
    
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Check if it's an API call
        if full_path.startswith("api/"):
            return None
        file_path = os.path.join(frontend_dist, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
