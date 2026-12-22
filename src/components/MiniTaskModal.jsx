import React, { useState } from "react";
import { audio } from "../audio.js";

const REG_CASES = [
  { id: "C1", complaint: "Severe chest pain", answer: "emergency" },
  { id: "C2", complaint: "Routine check-up", answer: "routine" },
  { id: "C3", complaint: "Twisted ankle pain", answer: "urgent" }
];

export default function MiniTaskModal({ task, onComplete, onCancel }) {
  const [regIdx, setRegIdx] = useState(0);
  const [regError, setRegError] = useState("");
  const [crates, setCrates] = useState([false, false, false]);
  const [pagerTaps, setPagerTaps] = useState(0);

  if (!task) return null;

  const handleRegAnswer = (prio) => {
    const cur = REG_CASES[regIdx];
    if (prio === cur.answer) {
      audio.click();
      setRegError("");
      if (regIdx + 1 >= REG_CASES.length) {
        onComplete("registration");
      } else {
        setRegIdx(regIdx + 1);
      }
    } else {
      audio.blocked();
      setRegError("Wrong priority stamp! Check the complaint urgency.");
    }
  };

  const tapCrate = (i) => {
    if (crates[i]) return;
    audio.pickup();
    const next = crates.map((v, idx) => (idx === i ? true : v));
    setCrates(next);
    if (next.every(Boolean)) {
      setTimeout(() => onComplete("pharmacy"), 180);
    }
  };

  const tapPager = () => {
    audio.emergency();
    const next = pagerTaps + 1;
    setPagerTaps(next);
    if (next >= 4) {
      setTimeout(() => onComplete("doctor_call", task.docId), 160);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="gmodal">
        <div className="gmodal-head">
          <h2>
            {task.type === "registration" && "📋 RECEPTION CHECK-IN"}
            {task.type === "pharmacy" && "💊 PHARMACY RESTOCK"}
            {task.type === "doctor_call" && "☕ PAGE DOCTOR BACK"}
          </h2>
          <button className="close-x" onClick={onCancel}>✕</button>
        </div>

        {task.type === "registration" && (
          <div className="task-body">
            <p className="task-sub">Stamp the predefined priority for each incoming fictional patient ({regIdx + 1}/3):</p>
            <div className="reg-card">
              <small>{REG_CASES[regIdx].id}</small>
              <strong>{REG_CASES[regIdx].complaint}</strong>
            </div>
            {regError && <div className="task-err">{regError}</div>}
            <div className="task-btn-row">
              <button className="gbtn gbtn-red" onClick={() => handleRegAnswer("emergency")}>🚨 EMERGENCY</button>
              <button className="gbtn gbtn-gold" onClick={() => handleRegAnswer("urgent")}>⚠ URGENT</button>
              <button className="gbtn gbtn-teal" onClick={() => handleRegAnswer("routine")}>✓ ROUTINE</button>
            </div>
          </div>
        )}

        {task.type === "pharmacy" && (
          <div className="task-body">
            <p className="task-sub">Current stock: <strong>{task.supply}%</strong>. Tap all 3 supply crates to restore 100% speed!</p>
            <div className="crates-row">
              {["💧 IV Fluids", "🩹 Med Kit", "🫧 Oxygen Tank"].map((label, i) => (
                <button
                  key={label}
                  className={`crate-btn ${crates[i] ? "done" : ""}`}
                  onClick={() => tapCrate(i)}
                >
                  <span>{crates[i] ? "✓" : label.split(" ")[0]}</span>
                  <small>{crates[i] ? "STOCKED" : label.slice(2)}</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {task.type === "doctor_call" && (
          <div className="task-body">
            <p className="task-sub"><strong>{task.doctorName}</strong> is on break in the Doctor Room. Tap the pager 4 times to call them back early!</p>
            <button className="pager-btn" onClick={tapPager}>
              📟 RING PAGER ({pagerTaps}/4)
            </button>
            <div className="pager-bar"><div style={{ width: `${(pagerTaps / 4) * 100}%` }} /></div>
          </div>
        )}
      </div>
    </div>
  );
}
