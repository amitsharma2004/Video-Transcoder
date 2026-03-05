import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  FileVideo,
  CheckCircle,
  Clock,
  Loader2,
  Eye,
  RefreshCw,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Types matching the DynamoDB record shape returned by GET /videos
// ---------------------------------------------------------------------------
export interface VideoItem {
  fileName:     string;
  status:       'PENDING' | 'COMPLETED';
  createdAt:    string; // ISO-8601 string
  processedKey: string | null;
  downloadUrl:  string | undefined; // S3 presigned URL for direct download
}

interface VideoListProps {
  token: string | null;
}

const VIDEOS_API = 'https://jd21aeuok4.execute-api.ap-south-1.amazonaws.com/videos';
const POLL_INTERVAL_MS = 10_000; // 10 seconds

// ---------------------------------------------------------------------------
// VideoList
// ---------------------------------------------------------------------------
export default function VideoList({ token }: VideoListProps) {
  const [videos, setVideos]     = useState<VideoItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const timerRef                = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Fetch helper ──────────────────────────────────────────────────────────
  const fetchVideos = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    setError(null);

    try {
      const { data } = await axios.get<VideoItem[]>(VIDEOS_API, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVideos(data);
    } catch (err: any) {
      setError(err?.response?.data?.error ?? err.message ?? 'Failed to load videos.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // ── Mount + token-change: initial load + set up polling ──────────────────
  useEffect(() => {
    if (!token) {
      setVideos([]);
      setLoading(false);
      return;
    }

    fetchVideos();

    const schedule = (list: VideoItem[]) => {
      const hasPending = list.some((v) => v.status === 'PENDING');
      if (!hasPending) return;

      timerRef.current = setTimeout(async () => {
        if (!token) return;
        setError(null);
        try {
          const { data } = await axios.get<VideoItem[]>(VIDEOS_API, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setVideos(data);
          schedule(data); // re-schedule only if still PENDING items
        } catch {
          // silently ignore polling errors – next manual refresh will show
        }
      }, POLL_INTERVAL_MS);
    };

    // Start polling after first successful fetch
    const controller = new AbortController();
    axios
      .get<VideoItem[]>(VIDEOS_API, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      })
      .then(({ data }) => {
        setVideos(data);
        setLoading(false);
        schedule(data);
      })
      .catch((err) => {
        if (!axios.isCancel(err)) {
          setError(err?.response?.data?.error ?? err.message ?? 'Failed to load videos.');
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // ── Download handler ──────────────────────────────────────────────────────
  const handleView = (downloadUrl: string | undefined, status: string) => {
    if (status !== 'COMPLETED') {
      alert('Video abhi process ho rahi hai. Thoda sabar karo!');
      return;
    }
    if (!downloadUrl) {
      alert('Download link expire ho gaya ya mila nahi. Page refresh karke dekho.');
      return;
    }
    // Redirect to presigned URL — backend sets Content-Disposition: attachment,
    // so the browser will trigger a direct download.
    window.location.href = downloadUrl;
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const StatusBadge = ({ status }: { status: VideoItem['status'] }) =>
    status === 'COMPLETED' ? (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <CheckCircle size={13} className="mr-1.5" />
        Completed
      </span>
    ) : (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
        <Clock size={13} className="mr-1.5" />
        Pending
      </span>
    );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="mt-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-100">My Videos</h2>
        <div className="flex items-center gap-3">
          {videos.some((v) => v.status === 'PENDING') && (
            <span className="flex items-center gap-1.5 text-xs text-amber-400">
              <Loader2 size={13} className="animate-spin" />
              Auto-refreshing every 10s
            </span>
          )}
          <button
            onClick={() => fetchVideos()}
            disabled={loading}
            title="Refresh"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors disabled:opacity-40"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <span className="text-sm text-slate-500">
            {videos.length} {videos.length === 1 ? 'video' : 'videos'}
          </span>
        </div>
      </div>

      {/* States */}
      {loading && (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <Loader2 size={24} className="animate-spin mr-3" />
          <span className="text-sm">Loading videos…</span>
        </div>
      )}

      {!loading && error && (
        <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && videos.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-slate-600">
          <FileVideo size={40} className="mb-3 opacity-40" />
          <p className="text-sm">No videos found. Upload one to get started.</p>
        </div>
      )}

      {/* Video list */}
      {!loading && !error && videos.length > 0 && (
        <div className="space-y-3">
          {videos.map((video, idx) => (
            <div
              key={`${video.fileName}-${idx}`}
              className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 hover:border-slate-700 transition-colors duration-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                {/* Left: icon + info */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0">
                    <FileVideo size={20} className="text-slate-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-200 truncate">
                      {video.fileName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDate(video.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Right: badge + action */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  <StatusBadge status={video.status} />

                  <button
                    onClick={() => handleView(video.downloadUrl, video.status)}
                    disabled={video.status !== 'COMPLETED'}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Eye size={13} className="mr-1.5" />
                    View
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
