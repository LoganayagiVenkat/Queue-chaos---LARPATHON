/* ==========================================================
   QUEUE CHAOS: THE RIPPLE EFFECT — Authoritative Game Rules
   Shared Levels, Scenarios, Validation, Scoring & What-If Replay
   Educational Hospital Operations Simulation (NOT clinical advice)
   ========================================================== */

const DOCTORS = [
  {
    id: "doc1",
    name: "Dr. Maya",
    fullName: "Dr. Maya Patel",
    role: "General Consultation",
    roleCode: "general",
    roomKey: "general1",
    roomLabel: "GEN ROOM 1",
    specialty: "Routine & Urgent",
    appearance: { skin: "#d99b72", hair: "#211f2e", hairStyle: "bun", uniform: "#0d9488", accent: "#5eead4", glasses: true, gender: "f" }
  },
  {
    id: "doc2",
    name: "Dr. Liam",
    fullName: "Dr. Liam Chen",
    role: "General Consultation",
    roleCode: "general",
    roomKey: "general2",
    roomLabel: "GEN ROOM 2",
    specialty: "Routine & Urgent",
    appearance: { skin: "#f0c8a8", hair: "#2c3148", hairStyle: "short", uniform: "#0284c7", accent: "#7dd3fc", glasses: false, gender: "m" }
  },
  {
    id: "doc3",
    name: "Dr. Sofia",
    fullName: "Dr. Sofia Morales",
    role: "Emergency Room",
    roleCode: "emergency",
    roomKey: "er",
    roomLabel: "EMERGENCY ROOM",
    specialty: "Emergency Priority",
    appearance: { skin: "#c98b63", hair: "#3d2220", hairStyle: "ponytail", uniform: "#e11d48", accent: "#fda4af", glasses: false, gender: "f" }
  }
];

const PRIORITIES = {
  emergency: {
    key: "emergency",
    label: "EMERGENCY",
    shortLabel: "ER",
    icon: "🚨",
    color: "#ef4444",
    maxPatience: 22,
    weight: 3
  },
  urgent: {
    key: "urgent",
    label: "URGENT",
    shortLabel: "URG",
    icon: "⚠",
    color: "#f59e0b",
    maxPatience: 32,
    weight: 2
  },
  routine: {
    key: "routine",
    label: "ROUTINE",
    shortLabel: "OK",
    icon: "✓",
    color: "#14b8a6",
    maxPatience: 42,
    weight: 1
  }
};

