import React, { useEffect, useRef, useState } from "react";
import { LEVELS, OUTFITS, OUTFIT_COLORS } from "./gameData.js";
import { HospitalGameController } from "./PhaserHospital.js";
import { api, connectSocket, emitSocket, getGuestId } from "./api.js";
import { audio } from "./audio.js";

import MainMenu from "./components/MainMenu.jsx";
import CharacterSelect from "./components/CharacterSelect.jsx";
import Briefing from "./components/Briefing.jsx";
import GameHUD from "./components/GameHUD.jsx";
import MiniTaskModal from "./components/MiniTaskModal.jsx";
import ResultsScreen from "./components/ResultsScreen.jsx";
import {
  HowToPlayModal,
  SettingsModal,
  CoachModal,
  LeaderboardModal,
  HistoryModal
} from "./components/Modals.jsx";

function loadPlayer() {
  try {
    const raw = localStorage.getItem("qc_player");
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: parsed.name || "OPS MANAGER",
        outfit: OUTFITS.find((o) => o.id === parsed.outfitId) || OUTFITS[0],
        color: parsed.color || OUTFIT_COLORS[0].hex
      };
    }
  } catch (_) {}
  return { name: "OPS MANAGER", outfit: OUTFITS[0], color: OUTFIT_COLORS[0].hex };
}

