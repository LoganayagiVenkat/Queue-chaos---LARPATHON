/* ==========================================================
   QUEUE CHAOS: THE RIPPLE EFFECT — Frontend Game Data
   Single source for levels, original outfits, doctors & scenarios
   ========================================================== */

export const OUTFITS = [
  { id: "ops_jacket", name: "Ops Director", desc: "Radio headset & lanyard", accessory: "headset", coat: false },
  { id: "chief_coat", name: "Shift Chief", desc: "Crisp white ops coat", accessory: "clipboard", coat: true },
  { id: "trauma_lead", name: "Rapid Lead", desc: "Reflective trauma vest", accessory: "badge", coat: false },
  { id: "night_tech", name: "Night Tech", desc: "Utility scrubs & cap", accessory: "cap", coat: false }
];

export const OUTFIT_COLORS = [
  { name: "Cyan", hex: "#22d3ee" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Violet", hex: "#a855f7" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Coral", hex: "#fb7185" },
  { name: "Sky", hex: "#38bdf8" }
];

export const DOCTORS = [
  {
    id: "doc1",
    name: "Dr. Maya",
    fullName: "Dr. Maya Patel",
    role: "General Consultation",
    roleCode: "general",
    roomKey: "general1",
    roomLabel: "GEN ROOM 1",
    specialty: "Routine & Urgent",
    appearance: { skin: "#d99b72", hair: "#211f2e", hairStyle: "bun", uniform: "#0d9488", accent: "#5eead4", glasses: true, role: "doctor" }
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
    appearance: { skin: "#f0c8a8", hair: "#2c3148", hairStyle: "short", uniform: "#0284c7", accent: "#7dd3fc", glasses: false, role: "doctor" }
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
    appearance: { skin: "#c98b63", hair: "#3d2220", hairStyle: "ponytail", uniform: "#e11d48", accent: "#fda4af", glasses: false, role: "doctor" }
  }
];

export const PRIORITIES = {
  emergency: {
    key: "emergency",
    label: "EMERGENCY",
    shortLabel: "ER",
    icon: "🚨",
    color: "#ef4444",
    badgeBg: "#dc2626",
    maxPatience: 22,
    weight: 3
  },
  urgent: {
    key: "urgent",
    label: "URGENT",
    shortLabel: "URG",
    icon: "⚠",
    color: "#f59e0b",
    badgeBg: "#d97706",
    maxPatience: 32,
    weight: 2
  },
  routine: {
    key: "routine",
    label: "ROUTINE",
    shortLabel: "OK",
    icon: "✓",
    color: "#14b8a6",
    badgeBg: "#0d9488",
    maxPatience: 42,
    weight: 1
  }
};

export const PATIENT_LOOKS = [
  { skin: "#f5d3b7", hair: "#2a2335", hairStyle: "short", shirt: "#60a5fa", glasses: false },
  { skin: "#e0ab82", hair: "#47271c", hairStyle: "bob", shirt: "#34d399", glasses: true },
  { skin: "#c4845a", hair: "#1e1b29", hairStyle: "curly", shirt: "#c084fc", glasses: false },
  { skin: "#9e6440", hair: "#18181f", hairStyle: "short", shirt: "#f472b6", glasses: false },
  { skin: "#f7ddc8", hair: "#7c4728", hairStyle: "ponytail", shirt: "#38bdf8", glasses: true },
  { skin: "#d69c74", hair: "#32374f", hairStyle: "bun", shirt: "#fbbf24", glasses: false }
];

export const SCENARIOS = [
  { complaint: "Routine check-up", priority: "routine", serviceTime: 9, lookIdx: 0 },
  { complaint: "Mild cold symptoms", priority: "routine", serviceTime: 8, lookIdx: 1 },
  { complaint: "Minor wrist bruise", priority: "routine", serviceTime: 9, lookIdx: 2 },
  { complaint: "Prescription refill", priority: "routine", serviceTime: 7, lookIdx: 3 },
  { complaint: "Follow-up visit", priority: "routine", serviceTime: 9, lookIdx: 4 },
  { complaint: "Minor skin rash", priority: "routine", serviceTime: 8, lookIdx: 5 },
  { complaint: "Mild fever & chills", priority: "urgent", serviceTime: 11, lookIdx: 1 },
  { complaint: "Twisted ankle pain", priority: "urgent", serviceTime: 12, lookIdx: 0 },
  { complaint: "Moderate earache", priority: "urgent", serviceTime: 10, lookIdx: 4 },
  { complaint: "Persistent headache", priority: "urgent", serviceTime: 11, lookIdx: 5 },
  { complaint: "Minor burn dressing", priority: "urgent", serviceTime: 12, lookIdx: 2 },
  { complaint: "Allergic flare-up", priority: "urgent", serviceTime: 12, lookIdx: 3 },
  { complaint: "Severe chest pain", priority: "emergency", serviceTime: 13, lookIdx: 3 },
  { complaint: "Breathing difficulty", priority: "emergency", serviceTime: 14, lookIdx: 4 },
  { complaint: "Sudden fainting spell", priority: "emergency", serviceTime: 12, lookIdx: 1 },
  { complaint: "Heavy bleeding injury", priority: "emergency", serviceTime: 14, lookIdx: 2 },
  { complaint: "Severe allergy shock", priority: "emergency", serviceTime: 13, lookIdx: 0 }
];

// 4 DISTINCT LEVELS — visually, mechanically &pacing-wise unique!
export const LEVELS = [
  {
    id: 1,
    code: "LVL 1",
    name: "THE RUSH HOUR",
    tagline: "Morning Shift · All Doctors Ready",
    difficulty: "NORMAL",
    description: "Bright morning hospital wing. Learn WASD + E interactions, keep the Emergency Room open for Red cases, and complete Reception check-in tasks.",
    duration: 95,
    capacity: 8,
    basePatients: 12,
    arrivalInterval: [5.5, 7.6],
    emergencyChance: 0.20,
    urgentChance: 0.34,
    startDoctorOffline: null,
    startSupply: 100,
    supplyDrainRate: 0.6,
    initialPatients: ["routine", "urgent"],
    events: [
      { at: 26, type: "EMERGENCY_ARRIVAL" },
      { at: 56, type: "PATIENT_SURGE", count: 3 }
    ],
    theme: {
      bg: "#0e1d30", corridor: "#273b52", wall: "#142336", accent: "#22d3ee",
      floorWait: "#28425e", floorGen: "#1f474a", floorEr: "#522434",
      floorRec: "#233959", floorPharm: "#2f335c", floorDoc: "#2d4354",
      label: "MORNING SHIFT"
    }
  },
  {
    id: 2,
    code: "LVL 2",
    name: "DOCTOR SHORTAGE",
    tagline: "Afternoon Shift · Dr. Liam On Break!",
    difficulty: "HARD",
    description: "Amber caution shift! Dr. Liam starts resting in the Doctor Room — walk there and press E (or click) to page him back early before queues pile up!",
    duration: 100,
    capacity: 8,
    basePatients: 14,
    arrivalInterval: [4.8, 6.8],
    emergencyChance: 0.24,
    urgentChance: 0.38,
    startDoctorOffline: { docId: "doc2", duration: 24 },
    startSupply: 76,
    supplyDrainRate: 1.15,
    initialPatients: ["routine", "routine", "urgent"],
    events: [
      { at: 32, type: "PHARMACY_SHORTAGE" },
      { at: 62, type: "DOCTOR_UNAVAILABLE", duration: 15 }
    ],
    theme: {
      bg: "#1b1710", corridor: "#443a29", wall: "#241d14", accent: "#f59e0b",
      floorWait: "#4b3e28", floorGen: "#2e4234", floorEr: "#5a242c",
      floorRec: "#403425", floorPharm: "#49344f", floorDoc: "#523b21",
      label: "AFTERNOON SHORTAGE"
    }
  },
  {
    id: 3,
    code: "LVL 3",
    name: "EMERGENCY SURGE",
    tagline: "Red Alert Wing · Ambulance Convoys!",
    difficulty: "EXPERT",
    description: "Crimson alert wing! Rapid Emergency patients arrive in double waves. Protect Dr. Sofia's Emergency Room and keep Pharmacy stock up to speed treatments!",
    duration: 105,
    capacity: 9,
    basePatients: 16,
    arrivalInterval: [4.1, 5.8],
    emergencyChance: 0.35,
    urgentChance: 0.35,
    startDoctorOffline: null,
    startSupply: 70,
    supplyDrainRate: 1.35,
    initialPatients: ["emergency", "urgent", "routine"],
    events: [
      { at: 20, type: "EMERGENCY_ARRIVAL" },
      { at: 44, type: "AMBULANCE_DOUBLE" },
      { at: 72, type: "PHARMACY_SHORTAGE" }
    ],
    theme: {
      bg: "#1c0e17", corridor: "#422735", wall: "#24111c", accent: "#ff4d6d",
      floorWait: "#462b3b", floorGen: "#253e46", floorEr: "#6a1d2d",
      floorRec: "#3d233a", floorPharm: "#3c2352", floorDoc: "#3c2b3c",
      label: "CODE RED SURGE"
    }
  },
  {
    id: 4,
    code: "LVL 4",
    name: "HOSPITAL OVERLOAD",
    tagline: "Night Crisis · All 6 Rooms Tested!",
    difficulty: "CHAOS",
    description: "Electric purple night-shift crisis! Dr. Maya starts resting, pharmacy stock is low, and surges hit back-to-back. Every decision ripples!",
    duration: 110,
    capacity: 9,
    basePatients: 18,
    arrivalInterval: [3.6, 5.1],
    emergencyChance: 0.36,
    urgentChance: 0.38,
    startDoctorOffline: { docId: "doc1", duration: 18 },
    startSupply: 60,
    supplyDrainRate: 1.75,
    initialPatients: ["emergency", "urgent", "urgent", "routine"],
    events: [
      { at: 18, type: "PATIENT_SURGE", count: 3 },
      { at: 38, type: "PHARMACY_SHORTAGE" },
      { at: 58, type: "DOCTOR_UNAVAILABLE", duration: 16 },
      { at: 80, type: "AMBULANCE_DOUBLE" }
    ],
    theme: {
      bg: "#120b26", corridor: "#322352", wall: "#191033", accent: "#c084fc",
      floorWait: "#3a295e", floorGen: "#1f3d52", floorEr: "#5f1d40",
      floorRec: "#2e2254", floorPharm: "#442266", floorDoc: "#2e224d",
      label: "NIGHT CRISIS"
    }
  }
];

export const EVENTS_META = {
  PATIENT_SURGE: {
    icon: "🌊",
    tag: "UNEXPECTED EVENT",
    title: "PATIENT SURGE!",
    desc: "Multiple patients just entered Reception together! Clear RED cases first.",
    tone: "danger"
  },
  EMERGENCY_ARRIVAL: {
    icon: "🚨",
    tag: "CODE RED",
    title: "EMERGENCY ARRIVAL!",
    desc: "A critical Emergency patient just rushed in! Keep Dr. Sofia's room ready.",
    tone: "danger"
  },
  AMBULANCE_DOUBLE: {
    icon: "🚑",
    tag: "AMBULANCE CONVOY",
    title: "DOUBLE EMERGENCY!",
    desc: "Two urgent/emergency cases just rolled in from the ambulance bay!",
    tone: "danger"
  },
  DOCTOR_UNAVAILABLE: {
    icon: "☕",
    tag: "STAFFING ALERT",
    title: "DOCTOR ON BREAK!",
    desc: "A General doctor stepped into the Doctor Room. Walk there to page them back early!",
    tone: "warn"
  },
  PHARMACY_SHORTAGE: {
    icon: "💊",
    tag: "RESOURCE SHORTAGE",
    title: "LOW PHARMACY STOCK!",
    desc: "Supplies dropped! Visit the Pharmacy console and restock to prevent slowdowns.",
    tone: "warn"
  },
  RESOURCE_RECOVERY: {
    icon: "💚",
    tag: "ALL CLEAR",
    title: "DOCTOR RETURNED!",
    desc: "Consultation room is open and ready for waiting patients.",
    tone: "good"
  }
};
