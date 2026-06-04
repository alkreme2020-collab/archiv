import asyncio
import os
import re
import uuid
from urllib.parse import quote

import httpx
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from huggingface_hub import HfApi, hf_hub_download

app = FastAPI()

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

HF_TOKEN = os.getenv("HF_TOKEN")
HF_DATASET_ID = os.getenv("HF_DATASET_ID")

api = HfApi()

# Define a max file size (e.g., 50MB)
MAX_FILE_SIZE = 50 * 1024 * 1024

HF_DATASET_URL_PATTERN = re.compile(
    r"^https://huggingface\.co/datasets/[\w.-]+/[\w.-]+/resolve/[\w.-]+/.+"
)


def _sanitize_filename(name: str) -> str:
    cleaned = re.sub(r'[<>:"/\\|?*]', "_", name).strip() or "audio"
    if len(cleaned) > 200:
        cleaned = cleaned[:200]
    if "." not in cleaned:
        cleaned = f"{cleaned}.mp3"
    return cleaned


def _content_disposition(filename: str) -> str:
    ascii_fallback = re.sub(r"[^\w.\-]", "_", filename, flags=re.ASCII) or "audio.mp3"
    encoded = quote(filename)
    return f"attachment; filename=\"{ascii_fallback}\"; filename*=UTF-8''{encoded}"


def _validate_hf_url(url: str) -> bool:
    return bool(HF_DATASET_URL_PATTERN.match(url))


def _validate_repo_path(path: str) -> bool:
    return path.startswith("audio/") and ".." not in path and not path.startswith("/")


def _build_resolve_url(dataset_id: str, path: str) -> str:
    return f"https://huggingface.co/datasets/{dataset_id}/resolve/main/{path}"


async def _stream_audio_from_url(url: str, filename: str) -> StreamingResponse:
    safe_name = _sanitize_filename(filename)

    client = httpx.AsyncClient(follow_redirects=True, timeout=120.0)
    request = client.build_request("GET", url)
    response = await client.send(request, stream=True)

    if response.status_code != 200:
        await response.aclose()
        await client.aclose()
        raise HTTPException(status_code=502, detail="Failed to fetch audio from storage.")

    content_length = response.headers.get("content-length")
    if content_length and int(content_length) > MAX_FILE_SIZE:
        await response.aclose()
        await client.aclose()
        raise HTTPException(status_code=413, detail="File too large. Max 50MB.")

    async def stream_file():
        total = 0
        try:
            async for chunk in response.aiter_bytes(1024 * 1024):
                total += len(chunk)
                if total > MAX_FILE_SIZE:
                    break
                yield chunk
        finally:
            await response.aclose()
            await client.aclose()

    headers = {
        "Content-Disposition": _content_disposition(safe_name),
        "Cache-Control": "no-store",
    }
    if content_length:
        headers["Content-Length"] = str(content_length)

    return StreamingResponse(
        stream_file(),
        media_type="application/octet-stream",
        headers=headers,
    )


async def _download_via_hub(dataset_id: str, path: str, filename: str) -> StreamingResponse:
    if not HF_TOKEN:
        raise HTTPException(status_code=500, detail="HF_TOKEN not configured.")

    safe_name = _sanitize_filename(filename)

    def fetch_file() -> str:
        downloaded = hf_hub_download(
            repo_id=dataset_id,
            filename=path,
            repo_type="dataset",
            token=HF_TOKEN,
        )
        return str(downloaded)

    try:
        local_path = await asyncio.to_thread(fetch_file)
    except Exception as e:
        print(f"hf_hub_download failed for {dataset_id}/{path}: {e}")
        raise HTTPException(status_code=502, detail="Failed to fetch audio from storage.")

    if not os.path.isfile(local_path):
        raise HTTPException(status_code=502, detail="Downloaded file not found on server.")

    file_size = os.path.getsize(local_path)
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Max 50MB.")

    async def iter_file():
        with open(local_path, "rb") as audio_file:
            while chunk := audio_file.read(1024 * 1024):
                yield chunk

    return StreamingResponse(
        iter_file(),
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": _content_disposition(safe_name),
            "Cache-Control": "no-store",
            "Content-Length": str(file_size),
        },
    )


