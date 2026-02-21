import express from "express";
import cors from "cors";
import { ensureStore, readState, resetState, writeState } from "./store.js";

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: true
  })
);
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", async (_req, res) => {
  const state = await readState();
  res.json({
    ok: true,
    users: state.users.length,
    jobs: state.jobs.length,
    applicants: state.applicants.length
  });
});

app.get("/api/state", async (_req, res) => {
  const state = await readState();
  res.json(state);
});

app.put("/api/state", async (req, res) => {
  const next = await writeState(req.body || {});
  res.json({ ok: true, state: next });
});

app.post("/api/reset", async (_req, res) => {
  const state = await resetState();
  res.json({ ok: true, state });
});

ensureStore().then(() => {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`HireHub API running on http://localhost:${PORT}`);
  });
});
