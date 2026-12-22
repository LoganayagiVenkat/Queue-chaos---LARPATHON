/* ==========================================================
   QUEUE CHAOS: THE RIPPLE EFFECT — Full-Stack Backend
   Node.js + Express.js + MongoDB (auto JSON fallback) + Socket.IO
   ========================================================== */

require("dotenv").config();
const path = require("path");
const fs = require("fs");
const http = require("http");
const https = require("https");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");

const rules = require("./gameRules");
const store = require("./store");

const PORT = Number(process.env.PORT) || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json({ limit: "256kb" }));

function sanitizeName(name) {
  const s = String(name || "OPS MANAGER")
    .toUpperCase()
    .replace(/[^A-Z0-9 ._-]/g, "")
    .trim()
    .slice(0, 18);
  return s || "OPS MANAGER";
}

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    if (!GEMINI_API_KEY) return reject(new Error("no-key"));
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.55, maxOutputTokens: 110 }
    });
    const req = https.request({
      hostname: "generativelanguage.googleapis.com",
      path: `/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) },
      timeout: 5000
    }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        try {
          const json = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) resolve(text);
          else reject(new Error("empty"));
        } catch (e) { reject(e); }
      });
    });
    req.on("timeout", () => { req.destroy(); reject(new Error("timeout")); });
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

// ---------- REST API ----------
app.get("/api/health", async (_req, res) => {
  const analytics = await store.getAnalytics();
  res.json({
    ok: true,
    service: "Queue Chaos Backend",
    storageMode: store.getMode(),
    aiEnabled: Boolean(GEMINI_API_KEY),
    totalShifts: analytics.totalShifts
  });
});

app.get("/api/config", (_req, res) => {
  res.json({
    ok: true,
    doctors: rules.DOCTORS,
    priorities: rules.PRIORITIES,
    levels: rules.LEVELS,
    scenarios: rules.SCENARIOS
  });
});

// Guest / Player registration
app.post("/api/player", async (req, res) => {
  try {
    const guestId = String(req.body.guestId || "guest-" + Date.now()).slice(0, 48);
    const player = await store.upsertPlayer({
      guestId,
      name: sanitizeName(req.body.name),
      characterId: String(req.body.characterId || "ops_jacket").slice(0, 24),
      outfitColor: /^#[0-9a-fA-F]{6}$/.test(req.body.outfitColor || "") ? req.body.outfitColor : "#22d3ee"
    });
    res.json({ ok: true, player });
  } catch (err) {
    res.status(400).json({ ok: false, error: "Could not save player profile" });
  }
});

// Create shift session
app.post("/api/sessions", async (req, res) => {
  try {
    const levelId = Math.max(1, Math.min(4, Number(req.body.levelId) || 1));
    const level = rules.LEVELS.find((l) => l.id === levelId) || rules.LEVELS[0];
    const sessionId = "shift-" + Date.now() + "-" + Math.floor(Math.random() * 9999);
    const session = await store.createSession({
      sessionId,
      guestId: String(req.body.guestId || "guest").slice(0, 48),
      playerName: sanitizeName(req.body.playerName),
      outfitColor: /^#[0-9a-fA-F]{6}$/.test(req.body.outfitColor || "") ? req.body.outfitColor : "#22d3ee",
      levelId: level.id,
      levelName: level.name,
      status: "active"
    });
    res.status(201).json({ ok: true, session, level });
  } catch (_) {
    res.status(400).json({ ok: false, error: "Failed to create session" });
  }
});

// Authoritative validation for patient assignment
app.post("/api/validate-assignment", (req, res) => {
  const { priority, doctorRoleCode } = req.body || {};
  res.json({ ok: true, ...rules.validateAssignment(priority, doctorRoleCode) });
});

// Complete shift, calculate authoritative score & What-If replay, save to DB
app.post("/api/sessions/:sessionId/complete", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const body = req.body || {};
    const levelId = Math.max(1, Math.min(4, Number(body.levelId) || 1));
    const level = rules.LEVELS.find((l) => l.id === levelId) || rules.LEVELS[0];

    const scoring = rules.computeAuthoritativeScore(body);
    const replay = rules.buildWhatIfReplay(level.duration, level.capacity, body.arrivals || [], body.outages || []);

    const saved = await store.completeSession(sessionId, {
      guestId: String(body.guestId || "guest").slice(0, 48),
      playerName: sanitizeName(body.playerName),
      outfitColor: /^#[0-9a-fA-F]{6}$/.test(body.outfitColor || "") ? body.outfitColor : "#22d3ee",
      levelId: level.id,
      levelName: level.name,
      score: scoring.total,
      grade: scoring.grade,
      servedCount: Number(body.servedCount) || 0,
      totalPatients: Number(body.totalPatients) || 0,
      waitingCount: Number(body.waitingCount) || 0,
      avgWait: Number(Number(body.avgWait || 0).toFixed(1)),
      erAvgDelay: Number(Number(body.erAvgDelay || 0).toFixed(1)),
      utilization: Math.round(Number(body.utilization) || 0),
      ripples: Number(body.ripples) || 0,
      bottlenecks: Number(body.bottleneckCount) || 0,
      tasksCompleted: Number(body.tasksCompleted) || 0,
      bestDecision: String(body.bestDecision || "").slice(0, 220),
      biggestMistake: String(body.biggestMistake || "").slice(0, 220)
    });

    const board = await store.getLeaderboard(level.id);
    const rank = board.findIndex((s) => s.sessionId === sessionId) + 1;

    // Broadcast updated leaderboard live over Socket.IO!
    io.emit("leaderboard:updated", { levelId: level.id, latest: saved });

    res.json({ ok: true, session: saved, scoring, replay, rank: rank || board.length });
  } catch (err) {
    res.status(400).json({ ok: false, error: "Could not complete session" });
  }
});

app.get("/api/leaderboard", async (req, res) => {
  const level = req.query.level || "all";
  const leaderboard = await store.getLeaderboard(level);
  const analytics = await store.getAnalytics();
  res.json({ ok: true, leaderboard, analytics });
});

app.get("/api/history", async (req, res) => {
  const guestId = req.query.guestId || null;
  const history = await store.getHistory(guestId);
  res.json({ ok: true, history });
});

// Optional server-side AI Coach endpoint with deterministic fallback
app.post("/api/coach", async (req, res) => {
  const ctx = req.body || {};
  if (GEMINI_API_KEY) {
    try {
      const prompt = [
        "You are a concise game coach inside Queue Chaos: The Ripple Effect, an educational hospital operations game (NOT real medical advice).",
        "Reply in 1–2 short energetic sentences (max 30 words) explaining the ripple effect or next best action.",
        `State: ${JSON.stringify(ctx).slice(0, 450)}`
      ].join(" ");
      const message = await callGemini(prompt);
      return res.json({ ok: true, source: "gemini", message });
    } catch (_) {}
  }

  let message = "Keep General patients in General Rooms so Dr. Sofia's Emergency Room stays ready for Red arrivals!";
  if (ctx.kind === "misallocation") {
    message = ctx.erWaiting
      ? "Ripple Alert! A Red Emergency was waiting while a non-emergency patient took the ER slot — route General cases to Gen Room 1 or 2!"
      : "Heads up! Putting a non-emergency patient in the Emergency Room removes your critical safety buffer.";
  } else if (ctx.kind === "summary") {
    message = (Number(ctx.score) || 0) >= 85
      ? "Outstanding shift! Fast prioritization and smart mini-task timing stopped bottlenecks cold."
      : "Focus on Red Emergency cases first and trigger Pharmacy / Doctor Room tasks to beat rising queues!";
  }
  res.json({ ok: true, source: "rules-engine", message });
});

// ---------- SOCKET.IO REAL-TIME LAYER ----------
io.on("connection", (socket) => {
  socket.emit("server:welcome", {
    storageMode: store.getMode(),
    aiEnabled: Boolean(GEMINI_API_KEY)
  });

  socket.on("session:join", ({ sessionId, playerName }) => {
    if (sessionId) socket.join(sessionId);
    socket.emit("session:joined", { sessionId, playerName });
  });

  socket.on("action:assign", (payload = {}) => {
    const check = rules.validateAssignment(payload.priority, payload.doctorRoleCode);
    socket.emit("action:validated", { ...payload, ...check });
  });

  socket.on("ripple:event", (payload = {}) => {
    if (payload.sessionId) {
      socket.to(payload.sessionId).emit("ripple:broadcast", payload);
    }
  });
});

// ---------- SERVE BUILT REACT + PHASER FRONTEND ----------
const distPath = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath, { etag: false, maxAge: 0 }));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api/")) return res.status(404).json({ ok: false });
    res.sendFile(path.join(distPath, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.send("<h2>Queue Chaos Backend is running!</h2><p>Run <code>npm run build</code> in the root folder, then refresh.</p>");
  });
}

(async () => {
  const dbStatus = await store.initDB(MONGODB_URI);
  server.listen(PORT, () => {
    console.log(`\n🏥 QUEUE CHAOS: THE RIPPLE EFFECT server running on http://localhost:${PORT}`);
    console.log(`   Storage: ${dbStatus.mode.toUpperCase()} | Socket.IO: ON | AI Coach: ${GEMINI_API_KEY ? "Gemini API" : "Built-in Rules Fallback"}\n`);
  });
})();