export default function App() {
  const [screen, setScreen] = useState("menu"); // menu | char | briefing | game | results
  const [player, setPlayer] = useState(loadPlayer);
  const [selectedLevel, setSelectedLevel] = useState(LEVELS[0]);
  const [serverStatus, setServerStatus] = useState({ ok: false, storageMode: "offline", aiEnabled: false });
  const [sessionId, setSessionId] = useState(null);

  const [gameState, setGameState] = useState(null);
  const [activeTask, setActiveTask] = useState(null);
  const [eventBanner, setEventBanner] = useState(null);
  const [paused, setPaused] = useState(false);
  const [coachOverride, setCoachOverride] = useState(null);
  const [report, setReport] = useState(null);

  // Modals
  const [modal, setModal] = useState(null); // how | settings | coach | board | history
  const [boardData, setBoardData] = useState(null);
  const [historyData, setHistoryData] = useState(null);

  // Audio state
  const [sfxOn, setSfxOn] = useState(audio.sfxOn);
  const [bgmOn, setBgmOn] = useState(audio.bgmOn);

  const phaserHostRef = useRef(null);
  const gameCtrlRef = useRef(null);
  const eventTimerRef = useRef(null);
  const guestIdRef = useRef(getGuestId());

  useEffect(() => {
    api.health().then((h) => setServerStatus(h));
    connectSocket({
      onWelcome: (info) => setServerStatus((s) => ({ ...s, ok: true, ...info })),
      onLeaderboardUpdate: () => {
        if (modal === "board") api.leaderboard("all").then(setBoardData);
      }
    });
    return () => {
      audio.stopMusic();
      gameCtrlRef.current?.destroy();
    };
  }, []);

  // Mount Phaser game whenever entering "game" screen
  useEffect(() => {
    if (screen !== "game" || !phaserHostRef.current) return;
    if (gameCtrlRef.current) gameCtrlRef.current.destroy();

    setPaused(false);
    setActiveTask(null);
    setCoachOverride(null);
    if (bgmOn) audio.startMusic();

    const ctrl = new HospitalGameController(phaserHostRef.current, {
      level: selectedLevel,
      playerConfig: player,
      callbacks: {
        onState: (st) => setGameState(st),
        onEvent: (meta) => {
          setEventBanner(meta);
          clearTimeout(eventTimerRef.current);
          eventTimerRef.current = setTimeout(() => setEventBanner(null), 2800);
        },
        onOpenTask: (task) => setActiveTask(task),
        onCoachEvent: async (ctx) => {
          emitSocket("ripple:event", { sessionId, ...ctx });
          const res = await api.coach(ctx);
          if (res?.ok && res.message) {
            setCoachOverride({ source: res.source === "gemini" ? "GEMINI AI COACH" : "SERVER AI COACH", message: res.message });
          }
        },
        onEnd: async (summary) => {
          audio.stopMusic();
          // Submit to authoritative backend (with graceful local fallback scoring)
          let resp = null;
          if (sessionId) {
            resp = await api.completeSession(sessionId, {
              ...summary,
              guestId: guestIdRef.current,
              playerName: player.name,
              outfitColor: player.color
            });
          }

          if (resp?.ok) {
            setReport({ summary, scoring: resp.scoring, replay: resp.replay, rank: resp.rank });
          } else {
            // Offline fallback score mirrors backend rules cleanly
            const servedPts = Math.round(Math.min(35, ((summary.servedCount + summary.inServiceCount * 0.5) / Math.max(1, summary.totalPatients)) * 35));
            const waitPts = Math.round(Math.max(0, Math.min(25, 25 - Math.max(0, summary.avgWait - 6) * 1.1)));
            const erPts = Math.round(Math.max(0, Math.min(20, 20 - Math.max(0, summary.erAvgDelay - 2.5) * 1.5)));
            const utilPts = Math.round(Math.min(20, (summary.utilization / 65) * 20));
            const taskBonus = Math.min(10, summary.tasksCompleted * 3);
            const pen = summary.misallocations * 7 + summary.erRippleDelays * 8 + Math.min(10, summary.bottleneckCount * 2) + Math.min(10, Math.round(summary.overloadSeconds * 1.4));
            const total = Math.max(0, Math.min(100, Math.round(servedPts + waitPts + erPts + utilPts + taskBonus - pen)));
            const grade = total >= 85 ? "S" : total >= 68 ? "A" : "B/C";
            setReport({
              summary,
              rank: null,
              scoring: {
                total,
                grade,
                gradeTitle: total >= 85 ? "Hospital Hero" : total >= 68 ? "Excellent Manager" : "Needs Improvement",
                breakdown: [
                  { label: "Patients Served", value: `${servedPts}/35`, pct: (servedPts / 35) * 100, neg: false },
                  { label: "Avg Wait Control", value: `${waitPts}/25`, pct: (waitPts / 25) * 100, neg: false },
                  { label: "ER Response Time", value: `${erPts}/20`, pct: (erPts / 20) * 100, neg: false },
                  { label: "Doctor Utilization", value: `${utilPts}/20`, pct: (utilPts / 20) * 100, neg: false },
                  { label: "Mini-Task Bonus", value: `+${taskBonus}`, pct: Math.min(100, taskBonus * 10), neg: false },
                  { label: "Ripple Penalties", value: `-${pen}`, pct: Math.min(100, pen * 3), neg: true }
                ]
              },
              replay: {
                avgWait: Math.max(1.5, summary.avgWait * 0.72),
                erAvgDelay: Math.max(0.4, summary.erAvgDelay * 0.45),
                utilization: Math.min(95, summary.utilization + 6),
                bottlenecks: Math.max(0, summary.bottleneckCount - 1)
              }
            });
          }
          setScreen("results");
        }
      }
    });

    gameCtrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      gameCtrlRef.current = null;
    };
  }, [screen, selectedLevel.id]);

  // Escape key pauses during active shift
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (modal) { setModal(null); return; }
      if (activeTask) { gameCtrlRef.current?.cancelTask(); setActiveTask(null); return; }
      if (screen === "game") {
        setPaused((prev) => {
          const next = !prev;
          gameCtrlRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, activeTask, screen]);

  const handleConfirmCharacter = async (nextPlayer) => {
    setPlayer(nextPlayer);
    try {
      localStorage.setItem("qc_player", JSON.stringify({
        name: nextPlayer.name,
        outfitId: nextPlayer.outfit.id,
        color: nextPlayer.color
      }));
    } catch (_) {}
    await api.savePlayer({
      guestId: guestIdRef.current,
      name: nextPlayer.name,
      characterId: nextPlayer.outfit.id,
      outfitColor: nextPlayer.color
    });
    setScreen("menu");
  };

  const handleStartLevel = async (lvl) => {
    setSelectedLevel(lvl);
    const s = await api.createSession({
      guestId: guestIdRef.current,
      playerName: player.name,
      outfitColor: player.color,
      levelId: lvl.id
    });
    const sid = s?.ok ? s.session.sessionId : null;
    setSessionId(sid);
    if (sid) emitSocket("session:join", { sessionId: sid, playerName: player.name });
    setScreen("game");
  };

  const handleOpenBoard = async () => {
    audio.click();
    setModal("board");
    const data = await api.leaderboard("all");
    setBoardData(data);
  };

  const handleOpenHistory = async () => {
    audio.click();
    setModal("history");
    const data = await api.history(guestIdRef.current);
    setHistoryData(data);
  };

  const toggleSfx = () => setSfxOn(audio.toggleSfx());
  const toggleBgm = () => setBgmOn(audio.toggleBgm());

  const nextLevelObj = LEVELS.find((l) => l.id === selectedLevel.id + 1);

  return (
    <div className="app-root">
      {screen === "menu" && (
        <MainMenu
          player={player}
          serverStatus={serverStatus}
          onPlay={() => { audio.click(); setScreen("briefing"); }}
          onCharSelect={() => { audio.click(); setScreen("char"); }}
          onHow={() => { audio.click(); setModal("how"); }}
          onBoard={handleOpenBoard}
          onHistory={handleOpenHistory}
          onSettings={() => { audio.click(); setModal("settings"); }}
        />
      )}

      {screen === "char" && (
        <CharacterSelect
          player={player}
          onConfirm={handleConfirmCharacter}
          onBack={() => { audio.click(); setScreen("menu"); }}
        />
      )}

      {screen === "briefing" && (
        <Briefing
          selectedLevel={selectedLevel}
          onSelectLevel={setSelectedLevel}
          onStart={handleStartLevel}
          onBack={() => { audio.click(); setScreen("menu"); }}
        />
      )}

      {screen === "game" && (
        <div className="game-screen">
          <div
            ref={phaserHostRef}
            className="phaser-mount"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const pid = e.dataTransfer.getData("text/plain");
              if (pid) gameCtrlRef.current?.dropPatientAtClientPoint(pid, e.clientX, e.clientY);
            }}
          />

          <GameHUD
            level={selectedLevel}
            state={gameState}
            onSelectPatient={(id) => gameCtrlRef.current?.selectPatient(id)}
            onAssignDoctor={(docId) => gameCtrlRef.current?.assignSelectedToDoctor(docId)}
            onOpenCoach={() => { audio.click(); setModal("coach"); }}
            onOpenHow={() => { audio.click(); setModal("how"); }}
            onPause={() => {
              audio.click();
              const next = !paused;
              setPaused(next);
              gameCtrlRef.current?.setPaused(next);
            }}
            onQuit={() => {
              audio.click();
              audio.stopMusic();
              gameCtrlRef.current?.destroy();
              setScreen("menu");
            }}
            onToggleSfx={toggleSfx}
            sfxOn={sfxOn}
            onToggleBgm={toggleBgm}
            bgmOn={bgmOn}
          />

          {/* Dramatic Emergency / Event Slash Alert */}
          {eventBanner && (
            <div className={`event-banner ${eventBanner.tone}`}>
              <span className="eb-ico">{eventBanner.icon}</span>
              <div>
                <small>{eventBanner.tag}</small>
                <h2>{eventBanner.title}</h2>
                <p>{eventBanner.desc}</p>
              </div>
            </div>
          )}

          {/* Pause Overlay */}
          {paused && (
            <div className="modal-backdrop">
              <div className="gmodal compact">
                <h2>⏸ SHIFT PAUSED</h2>
                <p className="muted-msg">Take a breather and review your hospital queues.</p>
                <div className="stack">
                  <button className="gbtn gbtn-green" onClick={() => { setPaused(false); gameCtrlRef.current?.setPaused(false); }}>▶ RESUME</button>
                  <button className="gbtn gbtn-cyan" onClick={() => handleStartLevel(selectedLevel)}>↺ RESTART LEVEL</button>
                  <button className="gbtn gbtn-dark" onClick={() => { audio.stopMusic(); setScreen("menu"); }}>EXIT TO MENU</button>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Mini-Tasks */}
          {activeTask && (
            <MiniTaskModal
              task={activeTask}
              onComplete={(type, docId) => {
                setActiveTask(null);
                gameCtrlRef.current?.completeTask(type, docId);
              }}
              onCancel={() => {
                setActiveTask(null);
                gameCtrlRef.current?.cancelTask();
              }}
            />
          )}
        </div>
      )}

      {screen === "results" && (
        <ResultsScreen
          report={report}
          hasNextLevel={Boolean(nextLevelObj)}
          onReplay={() => handleStartLevel(selectedLevel)}
          onNextLevel={() => {
            if (nextLevelObj) {
              setSelectedLevel(nextLevelObj);
              setScreen("briefing");
            }
          }}
          onMenu={() => setScreen("menu")}
        />
      )}

      {modal === "how" && <HowToPlayModal onClose={() => setModal(null)} />}
      {modal === "settings" && (
        <SettingsModal
          sfxOn={sfxOn}
          bgmOn={bgmOn}
          onToggleSfx={toggleSfx}
          onToggleBgm={toggleBgm}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "coach" && <CoachModal state={gameState} coachOverride={coachOverride} onClose={() => setModal(null)} />}
      {modal === "board" && <LeaderboardModal data={boardData} onClose={() => setModal(null)} />}
      {modal === "history" && <HistoryModal data={historyData} onClose={() => setModal(null)} />}
    </div>
  );
}
