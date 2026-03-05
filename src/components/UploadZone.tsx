import { useRef, useState } from 'react';
import { Upload, X, Lock, FileVideo } from 'lucide-react';

// Format bytes into a human-readable string
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

interface UploadZoneProps {
  isUploading: boolean;
  uploadProgress: number;
  onFileSelect: (file: File) => void;
  onCancelUpload: () => void;
  /** When true the drop-zone is dimmed and shows a "sign in first" hint */
  requiresAuth?: boolean;
  /** Name of the file currently being uploaded */
  currentFileName?: string | null;
  /** Size in bytes of the file currently being uploaded */
  currentFileSize?: number | null;
}

export default function UploadZone({
  isUploading,
  uploadProgress,
  onFileSelect,
  onCancelUpload,
  requiresAuth = false,
  currentFileName = null,
  currentFileSize = null,
}: UploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (requiresAuth) return;
    const files = e.dataTransfer.files;
    if (files.length > 0 && !isUploading) {
      onFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onFileSelect(files[0]);
    }
  };

  const handleClick = () => {
    if (!isUploading && !requiresAuth) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div className="mb-12">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold mb-2 bg-gradient-to-r from-slate-100 to-slate-400 bg-clip-text text-transparent">
          Upload Your Video
        </h2>
        <p className="text-slate-400">
          Fast, distributed transcoding to multiple resolutions
        </p>
      </div>

      <div
        className={`relative rounded-xl transition-all duration-300 ${
          requiresAuth
            ? 'border-2 border-dashed border-slate-700 bg-slate-900/30 opacity-60 cursor-not-allowed'
            : isDragging
            ? 'border-2 border-blue-500 bg-blue-500/10 scale-[1.02]'
            : 'border-2 border-dashed border-slate-700 bg-slate-900/50'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/quicktime"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {!isUploading ? (
          <div
            onClick={handleClick}
            className={`px-6 py-16 flex flex-col items-center justify-center space-y-4 rounded-xl transition-colors duration-200 ${
              requiresAuth
                ? 'cursor-not-allowed'
                : 'cursor-pointer hover:bg-slate-800/30'
            }`}
          >
            <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
              {requiresAuth ? (
                <Lock size={28} className="text-slate-500" />
              ) : (
                <Upload size={32} className="text-blue-400" />
              )}
            </div>
            <div className="text-center">
              {requiresAuth ? (
                <>
                  <p className="text-lg font-medium text-slate-400 mb-1">
                    Sign in to upload
                  </p>
                  <p className="text-sm text-slate-600">
                    Use the Sign In button above to authenticate first
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg font-medium text-slate-200 mb-1">
                    Drag video here or click to browse
                  </p>
                  <p className="text-sm text-slate-500">
                    MP4, MOV supported • Max 2GB
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="px-6 py-16">
            <div className="max-w-md mx-auto space-y-5">
              {/* File info row */}
              {currentFileName && (
                <div className="flex items-center gap-3 bg-slate-800/60 rounded-lg px-4 py-3">
                  <FileVideo size={18} className="text-blue-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">
                      {currentFileName}
                    </p>
                    {currentFileSize !== null && (
                      <p className="text-xs text-slate-500">{formatBytes(currentFileSize)}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-200 mb-1">Uploading to S3…</p>
                  <p className="text-xs text-slate-500 font-mono">
                    {Math.round(uploadProgress)}% complete
                  </p>
                </div>
                <button
                  onClick={onCancelUpload}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-red-900/50 hover:text-red-400 transition-colors duration-200"
                  aria-label="Cancel upload"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300 ease-out rounded-full"
                  style={{ width: `${uploadProgress}%` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
