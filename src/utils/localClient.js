// src/utils/localClient.js
const STORAGE_KEY = "todos:v1";
const KEY_KEY = "apiKey";
const EMAIL_KEY = "userEmail";

function loadTodos() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveTodos(todos) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Shape helpers (match your server's { code, data, message } style)
function ok(data) { return { code: 200, data }; }
function err(message = "Lỗi", code = 401) { return { code, message }; }

// Minimal Response shim so your code can destructure {response, data}
function fakeResponse(status = 200) {
  return { ok: status >= 200 && status < 300, status };
}

export const localClient = {
  apiKey: localStorage.getItem(KEY_KEY),

  setApiKey(apiKey) {
    this.apiKey = apiKey;
    if (apiKey) localStorage.setItem(KEY_KEY, apiKey);
  },

  async get(url) {
    // /api-key/?email=...
    if (url.startsWith("/api-key/")) {
      const email = new URLSearchParams(url.split("?")[1]).get("email");
      if (!email) return { response: fakeResponse(400), data: err("Missing email", 400) };
      // generate/stash an apiKey; allow any email
      const apiKey = "local_" + newId();
      localStorage.setItem(KEY_KEY, apiKey);
      localStorage.setItem(EMAIL_KEY, email);
      return { response: fakeResponse(), data: ok({ apiKey }) };
    }

    // /todos or /todos?query=...
    // /todos or /todos?query=... /todos?todo=... /todos?q=...
    if (url.startsWith("/todos")) {
    const todos = loadTodos();

    // Parse query string
    const qs = url.includes("?") ? new URLSearchParams(url.split("?")[1]) : null;

    // Accept multiple param names
    const q =
        (qs && (qs.get("query") || qs.get("todo") || qs.get("q"))) || "";

    // If there is a query, filter case-insensitively by text
    let list = todos;
    if (q && q.trim()) {
        const needle = q.toLowerCase();
        list = todos.filter(t => (t.todo || "").toLowerCase().includes(needle));
    }

    return { response: fakeResponse(), data: ok({ listTodo: list }) };
    }


    return { response: fakeResponse(404), data: err("Not found", 404) };
  },

  async post(url, body) {
    if (url === "/todos") {
      if (!this.apiKey) return { response: fakeResponse(401), data: err("Unauthorized") };
      const todos = loadTodos();
      const todoText = (body?.todo ?? "").trim();
      if (!todoText) return { response: fakeResponse(400), data: err("Missing todo", 400) };
      const now = Date.now();
      const doc = {
        _id: newId(),
        todo: todoText,
        isCompleted: false,
        createdAt: now,
        updatedAt: now,
      };
      todos.push(doc);
      saveTodos(todos);
      return { response: fakeResponse(), data: ok(doc) };
    }
    return { response: fakeResponse(404), data: err("Not found", 404) };
  },

  async patch(url, body) {
    // /todos/:id
    // Match /todos/:id (id = anything up to next slash or end)
    const m = url.match(/^\/todos\/([^/?#]+)$/);  // ✅ correct

    if (m) {
      const id = m[1];
      const todos = loadTodos();
      const idx = todos.findIndex(t => t._id === id);
      if (idx === -1) return { response: fakeResponse(404), data: err("Not found", 404) };
      const prev = todos[idx];
      const next = {
        ...prev,
        ...(body?.todo !== undefined ? { todo: body.todo } : {}),
        ...(body?.isCompleted !== undefined ? { isCompleted: !!body.isCompleted } : {}),
        updatedAt: Date.now(),
      };
      todos[idx] = next;
      saveTodos(todos);
      return { response: fakeResponse(), data: ok(next) };
    }
    return { response: fakeResponse(404), data: err("Not found", 404) };
  },

  async delete(url) {
    // /todos/:id
    // Match /todos/:id (id = anything up to next slash or end)
    const m = url.match(/^\/todos\/([^/?#]+)$/);  // ✅ correct

    if (m) {
      const id = m[1];
      const todos = loadTodos().filter(t => t._id !== id);
      saveTodos(todos);
      return { response: fakeResponse(), data: ok({ deleted: id }) };
    }
    return { response: fakeResponse(404), data: err("Not found", 404) };
  },
};
