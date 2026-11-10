import axios from "axios";

// One shared Axios instance: every API call in the app goes through this.
export const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  timeout: 10000,
});