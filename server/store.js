import fs from "node:fs/promises";
import path from "node:path";

const DB_DIR = path.resolve(process.cwd(), "server", "data");
const DB_PATH = path.join(DB_DIR, "db.json");

const DEFAULT_STATE = {
  users: [],
  jobs: [],
  applicants: [],
  submissions: [],
  activities: [],
  todos: {},
  applicantNotes: [],
  notifications: [],
  messages: [],
  reports: [],
  tickets: []
};

function sanitizeState(raw) {
  return {
    ...DEFAULT_STATE,
    ...raw,
    users: Array.isArray(raw?.users) ? raw.users : [],
    jobs: Array.isArray(raw?.jobs) ? raw.jobs : [],
    applicants: Array.isArray(raw?.applicants) ? raw.applicants : [],
    submissions: Array.isArray(raw?.submissions) ? raw.submissions : [],
    activities: Array.isArray(raw?.activities) ? raw.activities : [],
    applicantNotes: Array.isArray(raw?.applicantNotes) ? raw.applicantNotes : [],
    notifications: Array.isArray(raw?.notifications) ? raw.notifications : [],
    messages: Array.isArray(raw?.messages) ? raw.messages : [],
    reports: Array.isArray(raw?.reports) ? raw.reports : [],
    tickets: Array.isArray(raw?.tickets) ? raw.tickets : [],
    todos: raw?.todos && typeof raw.todos === "object" ? raw.todos : {}
  };
}

export async function ensureStore() {
  await fs.mkdir(DB_DIR, { recursive: true });
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(DEFAULT_STATE, null, 2), "utf-8");
  }
}

export async function readState() {
  await ensureStore();
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    if (!raw.trim()) return DEFAULT_STATE;
    return sanitizeState(JSON.parse(raw));
  } catch {
    return DEFAULT_STATE;
  }
}

export async function writeState(state) {
  const sanitized = sanitizeState(state);
  await ensureStore();
  await fs.writeFile(DB_PATH, JSON.stringify(sanitized, null, 2), "utf-8");
  return sanitized;
}

export async function resetState() {
  await writeState(DEFAULT_STATE);
  return DEFAULT_STATE;
}
