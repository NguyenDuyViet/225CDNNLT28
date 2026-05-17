import api from "./api";

export const jdService = {
  async analyze(payload) {
    const { data } = await api.post("/jd/analyze", payload);
    return data;
  },

  async createPosting(payload) {
    const { data } = await api.post("/jd/create", payload);
    return data;
  },

  async getMyJobs() {
    const { data } = await api.get("/jd/my-jobs");
    return data;
  },

  async toggleJobStatus(jobId, isActive) {
    const { data } = await api.put(`/jd/${jobId}/toggle-status`, null, {
      params: { is_active: isActive },
    });
    return data;
  },

  async deleteJob(jobId) {
    await api.delete(`/jd/${jobId}`);
  },

  async browseJobs() {
    const { data } = await api.get("/jd/browse");
    return data;
  },

  async getJobDetails(jobId) {
    const { data } = await api.get(`/jd/${jobId}`);
    return data;
  },

  async applyToJob(payload) {
    const { data } = await api.post("/jd/apply", payload);
    return data;
  },

  async getMyApplications() {
    const { data } = await api.get("/jd/my-applications");
    return data;
  },

  async getJobApplications(jobId) {
    const { data } = await api.get(`/jd/job/${jobId}/applications`);
    return data;
  },

  // Assessment endpoints
  async startAssessment(jobDescriptionId) {
    const { data } = await api.post("/jd/assessment/start", {
      job_description_id: jobDescriptionId,
    });
    return data;
  },

  async startAssessmentWithCV(jobDescriptionId, cvFile) {
    const formData = new FormData();
    formData.append("job_description_id", jobDescriptionId);
    formData.append("cv_file", cvFile);

    const { data } = await api.post("/jd/assessment/start-with-cv", formData);
    return data;
  },

  async startAssessmentWithProfileCV(jobDescriptionId) {
    const { data } = await api.post("/jd/assessment/start-with-profile-cv", {
      job_description_id: jobDescriptionId,
    });
    return data;
  },

  async getApplicationCv(applicationId) {
    const { data } = await api.get(`/jd/application/${applicationId}/cv`);
    return data;
  },

  async submitAssessment(assessmentId, payload) {
    const { data } = await api.post(`/jd/assessment/${assessmentId}/submit`, payload);
    return data;
  },

  async getAssessment(assessmentId) {
    const { data } = await api.get(`/jd/assessment/${assessmentId}`);
    return data;
  },

  async getJobAssessments(jobId) {
    const { data } = await api.get(`/jd/job/${jobId}/assessments`);
    return data;
  },
};
