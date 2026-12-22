/* ==========================================================
   Dual Storage Layer: MongoDB (Mongoose) when connected,
   automatic persistent JSON fallback when MongoDB unavailable.
   ========================================================== */

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { Player, GameSession } = require("./models");

const DATA_DIR = path.join(__dirname, "data");
const FILE_PATH = path.join(DATA_DIR, "store.json");

let usingMongo = false;

function ensureFileStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE_PATH)) {
    const seed = {
      players: [],
      sessions: [
        {
          sessionId: "seed-1",
          guestId: "demo-1",
          playerName: "MAYA OPS",
          outfitColor: "#14b8a6",
          levelId: 1,
          levelName: "THE RUSH HOUR",
          status: "completed",
          score: 91,
          grade: "S",
          servedCount: 15,
          totalPatients: 16,
          waitingCount: 1,
          avgWait: 4.5,
          erAvgDelay: 0.8,
          utilization: 74,
          ripples: 1,
          bottlenecks: 1,
          tasksCompleted: 3,
          createdAt: new Date().toISOString()
        },
        {
          sessionId: "seed-2",
          guestId: "demo-2",
          playerName: "DR. LIAM",
          outfitColor: "#0284c7",
          levelId: 2,
          levelName: "DOCTOR SHORTAGE",
          status: "completed",
          score: 82,
          grade: "A",
          servedCount: 15,
          totalPatients: 17,
          waitingCount: 2,
          avgWait: 6.9,
          erAvgDelay: 1.9,
          utilization: 79,
          ripples: 2,
          bottlenecks: 2,
          tasksCompleted: 3,
          createdAt: new Date().toISOString()
        },
        {
          sessionId: "seed-3",
          guestId: "demo-3",
          playerName: "NIGHT SHIFT",
          outfitColor: "#a855f7",
          levelId: 3,
          levelName: "EMERGENCY SURGE",
          status: "completed",
          score: 71,
          grade: "A",
          servedCount: 14,
          totalPatients: 19,
          waitingCount: 5,
          avgWait: 9.2,
          erAvgDelay: 3.4,
          utilization: 84,
          ripples: 3,
          bottlenecks: 3,
          tasksCompleted: 2,
          createdAt: new Date().toISOString()
        }
      ]
    };
    fs.writeFileSync(FILE_PATH, JSON.stringify(seed, null, 2), "utf8");
  }
}

function readFileStore() {
  ensureFileStore();
  try { return JSON.parse(fs.readFileSync(FILE_PATH, "utf8")); }
  catch (_) { return { players: [], sessions: [] }; }
}

function writeFileStore(data) {
  ensureFileStore();
  fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2), "utf8");
}

async function initDB(mongoUri) {
  ensureFileStore();
  if (!mongoUri) {
    usingMongo = false;
    return { mode: "json-fallback" };
  }
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
    usingMongo = true;
    return { mode: "mongodb" };
  } catch (_) {
    usingMongo = false;
    return { mode: "json-fallback" };
  }
}

function getMode() {
  return usingMongo ? "mongodb" : "json-fallback";
}

async function upsertPlayer(playerData) {
  if (usingMongo) {
    return Player.findOneAndUpdate(
      { guestId: playerData.guestId },
      { $set: playerData },
      { upsert: true, new: true }
    ).lean();
  }
  const db = readFileStore();
  let p = db.players.find((x) => x.guestId === playerData.guestId);
  if (p) Object.assign(p, playerData);
  else {
    p = { ...playerData, bestScore: 0, shiftsPlayed: 0, createdAt: new Date().toISOString() };
    db.players.push(p);
  }
  writeFileStore(db);
  return p;
}

async function createSession(session) {
  if (usingMongo) {
    return (await GameSession.create(session)).toObject();
  }
  const db = readFileStore();
  const s = { ...session, createdAt: new Date().toISOString() };
  db.sessions.push(s);
  writeFileStore(db);
  return s;
}

async function completeSession(sessionId, update) {
  if (usingMongo) {
    const doc = await GameSession.findOneAndUpdate(
      { sessionId },
      { $set: { ...update, status: "completed", completedAt: new Date() } },
      { upsert: true, new: true }
    ).lean();
    if (update.guestId) {
      const player = await Player.findOne({ guestId: update.guestId });
      if (player) {
        player.shiftsPlayed = (player.shiftsPlayed || 0) + 1;
        player.bestScore = Math.max(player.bestScore || 0, update.score || 0);
        await player.save();
      }
    }
    return doc;
  }
  const db = readFileStore();
  let s = db.sessions.find((x) => x.sessionId === sessionId);
  if (s) Object.assign(s, update, { status: "completed", completedAt: new Date().toISOString() });
  else {
    s = { sessionId, ...update, status: "completed", completedAt: new Date().toISOString() };
    db.sessions.push(s);
  }
  if (update.guestId) {
    const p = db.players.find((x) => x.guestId === update.guestId);
    if (p) {
      p.shiftsPlayed = (p.shiftsPlayed || 0) + 1;
      p.bestScore = Math.max(p.bestScore || 0, update.score || 0);
    }
  }
  writeFileStore(db);
  return s;
}

async function getLeaderboard(levelId = "all") {
  if (usingMongo) {
    const filter = { status: "completed" };
    if (levelId !== "all") filter.levelId = Number(levelId);
    return GameSession.find(filter).sort({ score: -1, avgWait: 1 }).limit(15).lean();
  }
  const db = readFileStore();
  let list = db.sessions.filter((s) => s.status === "completed");
  if (levelId !== "all") list = list.filter((s) => Number(s.levelId) === Number(levelId));
  return list.sort((a, b) => b.score - a.score || a.avgWait - b.avgWait).slice(0, 15);
}

async function getHistory(guestId = null) {
  if (usingMongo) {
    const filter = { status: "completed" };
    if (guestId) filter.guestId = guestId;
    return GameSession.find(filter).sort({ completedAt: -1 }).limit(12).lean();
  }
  const db = readFileStore();
  let list = db.sessions.filter((s) => s.status === "completed");
  if (guestId) list = list.filter((s) => s.guestId === guestId);
  return list.sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt)).slice(0, 12);
}

async function getAnalytics() {
  const all = await getLeaderboard("all");
  const count = all.length || 1;
  return {
    totalShifts: all.length,
    totalPatientsServed: all.reduce((s, x) => s + (x.servedCount || 0), 0),
    avgScore: Math.round(all.reduce((s, x) => s + (x.score || 0), 0) / count),
    avgErDelay: Number((all.reduce((s, x) => s + (x.erAvgDelay || 0), 0) / count).toFixed(1)),
    storageMode: getMode()
  };
}

module.exports = {
  initDB,
  getMode,
  upsertPlayer,
  createSession,
  completeSession,
  getLeaderboard,
  getHistory,
  getAnalytics
};
