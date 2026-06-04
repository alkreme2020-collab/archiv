export interface DownloadAudioParams {
  title: string;
  path?: string;
  datasetId?: string;
  audioUrl?: string;
  /** From Firestore settings when the material has no datasetId */
  fallbackDatasetId?: string;
  onProgress?: (percent: number) => void;
}

function normalizePath(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('audio/')) return trimmed;
  const fromUrl = trimmed.match(/\/resolve\/[^/]+\/(audio\/.+?)(?:\?|$)/);
  if (fromUrl) return decodeURIComponent(fromUrl[1]);
  return trimmed;
}

function resolvePath(params: DownloadAudioParams): { path: string; datasetId?: string } {
  if (params.path) {
    return { path: normalizePath(params.path), datasetId: params.datasetId };
  }
  if (params.audioUrl) {
    const pathMatch = params.audioUrl.match(
      /huggingface\.co\/datasets\/[^/]+\/[^/]+\/resolve\/[^/]+\/(.+?)(?:\?|$)/
    );
    const datasetMatch = params.audioUrl.match(
      /huggingface\.co\/datasets\/([^/]+\/[^/]+)\/resolve/
    );
    if (pathMatch) {
      return { path: decodeURIComponent(pathMatch[1]), datasetId: datasetMatch?.[1] };
    }
  }
  throw new Error('Missing file path for download');
}

function safeFilename(title: string, path: string): string {
  const base = title.replace(/[<>:"/\\|?*]/g, '_').trim() || 'audio';
  if (base.includes('.')) return base;
  const ext = path.split('.').pop() || 'mp3';
  return `${base}.${ext}`;
}

function getApiBase(): string {
  return import.meta.env.DEV ? 'http://localhost:7860' : '';
}

/**
 * Download via POST /api/download — server builds the HF URL from path + dataset.
 * Uses fetch + blob so the browser never navigates to the CDN (inline) page.
 */
export async function downloadAudio(params: DownloadAudioParams): Promise<void> {
  const { path, datasetId } = resolvePath(params);
  const { title } = params;
  const resolvedDatasetId = datasetId || params.fallbackDatasetId;

  if (!resolvedDatasetId) {
    throw new Error('Dataset ID is required for download');
  }

  const formData = new FormData();
  formData.append('path', path);
  formData.append('filename', safeFilename(title, path));
  formData.append('dataset_id', resolvedDatasetId);
  if (params.audioUrl) {
    formData.append('audio_url', params.audioUrl);
  }

  const response = await fetch(`${getApiBase()}/api/download`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const err = await response.json();
      if (err.detail) detail = typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail);
    } catch { /* ignore */ }
    throw new Error(detail);
  }

  const contentLength = response.headers.get('content-length');
  const totalBytes = contentLength ? parseInt(contentLength, 10) : 0;

  if (!response.body) {
    throw new Error('Response body is empty');
  }

  const reader = response.body.getReader();
  let receivedBytes = 0;
  const chunks: Uint8Array[] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      receivedBytes += value.length;
      if (totalBytes > 0 && params.onProgress) {
        const percent = Math.round((receivedBytes / totalBytes) * 100);
        params.onProgress(percent);
      }
    }
  }

  const blob = new Blob(chunks as BlobPart[], { type: 'application/octet-stream' });
  const objectUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = safeFilename(title, path);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(objectUrl);
}

