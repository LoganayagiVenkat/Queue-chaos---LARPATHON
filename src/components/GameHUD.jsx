import React from "react";
import { CharacterAvatar } from "../characters.jsx";
import { PRIORITIES } from "../gameData.js";

export default function GameHUD({
  level,
  state,
  onSelectPatient,
  onAssignDoctor,
  onOpenCoach,
  onOpenHow,
  onPause,
  onQuit,
  onToggleSfx,
  sfxOn,
  onToggleBgm,
  bgmOn
}) {
  if (!state) return null;
  const pct = Math.min(100, (state.servedCount / Math.max(1, state.expectedTotal)) * 100);

  return (
    <>
      {/* TOP BAR HUD */}
      <div className="game-hud">
        <div className="hud-left">
          <div className="hud-taskbar">
            <div className="ht-top">
              <span style={{ color: level.theme.accent }}>{level.code} · {level.name}</span>
              <strong>{state.servedCount}/{state.expectedTotal}</strong>
            </div>
            <div className="ht-track">
              <div className="ht-fill" style={{ width: `${pct}%`, background: level.theme.accent }} />
            </div>
          </div>
        </div>

        <div className="hud-mid">
          <div className={`hstat ${state.remaining <= 15 ? "crit" : ""}`}>
            <small>TIME</small>
            <strong>{state.remainingText}</strong>
          </div>
          <div className="hstat">
            <small>QUEUE</small>
            <strong className="c-amber">{state.waiting.length}/{level.capacity}</strong>
          </div>
          <div className="hstat">
            <small>SUPPLY</small>
            <strong className={state.supply < 30 ? "c-red" : "c-teal"}>{state.supply}%</strong>
          </div>
          <div className="hstat">
            <small>RIPPLES</small>
            <strong className="c-red">{state.ripples}</strong>
          </div>
          <div className="hstat stress-box">
            <small>LOAD {state.stress}%</small>
            <div className="stress-bar"><div style={{ width: `${state.stress}%` }} /></div>
          </div>
        </div>

        <div className="hud-right">
          <button className="round-btn sm" onClick={onToggleBgm} title="Background Music">{bgmOn ? "🎵" : "🔇"}</button>
          <button className="round-btn sm" onClick={onToggleSfx} title="Sound Effects">{sfxOn ? "🔊" : "🔈"}</button>
          <button className="round-btn sm" onClick={onOpenHow} title="Quick Help">?</button>
          <button className="round-btn sm" onClick={onPause} title="Pause">⏸</button>
          <button className="round-btn sm danger" onClick={onQuit} title="Exit">✕</button>
        </div>
      </div>

      {/* BOTTLENECK WARNING RIBBON */}
      {state.bottleneck && (
        <div className={`hud-alert ${state.bottleneck.severity}`}>
          <span>🚨</span>
          <div>
            <strong>{state.bottleneck.title}</strong>
            <small>{state.bottleneck.message}</small>
          </div>
          <em>{state.bottleneck.suggestion}</em>
        </div>
      )}

      {/* BOTTOM DOCK: Matching Patient Avatars + Quick Doctor Assign + Coach */}
      <div className="game-bottom-dock">
        <div className="queue-strip">
          <div className="qs-label">
            <span>QUEUE</span>
            <small>Click/E</small>
          </div>
          <div className="qs-items">
            {state.waiting.length === 0 ? (
              <div className="qs-empty">Waiting area clear!</div>
            ) : (
              [...state.waiting]
                .sort((a, b) => PRIORITIES[b.priority].weight - PRIORITIES[a.priority].weight)
                .map((p) => {
                  const pm = PRIORITIES[p.priority];
                  const sel = state.selectedPatientId === p.id;
                  return (
                    <button
                      key={p.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", p.id);
                        e.dataTransfer.effectAllowed = "move";
                        onSelectPatient(p.id);
                      }}
                      className={`p-chip-card ${p.priority} ${sel ? "selected" : ""}`}
                      onClick={() => onSelectPatient(sel ? null : p.id)}
                      title={`${p.id}: ${p.complaint} — Drag to a doctor room!`}
                    >
                      <CharacterAvatar
                        skin={p.look.skin}
                        hair={p.look.hair}
                        hairStyle={p.look.hairStyle}
                        uniform={p.look.shirt}
                        glasses={p.look.glasses}
                        role="patient"
                        priority={p.priority}
                        size={26}
                      />
                      <div className="pcc-txt">
                        <strong>{p.id} <span style={{ color: pm.color }}>{pm.icon}{pm.shortLabel}</span></strong>
                        <small>{p.complaint}</small>
                      </div>
                    </button>
                  );
                })
            )}
          </div>
        </div>

        {/* Quick Assign Bar when a patient is selected or dragged */}
        {state.selectedPatientId && (
          <div className="quick-assign-bar">
            {state.doctors.map((d) => (
              <button
                key={d.id}
                className={`qa-btn ${d.roleCode} ${d.status}`}
                disabled={d.status !== "available"}
                onDragOver={(e) => { if (d.status === "available") e.preventDefault(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  const pid = e.dataTransfer.getData("text/plain");
                  if (pid) onSelectPatient(pid);
                  onAssignDoctor(d.id);
                }}
                onClick={() => onAssignDoctor(d.id)}
              >
                {d.name} ({d.roleCode === "emergency" ? "ER" : "GEN"})
                <small>{d.status === "available" ? "DROP / SEND" : d.status === "offline" ? "BREAK" : `${Math.ceil(d.remaining)}s`}</small>
              </button>
            ))}
          </div>
        )}

        <button className="coach-pill-btn" onClick={onOpenCoach}>
          <span>🤖</span>
          <div>
            <strong>AI COACH</strong>
            <small>{state.recs[0]?.text || "Live tips"}</small>
          </div>
        </button>
      </div>

      {/* Controls tiny hint */}
      <div className="controls-hint">
        <kbd>DRAG</kbd> Patients → Rooms · <kbd>WASD</kbd>/<kbd>ARROWS</kbd> Move · <kbd>E</kbd> Interact
      </div>
    </>
  );
}
