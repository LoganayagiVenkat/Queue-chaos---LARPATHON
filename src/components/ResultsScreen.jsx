import React, { useState } from "react";

export default function ResultsScreen({ report, onReplay, onNextLevel, onMenu, hasNextLevel }) {
  const [tab, setTab] = useState("summary");
  if (!report) return null;

  const { summary, scoring, replay, rank } = report;
  const isWin = scoring.total >= 68;

  return (
    <div className="screen-sub results-bg">
      <div className="results-shell">
        <div className="res-header">
          <span className="pill-tag">{summary.levelName} · SHIFT COMPLETE</span>
          <h1 className={isWin ? "res-win" : "res-loss"}>{isWin ? "VICTORY!" : "SHIFT OVERLOADED"}</h1>
          {rank && <div className="rank-chip">🏆 LEADERBOARD RANK #{rank}</div>}
        </div>

        <div className="res-tabs">
          <button className={tab === "summary" ? "active" : ""} onClick={() => setTab("summary")}>📊 SCORE SUMMARY</button>
          <button className={tab === "replay" ? "active" : ""} onClick={() => setTab("replay")}>🔄 WHAT-IF REPLAY</button>
        </div>

        {tab === "summary" ? (
          <>
            <div className="res-hero">
              <div className={`grade-box grade-${scoring.grade.replace("/", "")}`}>
                <span>{scoring.grade}</span>
              </div>
              <div className="score-main">
                <strong>{scoring.total}<small>/100</small></strong>
                <span>{scoring.gradeTitle}</span>
              </div>
              <div className="res-metrics">
                <div><strong className="c-teal">{summary.servedCount}</strong><small>SERVED</small></div>
                <div><strong className="c-amber">{summary.waitingCount}</strong><small>WAITING</small></div>
                <div><strong className="c-cyan">{summary.avgWait.toFixed(1)}s</strong><small>AVG WAIT</small></div>
                <div><strong className="c-red">{summary.erAvgDelay.toFixed(1)}s</strong><small>ER DELAY</small></div>
                <div><strong className="c-purple">{summary.utilization}%</strong><small>UTIL</small></div>
                <div><strong className="c-red">{summary.ripples}</strong><small>RIPPLES</small></div>
              </div>
            </div>

            <div className="res-two-col">
              <div className="rbox good"><h4>✅ BEST DECISION</h4><p>{summary.bestDecision}</p></div>
              <div className="rbox bad"><h4>🌊 BIGGEST MISTAKE</h4><p>{summary.biggestMistake}</p></div>
            </div>

            <div className="breakdown-grid">
              {scoring.breakdown.map((b) => (
                <div key={b.label} className="bk-row">
                  <div className="bk-top"><span>{b.label}</span><strong>{b.value}</strong></div>
                  <div className={`bk-track ${b.neg ? "neg" : ""}`}>
                    <div style={{ width: `${Math.max(0, Math.min(100, b.pct))}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="replay-panel">
            <p className="replay-note">Simulated estimate comparing your actual shift against an optimal rule-based baseline (same arrivals &amp; doctor outages).</p>
            <div className="replay-grid">
              <div><small>AVG WAIT TIME</small><strong>{summary.avgWait.toFixed(1)}s</strong><span>Est. {replay.avgWait.toFixed(1)}s</span></div>
              <div><small>EMERGENCY DELAY</small><strong>{summary.erAvgDelay.toFixed(1)}s</strong><span>Est. {replay.erAvgDelay.toFixed(1)}s</span></div>
              <div><small>UTILIZATION</small><strong>{summary.utilization}%</strong><span>Est. {replay.utilization}%</span></div>
              <div><small>BOTTLENECKS</small><strong>{summary.bottleneckCount}</strong><span>Est. {replay.bottlenecks}</span></div>
            </div>
            <div className="replay-decisions">
              {summary.decisions.length === 0 ? (
                <div className="rbox good">No Emergency Room misallocations! Your routing kept ripples low.</div>
              ) : (
                summary.decisions.slice(0, 5).map((d, i) => (
                  <div key={i} className={`dec-card ${d.kind}`}>
                    <div><small>{d.kind === "mistake" ? "⚠ YOUR DECISION" : "✅ SMART MOVE"} ({d.time})</small>{d.yourDecision}</div>
                    <div><small>CONSEQUENCE</small>{d.consequence}</div>
                    <div><small>ALTERNATIVE</small>{d.betterAlternative}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="res-actions">
          <button className="gbtn gbtn-green" onClick={onReplay}>↺ REPLAY LEVEL</button>
          {hasNextLevel && <button className="gbtn gbtn-gold" onClick={onNextLevel}>🔥 NEXT LEVEL</button>}
          <button className="gbtn gbtn-dark" onClick={onMenu}>🏠 MAIN MENU</button>
        </div>
      </div>
    </div>
  );
}
