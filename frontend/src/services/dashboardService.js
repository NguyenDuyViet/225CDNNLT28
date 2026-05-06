import api from "./api";

export const dashboardService = {
  async candidates() {
    const { data } = await api.get("/candidates");
    return data;
  },

  async analysis(id) {
    const { data } = await api.get(`/analysis/${id}`);
    return data;
  },

  async users() {
    const { data } = await api.get("/admin/users");
    return data;
  },

  async reports() {
    const { data } = await api.get("/admin/reports");
    return data;
  },

  async updateUser(id, payload) {
    const { data } = await api.patch(`/admin/users/${id}`, payload);
    return data;
  },
};
