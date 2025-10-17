// src/utils/client.js
import { config } from "./config";
import { localClient } from "./localClient";

// --- existing network client (unchanged) ---
const networkClient = {
  serverApi: config.SERVER_API,
  apiKey: localStorage.getItem("apiKey"),
  setApiKey(apiKey) { this.apiKey = apiKey; },
  async send(url, method = "GET", body = null) {
    url = `${this.serverApi}${url}`;
    const headers = { "Content-Type": "application/json" };
    if (this.apiKey) headers["X-Api-Key"] = `${this.apiKey}`;
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);
    const response = await fetch(url, options);
    const data = await response.json();
    return { response, data };
  },
  get(url) { return this.send(url); },
  post(url, body) { return this.send(url, "POST", body); },
  put(url, body) { return this.send(url, "PUT", body); },
  patch(url, body) { return this.send(url, "PATCH", body); },
  delete(url) { return this.send(url, "DELETE"); },
};

// ✅ Static export (no conditional export statements)
export const client = config.USE_LOCAL ? localClient : networkClient;