// 4 VISUALLY & MECHANICALLY DISTINCT LEVELS
const LEVELS = [
  {
    id: 1,
    code: "LVL 1",
    name: "THE RUSH HOUR",
    tagline: "Morning Shift · All Doctors Ready",
    difficulty: "NORMAL",
    description: "Learn the ropes on the bright morning wing. Manage steady arrivals, complete 1 registration check-in, and keep the Emergency Room free.",
    duration: 95,
    capacity: 8,
    basePatients: 12,
    arrivalInterval: [5.5, 7.6],
    emergencyChance: 0.20,
    urgentChance: 0.34,
    startDoctorOffline: null,
    startSupply: 100,
    supplyDrainRate: 0.6, // gentle
    initialPatients: ["routine", "urgent"],
    events: [
      { at: 26, type: "EMERGENCY_ARRIVAL" },
      { at: 56, type: "PATIENT_SURGE", count: 3 }
    ],
    theme: {
      bg: "#0e1d30",
      corridor: "#26384d",
      wall: "#152538",
      accent: "#22d3ee",
      floorWait: "#28405a",
      floorGen: "#1e4548",
      floorEr: "#4d2332",
      floorRec: "#233956",
      floorPharm: "#2c3259",
      floorDoc: "#2b3f4f",
      lighting: "rgba(56,189,248,0.10)"
    }
  },
  {
    id: 2,
    code: "LVL 2",
    name: "DOCTOR SHORTAGE",
    tagline: "Afternoon Shift · 1 Doctor On Break!",
    difficulty: "HARD",
    description: "Dr. Liam starts resting in the Doctor Room! Walk to the Doctor Room to page him back early — while balancing pharmacy restocks and urgent arrivals.",
    duration: 100,
    capacity: 8,
    basePatients: 14,
    arrivalInterval: [4.8, 6.8],
    emergencyChance: 0.24,
    urgentChance: 0.38,
    startDoctorOffline: { docId: "doc2", duration: 22 },
    startSupply: 78,
    supplyDrainRate: 1.15,
    initialPatients: ["routine", "routine", "urgent"],
    events: [
      { at: 34, type: "PHARMACY_SHORTAGE" },
      { at: 62, type: "DOCTOR_UNAVAILABLE", duration: 15 }
    ],
    theme: {
      bg: "#1b1812",
      corridor: "#3f3729",
      wall: "#241e16",
      accent: "#f59e0b",
      floorWait: "#473c28",
      floorGen: "#2e4033",
      floorEr: "#57242c",
      floorRec: "#3d3326",
      floorPharm: "#45334a",
      floorDoc: "#4a3822",
      lighting: "rgba(245,158,11,0.11)"
    }
  },
  {
    id: 3,
    code: "LVL 3",
    name: "EMERGENCY SURGE",
    tagline: "Red Alert Wing · Ambulance Waves!",
    difficulty: "EXPERT",
    description: "An ambulance convoy floods the Emergency wing with rapid Red arrivals! Protect Dr. Sofia's Emergency Room at all costs or trigger huge chain-reaction delays.",
    duration: 105,
    capacity: 9,
    basePatients: 16,
    arrivalInterval: [4.1, 5.8],
    emergencyChance: 0.35,
    urgentChance: 0.35,
    startDoctorOffline: null,
    startSupply: 72,
    supplyDrainRate: 1.35,
    initialPatients: ["emergency", "urgent", "routine"],
    events: [
      { at: 20, type: "EMERGENCY_ARRIVAL" },
      { at: 44, type: "AMBULANCE_DOUBLE" },
      { at: 72, type: "PHARMACY_SHORTAGE" }
    ],
    theme: {
      bg: "#1c1018",
      corridor: "#3e2733",
      wall: "#24131d",
      accent: "#ff4d6d",
      floorWait: "#422c3a",
      floorGen: "#263d44",
      floorEr: "#631e2c",
      floorRec: "#3a2538",
      floorPharm: "#3a244f",
      floorDoc: "#3b2c3b",
      lighting: "rgba(255,77,109,0.13)"
    }
  },
  {
    id: 4,
    code: "LVL 4",
    name: "HOSPITAL OVERLOAD",
    tagline: "Night Shift Crisis · All 6 Rooms Tested!",
    difficulty: "CHAOS",
    description: "Peak-crisis night shift! Low pharmacy stock, rapid surges, doctor outages, and back-to-back emergencies. Only true operations heroes earn Grade S!",
    duration: 110,
    capacity: 9,
    basePatients: 18,
    arrivalInterval: [3.6, 5.1],
    emergencyChance: 0.36,
    urgentChance: 0.38,
    startDoctorOffline: { docId: "doc1", duration: 16 },
    startSupply: 62,
    supplyDrainRate: 1.75,
    initialPatients: ["emergency", "urgent", "urgent", "routine"],
    events: [
      { at: 18, type: "PATIENT_SURGE", count: 3 },
      { at: 38, type: "PHARMACY_SHORTAGE" },
      { at: 58, type: "DOCTOR_UNAVAILABLE", duration: 16 },
      { at: 80, type: "AMBULANCE_DOUBLE" }
    ],
    theme: {
      bg: "#120c24",
      corridor: "#2f234c",
      wall: "#191130",
      accent: "#c084fc",
      floorWait: "#362756",
      floorGen: "#203b4d",
      floorEr: "#5a1d3d",
      floorRec: "#2c2250",
      floorPharm: "#3e225c",
      floorDoc: "#2d2248",
      lighting: "rgba(192,132,252,0.13)"
    }
  }
];

