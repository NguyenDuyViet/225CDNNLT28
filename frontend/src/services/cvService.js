import api from "./api";

export const cvService = {
  async getLatest() {
    const { data } = await api.get("/cv/latest");
    return data;
  },

  async upload({ file, rawText, fileName }) {
    const formData = new FormData();
    if (file) formData.append("file", file);
    if (rawText) formData.append("raw_text", rawText);
    if (fileName) formData.append("file_name", fileName);

    const { data } = await api.post("/cv/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async createFromText(payload) {
    const { data } = await api.post("/cv/text", payload);
    return data;
  },

  async analyze(payload) {
    const { data } = await api.post("/cv/analyze", payload);
    return data;
  },
};
