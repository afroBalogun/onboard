// api.ts
import axios from "axios";

const api = axios.create({
  baseURL: "/issl", // relative path so proxy can catch it
});

export default api;
