import React from "react";
import { CharacterAvatar } from "../characters.jsx";
import { DOCTORS } from "../gameData.js";

export default function MainMenu({ player, serverStatus, onPlay, onCharSelect, onHow, onBoard, onHistory, onSettings }) {
  return (
    <div className="screen-menu">
      {/* Animated hospital corridor background */}
      <div className="menu-bg" aria-hidden="true">
        <div className="menu-grid" />
        <div className="menu-glow g1" />
        <div className="menu-glow g2" />
        <div className="menu-cross c1">＋</div>
        <div className="menu-cross c2">＋</div>
        <div className="menu-cross c3">＋</div>
        <div className="menu-floaters">
          {DOCTORS.map((d, i) => (
            <div key={d.id} className={`menu-floater f${i + 1}`}>
              <CharacterAvatar {...d.appearance} size={74} />
            </div>
          ))}
        </div>
      </div>

      {/* Top utility bar */}
      <div className="menu-top">
        <div className={`status-pill ${serverStatus.ok ? "online" : ""}`}>
          <span className="dot" />
          <span>
            {serverStatus.ok
              ? `SERVER LIVE · ${serverStatus.storageMode.toUpperCase()}${serverStatus.aiEnabled ? " · GEMINI AI" : ""}`
              : "LOCAL PLAY MODE"}
          </span>
        </div>
        <div className="menu-top-right">
          <button className="player-chip" onClick={onCharSelect}>
            <CharacterAvatar
              skin="#e8b893"
              hair="#211f2e"
              uniform={player.color}
              coat={player.outfit.coat}
              accessory={player.outfit.accessory}
              role="player"
              size={30}
            />
            <span>{player.name}</span>
          </button>
          <button className="round-btn" onClick={onSettings} title="Settings & Sound">⚙</button>
        </div>
      </div>

      {/* Center hero */}
      <div className="menu-center">
        <div className="eyebrow">INTERACTIVE 2D HOSPITAL STRATEGY GAME</div>
        <h1 className="hero-title">
          <span className="w">QUEUE</span> <span className="r">CHAOS</span>
        </h1>
        <div className="hero-sub">THE RIPPLE EFFECT</div>
        <p className="hero-tag">"One decision can change the entire hospital."</p>

        <div className="menu-actions">
          <button className="gbtn gbtn-green gbtn-xl" onClick={onPlay}>▶ PLAY GAME</button>
          <div className="menu-row">
            <button className="gbtn gbtn-cyan" onClick={onCharSelect}>🧑‍⚕ CHARACTER</button>
            <button className="gbtn gbtn-dark" onClick={onHow}>? HOW TO PLAY</button>
            <button className="gbtn gbtn-gold" onClick={onBoard}>🏆 LEADERBOARD</button>
            <button className="gbtn gbtn-dark" onClick={onHistory}>📜 HISTORY</button>
          </div>
        </div>

        <div className="edu-note">
          <span>SIMULATION</span> Educational hospital operations game — fictional patients & predefined priorities, not clinical triage.
        </div>
      </div>
    </div>
  );
}
