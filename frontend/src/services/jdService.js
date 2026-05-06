import api from "./api";

export const jdService = {
  async analyze(payload) {
    const { data } = await api.post("/jd/analyze", payload);
    return data;
  },
};
