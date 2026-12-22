import React from "react";

export function HowToPlayModal({ onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="gmodal wide" onClick={(e) => e.stopPropagation()}>
        <div className="gmodal-head">
          <h2>? HOW TO PLAY &amp; SIMPLE RULES</h2>
          <button className="close-x" onClick={onClose}>✕</button>
        </div>

        <div className="guide-grid">
          <div className="guide-step">
            <span className="gnum">1</span>
            <h4>MOVE &amp; INTERACT</h4>
            <p>Use <kbd>WASD</kbd> or <kbd>Arrow Keys</kbd> to walk your manager around all 6 hospital rooms. Press <kbd>E</kbd> (or click directly) to pick up patients &amp; use consoles.</p>
          </div>
          <div className="guide-step">
            <span className="gnum">2</span>
            <h4>MATCH PATIENT PRIORITY</h4>
            <p>
              <strong className="c-red">🚨 RED (Emergency)</strong> → <strong>Emergency Room</strong> (Dr. Sofia)<br />
              <strong className="c-amber">⚠ ORANGE (Urgent)</strong> → <strong>Gen Room 1 or 2</strong><br />
              <strong className="c-teal">✓ TEAL (Routine)</strong> → <strong>Gen Room 1 or 2</strong>
            </p>
          </div>
          <div className="guide-step">
            <span className="gnum">3</span>
            <h4>AVOID THE RIPPLE EFFECT</h4>
            <p>If you put a Routine/Urgent patient in the <strong>Emergency Room</strong>, it gets blocked! When a Red Emergency arrives next, stress spikes &amp; you lose score.</p>
          </div>
          <div className="guide-step">
            <span className="gnum">4</span>
            <h4>COMPLETE 3 MINI-TASKS</h4>
            <p>
              <strong>📋 Reception:</strong> Fast badge check-in (+bonus)<br />
              <strong>💊 Pharmacy:</strong> Restock crates before speed drops!<br />
              <strong>☕ Doctor Room:</strong> Page resting doctors back early!
            </p>
          </div>
        </div>

        <div className="room-legend">
          <span><strong>RECEPTION</strong> Check-in</span>
          <span><strong>WAITING AREA</strong> Patient queue</span>
          <span><strong>GEN ROOM 1 &amp; 2</strong> Routine/Urgent</span>
          <span><strong>EMERGENCY ROOM</strong> Critical</span>
          <span><strong>PHARMACY</strong> Supplies</span>
          <span><strong>DOCTOR ROOM</strong> Break/Recovery</span>
        </div>

        <div className="edu-strip">
          Educational hospital operations game using fictional scenarios &amp; predefined urgencies — NOT medical diagnosis or clinical triage.
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({ sfxOn, bgmOn, onToggleSfx, onToggleBgm, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="gmodal compact" onClick={(e) => e.stopPropagation()}>
        <div className="gmodal-head">
          <h2>⚙ SETTINGS</h2>
          <button className="close-x" onClick={onClose}>✕</button>
        </div>
        <div className="setting-row">
          <div><strong>Sound Effects (SFX)</strong><small>Alerts, clicks, completion chimes</small></div>
          <button className={`gbtn gbtn-sm ${sfxOn ? "gbtn-green" : "gbtn-dark"}`} onClick={onToggleSfx}>{sfxOn ? "ON" : "OFF"}</button>
        </div>
        <div className="setting-row">
          <div><strong>Background Music</strong><small>Gentle ambient game loop</small></div>
          <button className={`gbtn gbtn-sm ${bgmOn ? "gbtn-cyan" : "gbtn-dark"}`} onClick={onToggleBgm}>{bgmOn ? "ON" : "OFF"}</button>
        </div>
      </div>
    </div>
  );
}

export function CoachModal({ state, coachOverride, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="gmodal" onClick={(e) => e.stopPropagation()}>
        <div className="gmodal-head">
          <h2>🤖 HOSPITAL AI COACH</h2>
          <button className="close-x" onClick={onClose}>✕</button>
        </div>
        <div className="coach-box">
          <small>{coachOverride?.source || state?.coachSub || "LIVE ENGINE"}</small>
          <p>{coachOverride?.message || state?.coachText}</p>
        </div>
        {state && (
          <>
            <h4 className="sec-lbl">⚡ QUEUE INTELLIGENCE</h4>
            <div className="mini-list">
              {state.recs.map((r, i) => <div key={i} className={`ml-item ${r.tone}`}>{r.text}</div>)}
            </div>
            <h4 className="sec-lbl">🌊 RIPPLE EVENT LOG</h4>
            <div className="mini-list">
              {state.eventLog.slice(0, 6).map((e, i) => <div key={i} className={`ml-item ${e.type}`}><strong>{e.time}</strong> {e.text}</div>)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function LeaderboardModal({ data, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="gmodal wide" onClick={(e) => e.stopPropagation()}>
        <div className="gmodal-head">
          <h2>🏆 LEADERBOARD</h2>
          <button className="close-x" onClick={onClose}>✕</button>
        </div>
        {!data?.ok ? (
          <p className="muted-msg">Backend offline — run <code>npm start</code> to view persistent scores.</p>
        ) : (
          <>
            {data.analytics && (
              <div className="analytics-strip">
                <div><strong>{data.analytics.totalShifts}</strong><small>SHIFTS</small></div>
                <div><strong>{data.analytics.totalPatientsServed}</strong><small>SERVED</small></div>
                <div><strong>{data.analytics.avgScore}</strong><small>AVG SCORE</small></div>
                <div><strong>{data.analytics.storageMode}</strong><small>DB MODE</small></div>
              </div>
            )}
            <table className="lb-table">
              <thead>
                <tr><th>#</th><th>MANAGER</th><th>LEVEL</th><th>SCORE</th><th>SERVED</th><th>AVG WAIT</th><th>ER DELAY</th></tr>
              </thead>
              <tbody>
                {data.leaderboard.map((row, idx) => (
                  <tr key={row.sessionId || idx}>
                    <td><strong>#{idx + 1}</strong></td>
                    <td><span className="lb-dot" style={{ background: row.outfitColor || "#22d3ee" }} />{row.playerName}</td>
                    <td>L{row.levelId}</td>
                    <td className="c-cyan"><strong>{row.score} ({row.grade})</strong></td>
                    <td>{row.servedCount}/{row.totalPatients}</td>
                    <td>{Number(row.avgWait || 0).toFixed(1)}s</td>
                    <td className="c-red">{Number(row.erAvgDelay || 0).toFixed(1)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}

export function HistoryModal({ data, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="gmodal" onClick={onClose}>
        <div className="gmodal-head">
          <h2>📜 SHIFT HISTORY</h2>
          <button className="close-x" onClick={onClose}>✕</button>
        </div>
        {!data?.ok || !data.history?.length ? (
          <p className="muted-msg">No saved shifts yet. Finish a shift to record your history!</p>
        ) : (
          <div className="mini-list">
            {data.history.map((h, i) => (
              <div key={h.sessionId || i} className="ml-item good">
                <strong>LVL {h.levelId} · {h.levelName}</strong> — Score {h.score} ({h.grade}) · Served {h.servedCount}/{h.totalPatients}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
