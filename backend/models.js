const mongoose = require("mongoose");

const PlayerSchema = new mongoose.Schema({
  guestId: { type: String, required: true, unique: true },
  name: { type: String, default: "OPS MANAGER" },
  characterId: { type: String, default: "ops_jacket" },
  outfitColor: { type: String, default: "#22d3ee" },
  bestScore: { type: Number, default: 0 },
  shiftsPlayed: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const GameSessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true },
  guestId: { type: String, default: "guest" },
  playerName: { type: String, default: "OPS MANAGER" },
  outfitColor: { type: String, default: "#22d3ee" },
  levelId: { type: Number, default: 1 },
  levelName: { type: String, default: "THE RUSH HOUR" },
  status: { type: String, enum: ["active", "completed"], default: "active" },
  score: { type: Number, default: 0 },
  grade: { type: String, default: "B/C" },
  servedCount: { type: Number, default: 0 },
  totalPatients: { type: Number, default: 0 },
  waitingCount: { type: Number, default: 0 },
  avgWait: { type: Number, default: 0 },
  erAvgDelay: { type: Number, default: 0 },
  utilization: { type: Number, default: 0 },
  ripples: { type: Number, default: 0 },
  bottlenecks: { type: Number, default: 0 },
  tasksCompleted: { type: Number, default: 0 },
  bestDecision: { type: String, default: "" },
  biggestMistake: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

module.exports = {
  Player: mongoose.models.Player || mongoose.model("Player", PlayerSchema),
  GameSession: mongoose.models.GameSession || mongoose.model("GameSession", GameSessionSchema)
};