const SCENARIOS = [
  { complaint: "Routine check-up", priority: "routine", serviceTime: 9 },
  { complaint: "Mild cold symptoms", priority: "routine", serviceTime: 8 },
  { complaint: "Minor wrist bruise", priority: "routine", serviceTime: 9 },
  { complaint: "Prescription refill", priority: "routine", serviceTime: 7 },
  { complaint: "Follow-up visit", priority: "routine", serviceTime: 9 },
  { complaint: "Minor skin rash", priority: "routine", serviceTime: 8 },
  { complaint: "Mild fever & chills", priority: "urgent", serviceTime: 11 },
  { complaint: "Twisted ankle pain", priority: "urgent", serviceTime: 12 },
  { complaint: "Moderate earache", priority: "urgent", serviceTime: 10 },
  { complaint: "Persistent headache", priority: "urgent", serviceTime: 11 },
  { complaint: "Minor burn dressing", priority: "urgent", serviceTime: 12 },
  { complaint: "Allergic flare-up", priority: "urgent", serviceTime: 12 },
  { complaint: "Severe chest pain", priority: "emergency", serviceTime: 13 },
  { complaint: "Breathing difficulty", priority: "emergency", serviceTime: 14 },
  { complaint: "Sudden fainting spell", priority: "emergency", serviceTime: 12 },
  { complaint: "Heavy bleeding injury", priority: "emergency", serviceTime: 14 },
  { complaint: "Severe allergy shock", priority: "emergency", serviceTime: 13 }
];

function computeAuthoritativeScore(payload = {}) {
  const served = Math.max(0, Number(payload.servedCount) || 0);
  const totalPatients = Math.max(1, Number(payload.totalPatients) || 1);
  const inService = Math.max(0, Number(payload.inServiceCount) || 0);
  const avgWait = Math.max(0, Number(payload.avgWait) || 0);
  const erAvgDelay = Math.max(0, Number(payload.erAvgDelay) || 0);
  const utilization = Math.max(0, Math.min(100, Number(payload.utilization) || 0));
  const misallocations = Math.max(0, Number(payload.misallocations) || 0);
  const erRippleDelays = Math.max(0, Number(payload.erRippleDelays) || 0);
  const bottleneckCount = Math.max(0, Number(payload.bottleneckCount) || 0);
  const overloadSeconds = Math.max(0, Number(payload.overloadSeconds) || 0);
  const tasksCompleted = Math.max(0, Number(payload.tasksCompleted) || 0);

  const serveRate = Math.min(1, (served + inService * 0.5) / totalPatients);
  const servedPts = Math.round(Math.min(35, serveRate * 35));
  const waitPts = Math.round(Math.max(0, Math.min(25, 25 - Math.max(0, avgWait - 6) * 1.1)));
  const erPts = Math.round(Math.max(0, Math.min(20, 20 - Math.max(0, erAvgDelay - 2.5) * 1.5)));
  const utilPts = Math.round(Math.min(20, (utilization / 65) * 20));
  const taskBonus = Math.min(10, tasksCompleted * 3);

  const misallocPenalty = misallocations * 7;
  const erRipplePenalty = erRippleDelays * 8;
  const bnPenalty = Math.min(10, bottleneckCount * 2);
  const overloadPenalty = Math.min(10, Math.round(overloadSeconds * 1.4));

  const total = Math.max(0, Math.min(100, Math.round(servedPts + waitPts + erPts + utilPts + taskBonus - misallocPenalty - erRipplePenalty - bnPenalty - overloadPenalty)));

  let grade = "B/C";
  let gradeTitle = "Needs Improvement";
  if (total >= 85) { grade = "S"; gradeTitle = "Hospital Hero"; }
  else if (total >= 68) { grade = "A"; gradeTitle = "Excellent Manager"; }

  return {
    total,
    grade,
    gradeTitle,
    breakdown: [
      { label: "Patients Served", value: `${servedPts}/35`, pct: (servedPts / 35) * 100, neg: false },
      { label: "Avg Wait Control", value: `${waitPts}/25`, pct: (waitPts / 25) * 100, neg: false },
      { label: "ER Response Time", value: `${erPts}/20`, pct: (erPts / 20) * 100, neg: false },
      { label: "Doctor Utilization", value: `${utilPts}/20`, pct: (utilPts / 20) * 100, neg: false },
      { label: "Mini-Task Bonus", value: `+${taskBonus}`, pct: Math.min(100, taskBonus * 10), neg: false },
      { label: "Ripple & Misallocation", value: `-${misallocPenalty + erRipplePenalty + bnPenalty + overloadPenalty}`, pct: Math.min(100, (misallocPenalty + erRipplePenalty + bnPenalty + overloadPenalty) * 3), neg: true }
    ]
  };
}

