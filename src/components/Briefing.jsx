import React from "react";
import { CharacterAvatar } from "../characters.jsx";
import { LEVELS, DOCTORS } from "../gameData.js";
import { audio } from "../audio.js";

export default function Briefing({ selectedLevel, onSelectLevel, onStart, onBack }) {
  const lvl = selectedLevel;
  return (
    <div className="screen-sub" style={{ background: `radial-gradient(circle at 50% 25%, ${lvl.theme.floorWait}, #070b14 75%)` }}>
      <div className="sub-top">
        <button className="gbtn gbtn-sm gbtn-dark" onClick={onBack}>← MENU</button>
        <div className="sub-heading">MISSION BRIEFING</div>
        <div style={{ width: 88 }} />
      </div>

      {/* 4 DISTINCT LEVEL CARDS */}
      <div className="levels-grid">
        {LEVELS.map((item) => (
          <button
            key={item.id}
            className={`lvl-card ${item.id === lvl.id ? "active" : ""}`}
            style={{ "--lvl-accent": item.theme.accent }}
            onClick={() => { audio.click(); onSelectLevel(item); }}
          >
            <div className="lvl-swatch" style={{ background: item.theme.accent }} />
            <div className="lvl-top">
              <span>{item.code}</span>
              <small>{item.difficulty}</small>
            </div>
            <strong>{item.name}</strong>
            <em>{item.tagline}</em>
          </button>
        ))}
      </div>

      <div className="brief-card" style={{ borderColor: lvl.theme.accent }}>
        <div className="brief-main">
          <span className="pill-tag" style={{ background: lvl.theme.accent }}>{lvl.theme.label}</span>
          <h2>SURVIVE THE HOSPITAL SHIFT</h2>
          <p>{lvl.description}</p>

          <div className="brief-stats-row">
            <div><strong>{lvl.duration}s</strong><small>DURATION</small></div>
            <div><strong>{lvl.basePatients}+</strong><small>PATIENTS</small></div>
            <div><strong>{lvl.capacity}</strong><small>MAX QUEUE</small></div>
            <div><strong>{lvl.startSupply}%</strong><small>PHARMACY</small></div>
            <div><strong>{lvl.events.length}</strong><small>EVENTS</small></div>
          </div>

          {lvl.startDoctorOffline && (
            <div className="start-warning">
              ⚠ Starts with <strong>{DOCTORS.find((d) => d.id === lvl.startDoctorOffline.docId)?.name}</strong> resting in the Doctor Room!
            </div>
          )}

          <div className="brief-docs">
            {DOCTORS.map((d) => {
              const isOff = lvl.startDoctorOffline?.docId === d.id;
              return (
                <div key={d.id} className={`bdoc ${isOff ? "resting" : ""}`}>
                  <CharacterAvatar {...d.appearance} size={46} />
                  <div>
                    <strong>{d.name}</strong>
                    <small>{isOff ? "Starts On Break" : d.specialty}</small>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button className="gbtn gbtn-green gbtn-xl" onClick={() => { audio.click(); onStart(lvl); }}>
          ⚡ START {lvl.code}: {lvl.name}
        </button>
      </div>
    </div>
  );
}