@app.post("/api/upload")
async def upload_audio(file: UploadFile = File(...), dataset_id: str = Form(None)):
    if not HF_TOKEN:
        raise HTTPException(status_code=500, detail="HF_TOKEN not configured.")
    
    target_dataset = dataset_id or HF_DATASET_ID
    if not target_dataset:
        raise HTTPException(status_code=400, detail="Dataset ID is required.")
    
    if not file.content_type.startswith("audio/"):
        raise HTTPException(status_code=400, detail="Only audio files are allowed.")
    
    # Check file size
    file_size = 0
    file_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1] if file.filename else ".mp3"
    filename = f"{file_id}{ext}"
    
    tmp_dir = "/tmp" if os.path.exists("/tmp") else "."
    local_path = os.path.join(tmp_dir, filename)
    
    try:
        with open(local_path, "wb") as buffer:
            while chunk := await file.read(1024 * 1024):  # Read in 1MB chunks
                file_size += len(chunk)
                if file_size > MAX_FILE_SIZE:
                    raise HTTPException(status_code=413, detail="File too large. Max 50MB.")
                buffer.write(chunk)
        
        repo_path = f"audio/{filename}"
        api.upload_file(
            path_or_fileobj=local_path,
            path_in_repo=repo_path,
            repo_id=target_dataset,
            repo_type="dataset",
            token=HF_TOKEN
        )
        
        resolve_url = f"https://huggingface.co/datasets/{target_dataset}/resolve/main/{repo_path}"
        
        return JSONResponse(status_code=200, content={
            "url": resolve_url,
            "path": repo_path,
            "dataset_id": target_dataset
        })
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error uploading file: {e}")
        raise HTTPException(status_code=500, detail="An internal error occurred during the upload process.")
    finally:
        if os.path.exists(local_path):
            os.remove(local_path)

@app.post("/api/delete")
async def delete_audio(path: str = Form(...), dataset_id: str = Form(None)):
    if not HF_TOKEN:
        raise HTTPException(status_code=500, detail="HF_TOKEN not configured.")
    
    target_dataset = dataset_id or HF_DATASET_ID
    if not target_dataset:
        raise HTTPException(status_code=400, detail="Dataset ID is required.")
        
    try:
        api.delete_file(
            path_in_repo=path,
            repo_id=target_dataset,
            repo_type="dataset",
            token=HF_TOKEN
        )
        return JSONResponse(status_code=200, content={"status": "success"})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _normalize_repo_path(path: str, audio_url: str | None = None) -> str:
    path = path.strip()
    if _validate_repo_path(path):
        return path
    if audio_url:
        match = re.search(r"/resolve/[^/]+/(audio/.+?)(?:\?|$)", audio_url)
        if match and _validate_repo_path(match.group(1)):
            return match.group(1)
    raise HTTPException(status_code=400, detail="Invalid file path.")


@app.post("/api/download")
async def download_audio(
    path: str = Form(...),
    filename: str = Form("audio.mp3"),
    dataset_id: str = Form(None),
    audio_url: str = Form(None),
):
    """Download by repo path — avoids passing long signed CDN URLs in query strings."""
    target_dataset = dataset_id or HF_DATASET_ID
    if not target_dataset:
        raise HTTPException(status_code=400, detail="Dataset ID is required.")
    repo_path = _normalize_repo_path(path, audio_url)

    try:
        if HF_TOKEN:
            return await _download_via_hub(target_dataset, repo_path, filename)
        url = _build_resolve_url(target_dataset, repo_path)
        return await _stream_audio_from_url(url, filename)
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error downloading file ({target_dataset}/{repo_path}): {e}")
        raise HTTPException(status_code=500, detail=f"Download failed: {type(e).__name__}")


@app.get("/api/download")
async def download_audio_by_url(
    url: str = Query(..., description="Hugging Face dataset resolve URL"),
    filename: str = Query("audio.mp3", description="Suggested download filename"),
):
    """Legacy GET fallback for old clients."""
    if not _validate_hf_url(url):
        raise HTTPException(status_code=400, detail="Invalid or disallowed download URL.")
    try:
        return await _stream_audio_from_url(url, filename)
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error downloading file: {e}")
        raise HTTPException(status_code=500, detail="Download failed.")


@app.post("/api/create-dataset")
async def create_dataset(repo_id: str = Form(...)):
    if not HF_TOKEN:
        raise HTTPException(status_code=500, detail="HF_TOKEN not configured.")
        
    try:
        # This will create a private dataset by default for security, 
        # or you can set private=False if you want it public.
        api.create_repo(
            repo_id=repo_id,
            repo_type="dataset",
            token=HF_TOKEN,
            exist_ok=True,
            private=False 
        )
        return JSONResponse(status_code=200, content={"status": "success", "repo_id": repo_id})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Mount frontend assets explicitly
if os.path.exists("frontend/dist/assets"):
    app.mount("/assets", StaticFiles(directory="frontend/dist/assets"), name="assets")

# SPA Fallback route
@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    # If the user asks for a specific file (e.g., favicon.ico), try to serve it directly
    file_path = os.path.join("frontend/dist", full_path)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
    
    # Otherwise, return index.html and let React Router handle the URL
    index_path = "frontend/dist/index.html"
    if os.path.exists(index_path):
        return FileResponse(index_path)
    
    raise HTTPException(status_code=404, detail="Not Found")

