import { RefreshCw, Users, Plus, Briefcase } from "lucide-react";
import { useEffect, useState } from "react";

import CandidateTable from "../../components/dashboard/CandidateTable.jsx";
import JobPostingList from "../../components/dashboard/JobPostingList.jsx";
import JobPostingForm from "../../components/forms/JobPostingForm.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { dashboardService } from "../../services/dashboardService.js";
import { jdService } from "../../services/jdService.js";

export default function RecruiterDashboard() {
  const [activeTab, setActiveTab] = useState("candidates");
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [errorCandidates, setErrorCandidates] = useState("");
  const [errorJobs, setErrorJobs] = useState("");
  const [showJobForm, setShowJobForm] = useState(false);
  const [selectedJobApplications, setSelectedJobApplications] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [jobApplications, setJobApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);

  const loadCandidates = async () => {
    setLoadingCandidates(true);
    setErrorCandidates("");
    try {
      setCandidates(await dashboardService.candidates());
    } catch (err) {
      setErrorCandidates(err.response?.data?.detail || err.message);
    } finally {
      setLoadingCandidates(false);
    }
  };

  const loadJobs = async () => {
    setLoadingJobs(true);
    setErrorJobs("");
    try {
      const data = await jdService.getMyJobs();
      setJobs(data || []);
    } catch (err) {
      setErrorJobs(err.response?.data?.detail || err.message);
    } finally {
      setLoadingJobs(false);
    }
  };

  const loadJobApplications = async (jobId) => {
    setLoadingApplications(true);
    setSelectedJobId(jobId);
    try {
      const data = await jdService.getJobApplications(jobId);
      setJobApplications(data || []);
      setSelectedJobApplications(jobId);
    } catch (err) {
      setErrorJobs(err.response?.data?.detail || err.message);
    } finally {
      setLoadingApplications(false);
    }
  };

  useEffect(() => {
    loadCandidates();
    loadJobs();
  }, []);

  const handleJobCreated = () => {
    loadJobs();
  };

  const handleJobDeleted = (jobId) => {
    setJobs(jobs.filter(j => j.id !== jobId));
  };

  const handleJobToggled = (jobId, newStatus) => {
    setJobs(jobs.map(j => j.id === jobId ? { ...j, is_active: newStatus } : j));
  };

  const tabs = [
    { id: "candidates", label: "Candidates", icon: Users },
    { id: "jobs", label: "Job Postings", icon: Briefcase },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-700">Recruiter dashboard</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">
            {activeTab === "candidates" ? "Candidate ranking" : "Job Management"}
          </h1>
        </div>
        <button className="btn-secondary" type="button" onClick={() => {
          if (activeTab === "candidates") loadCandidates();
          else loadJobs();
        }}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedJobApplications(null);
              }}
              className={`flex items-center gap-2 border-b-2 px-4 py-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-brand-600 text-brand-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Candidates Tab */}
      {activeTab === "candidates" && (
        <Card title="Candidates" description="Sorted by AI match score from highest to lowest.">
          {loadingCandidates && <p className="text-sm text-slate-600">Loading candidates...</p>}
          {!loadingCandidates && errorCandidates && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errorCandidates}
            </div>
          )}
          {!loadingCandidates && !errorCandidates && candidates.length === 0 && (
            <EmptyState
              icon={Users}
              title="No candidates yet"
              description="Analyze candidate CVs to populate the ranking dashboard."
            />
          )}
          {!loadingCandidates && !errorCandidates && candidates.length > 0 && (
            <CandidateTable candidates={candidates} />
          )}
        </Card>
      )}

      {/* Jobs Tab */}
      {activeTab === "jobs" && !selectedJobApplications && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowJobForm(true)}
              className="btn-primary"
            >
              <Plus size={17} />
              Create New Job Posting
            </button>
          </div>

          <Card title="Your Job Postings" description="Manage and track applications for your job postings.">
            {loadingJobs && <p className="text-sm text-slate-600">Loading job postings...</p>}
            {!loadingJobs && errorJobs && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {errorJobs}
              </div>
            )}
            {!loadingJobs && !errorJobs && (
              <JobPostingList
                jobs={jobs}
                onDelete={handleJobDeleted}
                onToggle={handleJobToggled}
                onViewApplications={loadJobApplications}
              />
            )}
          </Card>
        </div>
      )}

      {/* Job Applications Tab */}
      {activeTab === "jobs" && selectedJobApplications && (
        <Card title="Job Applications & Assessments">
          <button
            onClick={() => setSelectedJobApplications(null)}
            className="btn-secondary mb-4"
          >
            ← Back to Job Postings
          </button>

          {loadingApplications && <p className="text-sm text-slate-600">Loading assessments...</p>}
          {!loadingApplications && jobApplications.length === 0 && (
            <EmptyState
              icon={Users}
              title="No applications yet"
              description="Candidates will appear here once they apply to this position."
            />
          )}
          {!loadingApplications && jobApplications.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Candidate Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Applied Date</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Assessment Status</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Assessment Score</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Application Status</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Cover Letter</th>
                  </tr>
                </thead>
                <tbody>
                  {jobApplications.map((app) => (
                    <tr key={app.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3">{app.candidate_name || "N/A"}</td>
                      <td className="px-4 py-3">{new Date(app.applied_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                          app.assessment?.is_completed
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}>
                          {app.assessment?.is_completed ? "Completed" : "Pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {app.assessment?.is_completed ? (
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-grow rounded-full bg-slate-200">
                              <div
                                className={`h-2 rounded-full ${
                                  app.assessment.score >= 75
                                    ? "bg-green-500"
                                    : app.assessment.score >= 50
                                    ? "bg-yellow-500"
                                    : "bg-red-500"
                                }`}
                                style={{ width: `${app.assessment.score}%` }}
                              />
                            </div>
                            <span className="font-semibold">{app.assessment.score?.toFixed(0)}%</span>
                          </div>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${
                          app.status === "pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : app.status === "accepted"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {app.cover_letter ? app.cover_letter.substring(0, 50) + "..." : "No cover letter"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Job Posting Form Modal */}
      {showJobForm && (
        <JobPostingForm
          onClose={() => setShowJobForm(false)}
          onSuccess={handleJobCreated}
        />
      )}
    </div>
  );
}
