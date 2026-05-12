import { CheckCircle, Trash2, ToggleLeft, ToggleRight, Users } from "lucide-react";
import { useState } from "react";

import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { jdService } from "../../services/jdService.js";

export default function JobPostingList({ jobs, onDelete, onToggle, onViewApplications }) {
  const [updatingIds, setUpdatingIds] = useState(new Set());

  const handleDelete = async (jobId) => {
    if (!confirm("Are you sure you want to delete this job posting?")) return;

    try {
      await jdService.deleteJob(jobId);
      onDelete?.(jobId);
    } catch (error) {
      alert("Error deleting job posting: " + error.message);
    }
  };

  const handleToggle = async (jobId, currentStatus) => {
    setUpdatingIds(prev => new Set([...prev, jobId]));
    try {
      await jdService.toggleJobStatus(jobId, !currentStatus);
      onToggle?.(jobId, !currentStatus);
    } catch (error) {
      alert("Error updating job status: " + error.message);
    } finally {
      setUpdatingIds(prev => {
        const next = new Set(prev);
        next.delete(jobId);
        return next;
      });
    }
  };

  if (jobs.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No job postings"
        description="Create your first job posting to attract candidates."
      />
    );
  }

  return (
    <div className="space-y-4">
      {jobs.map((job) => (
        <Card key={job.id} className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-slate-900">{job.title}</h3>
              <p className="mt-1 text-sm text-slate-600">
                Created: {new Date(job.created_at).toLocaleDateString()}
              </p>
              <div className="mt-2 flex gap-2 flex-wrap">
                {job.required_skills?.slice(0, 3).map((skill, idx) => (
                  <span key={idx} className="inline-block rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-700">
                    {skill}
                  </span>
                ))}
                {job.required_skills?.length > 3 && (
                  <span className="text-xs text-slate-500">+{job.required_skills.length - 3} more</span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => handleToggle(job.id, job.is_active)}
                disabled={updatingIds.has(job.id)}
                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  job.is_active
                    ? "bg-green-50 text-green-700 hover:bg-green-100"
                    : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                }`}
              >
                {updatingIds.has(job.id) ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : job.is_active ? (
                  <ToggleRight size={16} />
                ) : (
                  <ToggleLeft size={16} />
                )}
                {job.is_active ? "Active" : "Inactive"}
              </button>

              <button
                onClick={() => onViewApplications?.(job.id)}
                className="flex items-center gap-2 rounded-md bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
              >
                <Users size={16} />
                Applications
              </button>

              <button
                onClick={() => handleDelete(job.id)}
                className="flex items-center gap-2 rounded-md bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
