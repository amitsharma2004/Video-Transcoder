import { FileVideo, CheckCircle, AlertCircle, Loader2, Download } from 'lucide-react';

interface Job {
  id: string;
  name: string;
  status: 'completed' | 'processing' | 'failed';
  progress: number;
  outputs: string[];
  error?: string;
}

interface JobsListProps {
  jobs: Job[];
}

export default function JobsList({ jobs }: JobsListProps) {
  const getStatusBadge = (job: Job) => {
    switch (job.status) {
      case 'completed':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle size={14} className="mr-1.5" />
            Completed
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Loader2 size={14} className="mr-1.5 animate-spin" />
            Processing ({job.progress}%)
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
            <AlertCircle size={14} className="mr-1.5" />
            Failed
          </span>
        );
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-100">Recent Jobs</h2>
        <span className="text-sm text-slate-500">
          {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
        </span>
      </div>

      <div className="space-y-3">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 hover:border-slate-700 transition-colors duration-200"
          >
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start space-x-4 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0">
                  <FileVideo size={20} className="text-slate-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-slate-200 mb-1 truncate">
                    {job.name}
                  </h3>
                  <p className="text-xs font-mono text-slate-500 mb-2">
                    {job.id}
                  </p>
                  {job.status === 'processing' && (
                    <div className="w-full max-w-xs h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
                        style={{ width: `${job.progress}%` }}
                      />
                    </div>
                  )}
                  {job.error && (
                    <p className="text-xs text-red-400 mt-2">{job.error}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 flex-shrink-0">
                <div>{getStatusBadge(job)}</div>

                {job.status === 'completed' && job.outputs.length > 0 && (
                  <div className="flex gap-2">
                    {job.outputs.map((resolution) => (
                      <button
                        key={resolution}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors duration-200"
                      >
                        <Download size={14} className="mr-1.5" />
                        {resolution}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