function validateAssignment(priority, doctorRoleCode) {
  if (priority === "emergency" && doctorRoleCode === "general") {
    return { valid: false, status: "unsuitable", reason: "General Consultation cannot handle Emergency cases!" };
  }
  if (priority !== "emergency" && doctorRoleCode === "emergency") {
    return { valid: true, status: "ripple_risk", reason: "Risky override! Using Emergency Room for non-emergency triggers Ripple Effect risk." };
  }
  return { valid: true, status: "optimal", reason: "Optimal doctor match!" };
}

function buildWhatIfReplay(levelDuration, capacity, arrivals = [], outages = []) {
  const sorted = arrivals.map((a) => ({ ...a, waitTime: 0 })).sort((a, b) => a.arrivalElapsed - b.arrivalElapsed);
  const docs = DOCTORS.map((d) => ({ id: d.id, roleCode: d.roleCode, freeAt: 0, busyTime: 0 }));
  const q = [];
  let idx = 0;
  const served = [];
  let bns = 0, bnOpen = false;
  const isOff = (docId, t) => outages.some((w) => w.docId === docId && t >= w.start && t < w.end);

  for (let t = 0; t <= levelDuration; t += 0.5) {
    while (idx < sorted.length && sorted[idx].arrivalElapsed <= t) q.push(sorted[idx++]);
    q.sort((a, b) => {
      const wa = PRIORITIES[a.priority]?.weight || 1;
      const wb = PRIORITIES[b.priority]?.weight || 1;
      return wb !== wa ? wb - wa : a.arrivalElapsed - b.arrivalElapsed;
    });
    for (const d of docs) {
      if (isOff(d.id, t) || d.freeAt > t) continue;
      const pick = d.roleCode === "emergency"
        ? q.findIndex((p) => p.priority === "emergency")
        : q.findIndex((p) => p.priority !== "emergency");
      if (pick !== -1) {
        const p = q.splice(pick, 1)[0];
        p.waitTime = t - p.arrivalElapsed;
        d.freeAt = t + (p.serviceTime || 10);
        d.busyTime += Math.min(p.serviceTime || 10, levelDuration - t);
        served.push(p);
      }
    }
    const over = q.some((p) => p.priority === "emergency") || q.length >= capacity;
    if (over && !bnOpen) { bns++; bnOpen = true; } else if (!over) { bnOpen = false; }
  }
  for (const p of q) p.waitTime = levelDuration - p.arrivalElapsed;
  const all = [...served, ...q];
  const er = all.filter((p) => p.priority === "emergency");
  return {
    avgWait: all.length ? all.reduce((s, p) => s + p.waitTime, 0) / all.length : 0,
    erAvgDelay: er.length ? er.reduce((s, p) => s + p.waitTime, 0) / er.length : 0,
    utilization: Math.min(100, Math.round((docs.reduce((s, d) => s + d.busyTime, 0) / (docs.length * Math.max(1, levelDuration))) * 100)),
    bottlenecks: bns
  };
}

module.exports = {
  DOCTORS,
  PRIORITIES,
  LEVELS,
  SCENARIOS,
  computeAuthoritativeScore,
  validateAssignment,
  buildWhatIfReplay
};
