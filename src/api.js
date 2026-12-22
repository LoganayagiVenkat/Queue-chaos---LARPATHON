/* ==========================================================
   API + Socket.IO Client Wrapper
   Gracefully degrades when backend is unavailable
   ========================================================== */

import { io } from "socket.io-client";

let socket = null;

export function getGuestId() {
  try {
    let id = localStorage.getItem("qc_guest_id");
    if (!id) {
      id = "guest-" + Date.now() + "-" + Math.floor(Math.random() * 9999);
      localStorage.setItem("qc_guest_id", id);
    }
    return id;
  } catch (_) {
    return "guest-local";
  }
}

export function connectSocket(handlers = {}) {
  try {
    if (!socket) {
      socket = io({ transports: ["websocket", "polling"], reconnectionAttempts: 4 });
    }
    if (handlers.onWelcome) socket.on("server:welcome", handlers.onWelcome);
    if (handlers.onLeaderboardUpdate) socket.on("leaderboard:updated", handlers.onLeaderboardUpdate);
    return socket;
  } catch (_) {
    return null;
  }
}

export function emitSocket(event, payload) {
  if (socket && socket.connected) socket.emit(event, payload);
}

async function req(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const api = {
  health: () => req("/api/health").catch(() => ({ ok: false, storageMode: "offline", aiEnabled: false })),
  savePlayer: (body) => req("/api/player", { method: "POST", body: JSON.stringify(body) }).catch(() => ({ ok: false })),
  createSession: (body) => req("/api/sessions", { method: "POST", body: JSON.stringify(body) }).catch(() => ({ ok: false })),
  completeSession: (sessionId, body) => req(`/api/sessions/${sessionId}/complete`, { method: "POST", body: JSON.stringify(body) }).catch(() => ({ ok: false })),
  leaderboard: (level = "all") => req(`/api/leaderboard?level=${encodeURIComponent(level)}`).catch(() => ({ ok: false, leaderboard: [], analytics: null })),
  history: (guestId) => req(`/api/history?guestId=${encodeURIComponent(guestId)}`).catch(() => ({ ok: false, history: [] })),
  coach: (body) => req("/api/coach", { method: "POST", body: JSON.stringify(body) }).catch(() => null)
};
