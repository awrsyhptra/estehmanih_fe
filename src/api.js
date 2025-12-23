import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000", // Sesuai port backend
});

export default api;
