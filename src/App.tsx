import { useRef, useState } from 'react';
import axios, { type CancelTokenSource } from 'axios';
import Header from './components/Header';
import UploadZone from './components/UploadZone';
import VideoList from './components/VideoList';
import { AuthProvider, useAuth } from './context/AuthContext';

// ---------------------------------------------------------------------------
// API Gateway endpoint – set in .env as VITE_API_GATEWAY_URL
// e.g. https://xxxxxxxxxx.execute-api.ap-south-1.amazonaws.com/prod
// ---------------------------------------------------------------------------
const API_GATEWAY_URL = import.meta.env.VITE_API_GATEWAY_URL as string;

// ---------------------------------------------------------------------------
// Upload a file to S3 via a presigned PUT URL using axios (for progress events)
// ---------------------------------------------------------------------------
function uploadToPresignedUrl(
  presignedUrl: string,
  file: File,
  onProgress: (pct: number) => void,
  cancelSourceRef?: React.MutableRefObject<CancelTokenSource | null>
): Promise<void> {
  const source = axios.CancelToken.source();
  if (cancelSourceRef) cancelSourceRef.current = source;

  return axios
    .put(presignedUrl, file, {
      headers: { 'Content-Type': file.type || 'video/mp4' },
      cancelToken: source.token,
      onUploadProgress: (e) => {
        if (e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    })
    .then(() => undefined);
}

// ---------------------------------------------------------------------------
// Inner component that can access the auth context
// ---------------------------------------------------------------------------
function AppContent() {
  const { token, isAuthenticated } = useAuth();
  const cancelSourceRef = useRef<CancelTokenSource | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<{ name: string; size: number } | null>(null);
  // refreshKey increments after a successful upload so VideoList re-fetches
  const [refreshKey, setRefreshKey] = useState(0);

  const handleFileSelect = async (file: File) => {
    if (!isAuthenticated || !token) {
      setUploadError('Please sign in before uploading.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    setCurrentFile({ name: file.name, size: file.size });

    try {
      // ── Step 1: Ask API Gateway (Cognito-protected) for a presigned URL ──
      //    Lambda validates file size + daily quota before issuing the URL.
      const { data } = await axios.post<{ presignedUrl: string; key: string }>(
        `${API_GATEWAY_URL}/get-upload-url`,
        {
          fileName:    file.name,
          contentType: file.type || 'video/mp4',
          fileSize:    file.size,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            // Cognito idToken – API Gateway JWT Authorizer validates this;
            // invalid/expired token returns 401 before Lambda even runs.
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // ── Step 2: Upload binary directly to S3 via the presigned PUT URL ────
      //    File bytes never pass through our servers.
      await uploadToPresignedUrl(data.presignedUrl, file, (pct) => {
        setUploadProgress(pct);
      }, cancelSourceRef);

      // Brief "100%" display before resetting
      setUploadProgress(100);
      await new Promise((r) => setTimeout(r, 800));
      setRefreshKey((k) => k + 1); // trigger VideoList to re-fetch
    } catch (err: any) {
      // Handle known backend error codes with user-friendly messages
      const status: number | undefined = err?.response?.status;
      const serverMsg: string = err?.response?.data?.error ?? '';
      console.log("The errors are: ", status , serverMsg)
      if (status === 429) {
        setUploadError(
          serverMsg || 'Daily upload limit reached. Try again tomorrow.'
        );
      } else if (status === 413) {
        setUploadError(
          serverMsg || 'File is too large. Maximum allowed size is 2 GB.'
        );
      } else if (axios.isCancel(err)) {
        // User cancelled – silently clear state
      } else {
        setUploadError(err.message ?? 'Upload failed. Please try again.');
      }
    } finally {
      cancelSourceRef.current = null;
      setIsUploading(false);
      setUploadProgress(0);
      setCurrentFile(null);
    }
  };

  const handleCancelUpload = () => {
    cancelSourceRef.current?.cancel('Upload cancelled by user.');
    cancelSourceRef.current = null;
    setIsUploading(false);
    setUploadProgress(0);
    setUploadError(null);
    setCurrentFile(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {uploadError && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {uploadError}
          </div>
        )}

        <UploadZone
          isUploading={isUploading}
          uploadProgress={uploadProgress}
          onFileSelect={handleFileSelect}
          onCancelUpload={handleCancelUpload}
          requiresAuth={!isAuthenticated}
          currentFileName={currentFile?.name ?? null}
          currentFileSize={currentFile?.size ?? null}
        />

        <VideoList key={refreshKey} token={token} />
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root – wrap everything in AuthProvider
// ---------------------------------------------------------------------------
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
