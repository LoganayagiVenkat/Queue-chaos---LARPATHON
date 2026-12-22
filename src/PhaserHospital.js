/* ==========================================================
   QUEUE CHAOS: THE RIPPLE EFFECT — Phaser 3 Hospital World
   6-room top-down 2D map, WASD/Arrows movement, E/Click interact,
   original matching cartoon sprites, walking patients, ripple FX
   ========================================================== */

import Phaser from "phaser";
import { DOCTORS, PRIORITIES, SCENARIOS, PATIENT_LOOKS, EVENTS_META } from "./gameData.js";
import { characterDataURL } from "./characters.jsx";
import { audio } from "./audio.js";

const WORLD_W = 1280;
const WORLD_H = 720;

const ROOMS = {
  reception: { x: 40,  y: 195, w: 220, h: 330, label: "RECEPTION", door: { x: 260, y: 360 } },
  waiting:   { x: 325, y: 185, w: 410, h: 350, label: "WAITING AREA" },
  pharmacy:  { x: 325, y: 36,  w: 410, h: 112, label: "PHARMACY" },
  docroom:   { x: 325, y: 572, w: 410, h: 112, label: "DOCTOR ROOM" },
  general1:  { x: 805, y: 42,  w: 430, h: 192, label: "GENERAL CONSULT 1", docId: "doc1" },
  general2:  { x: 805, y: 264, w: 430, h: 192, label: "GENERAL CONSULT 2", docId: "doc2" },
  er:        { x: 805, y: 486, w: 430, h: 194, label: "EMERGENCY ROOM", docId: "doc3" }
};

const DOC_SPOTS = {
  doc1: { x: 1115, y: 138, bedX: 985, bedY: 138 },
  doc2: { x: 1115, y: 360, bedX: 985, bedY: 360 },
  doc3: { x: 1115, y: 583, bedX: 985, bedY: 583 }
};

const CONSOLES = {
  reception: { x: 150, y: 280, task: "registration", label: "CHECK-IN" },
  pharmacy:  { x: 530, y: 88,  task: "pharmacy",     label: "RESTOCK" },
  docroom:   { x: 530, y: 632, task: "doctor_call",  label: "PAGE DOC" }
};

const WAITING_SLOTS = [
  { x: 395, y: 260 }, { x: 525, y: 260 }, { x: 655, y: 260 },
  { x: 395, y: 365 }, { x: 655, y: 365 },
  { x: 395, y: 465 }, { x: 525, y: 465 }, { x: 655, y: 465 },
  { x: 460, y: 315 }, { x: 590, y: 315 }
];

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function formatMMSS(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export class HospitalGameController {
  constructor(containerEl, opts) {
    this.container = containerEl;
    this.level = opts.level;
    this.playerConfig = opts.playerConfig; // { name, outfit, color }
    this.callbacks = opts.callbacks || {}; // onState, onEvent, onOpenTask, onEnd, onCoach
    this.game = null;
    this.scene = null;
    this.mount();
  }

  mount() {
    const controller = this;

    class HospitalScene extends Phaser.Scene {
      constructor() {
        super("HospitalScene");
        controller.scene = this;
        this.resetState();
      }

      resetState() {
        this.paused = false;
        this.taskFrozen = false;
        this.ended = false;
        this.elapsed = 0;
        this.remaining = controller.level.duration;
        this.supply = controller.level.startSupply ?? 100;
        this.patientSeq = 0;
        this.waiting = [];
        this.served = [];
        this.allArrivals = [];
        this.outages = [];
        this.decisionLog = [];
        this.eventLog = [];
        this.triggeredEvents = new Set();
        this.nextArrivalAt = controller.level.arrivalInterval[0];
        this.scheduledCount = 0;
        this.rippleCount = 0;
        this.bottleneckCount = 0;
        this.bottleneckActive = false;
        this.lastBnKey = null;
        this.overloadSeconds = 0;
        this.misallocations = 0;
        this.erMisallocations = 0;
        this.erRippleDelays = 0;
        this.tasksCompleted = 0;
        this.selectedPatientId = null;
        this.activePrompt = null;
        this.lastSync = 0;
        this.currentBn = null;
        this.recs = [];
        this.coachText = "Walk with WASD / Arrows! Press E or click patients & consoles to manage queues.";
        this.coachSub = `${controller.level.code} · ${controller.level.theme.label}`;
        this.regReady = true;
        this.regCooldown = 0;

        this.doctors = DOCTORS.map((d) => ({
          ...d,
          status: "available",
          currentPatient: null,
          serviceRemaining: 0,
          serviceTotal: 0,
          busyTime: 0,
          offlineRemaining: 0,
          servedCount: 0,
          sprite: null,
          statusText: null,
          progBar: null
        }));

        // Level-specific starting condition!
        if (controller.level.startDoctorOffline) {
          const { docId, duration } = controller.level.startDoctorOffline;
          const d = this.doctors.find((x) => x.id === docId);
          if (d) {
            d.status = "offline";
            d.offlineRemaining = duration;
            this.outages.push({ docId, start: 0, end: duration });
          }
        }
      }

      create() {
        const theme = controller.level.theme;
        this.cameras.main.setBackgroundColor(theme.bg);

        // Background architectural graphics layer
        this.drawHospitalMap(theme);

        // Generate crisp original player + doctor textures via shared SVG renderer
        const playerKey = "tex_player_" + Date.now();
        this.ensureSvgTexture(playerKey, {
          skin: "#e8b893",
          hair: "#211f2e",
          hairStyle: controller.playerConfig.outfit.id === "night_tech" ? "short" : "short",
          uniform: controller.playerConfig.color,
          coat: controller.playerConfig.outfit.coat,
          accessory: controller.playerConfig.outfit.accessory,
          role: "player"
        }, () => {
          if (this.playerSprite) this.playerSprite.setTexture(playerKey);
        });

        // Player character spawn inside Waiting Area
        this.player = { x: 525, y: 360, speed: 255, bob: 0 };
        this.playerShadow = this.add.ellipse(this.player.x, this.player.y + 24, 34, 12, 0x000000, 0.35).setDepth(18);
        this.playerSprite = this.add.image(this.player.x, this.player.y, playerKey).setDisplaySize(54, 54).setDepth(20);
        this.playerTag = this.add.text(this.player.x, this.player.y - 36, controller.playerConfig.name, {
          fontFamily: "Fredoka, sans-serif", fontSize: "12px", fontStyle: "bold",
          color: "#ffffff", backgroundColor: "#0a1020", padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(25);

        // Carried patient indicator badge next to player
        this.carryBadge = this.add.text(0, 0, "", {
          fontFamily: "JetBrains Mono, monospace", fontSize: "11px", fontStyle: "bold",
          color: "#07101e", backgroundColor: "#22d3ee", padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(26).setVisible(false);

        // Doctor sprites & interactive room click zones
        this.doctors.forEach((doc) => {
          const spot = DOC_SPOTS[doc.id];
          const texKey = `tex_${doc.id}`;
          this.ensureSvgTexture(texKey, { ...doc.appearance, role: "doctor" }, () => {
            if (doc.sprite) doc.sprite.setTexture(texKey);
          });

          const room = ROOMS[doc.roomKey];
          const zone = this.add.zone(room.x + room.w / 2, room.y + room.h / 2, room.w, room.h).setInteractive({ useHandCursor: true }).setDepth(2);
          zone.on("pointerdown", () => {
            if (this.paused || this.taskFrozen || this.ended) return;
            if (this.selectedPatientId) this.assignPatient(this.selectedPatientId, doc.id);
          });

          doc.highlight = this.add.graphics().setDepth(3);
          this.add.ellipse(spot.x, spot.y + 24, 34, 12, 0x000000, 0.35).setDepth(14);
          doc.sprite = this.add.image(spot.x, spot.y, texKey).setDisplaySize(54, 54).setDepth(15);

          this.add.text(spot.x, spot.y + 39, `${doc.name} (${doc.roleCode === "emergency" ? "ER" : "GEN"})`, {
            fontFamily: "Fredoka, sans-serif", fontSize: "11px", color: "#f8fafc",
            backgroundColor: "#0a1020cc", padding: { x: 5, y: 2 }
          }).setOrigin(0.5).setDepth(16);

          doc.statusText = this.add.text(room.x + room.w - 14, room.y + 16, "READY", {
            fontFamily: "JetBrains Mono, monospace", fontSize: "11px", fontStyle: "bold",
            color: "#34d399", backgroundColor: "#09101d", padding: { x: 6, y: 3 }
          }).setOrigin(1, 0).setDepth(16);

          doc.progBg = this.add.rectangle(spot.bedX, spot.bedY + 42, 118, 10, 0x0a1020).setStrokeStyle(2, 0x000000).setDepth(16).setVisible(false);
          doc.progFill = this.add.rectangle(spot.bedX - 57, spot.bedY + 42, 0, 6, 0x22d3ee).setOrigin(0, 0.5).setDepth(17).setVisible(false);
        });

        // Interactive mini-task consoles (Reception, Pharmacy, Doctor Room)
        this.consoleGlows = {};
        Object.entries(CONSOLES).forEach(([key, c]) => {
          const btn = this.add.container(c.x, c.y).setDepth(12);
          const pad = this.add.rectangle(0, 0, 112, 38, 0x0f172a, 0.95).setStrokeStyle(3, 0x22d3ee);
          const lbl = this.add.text(0, 0, `⚡ ${c.label}`, {
            fontFamily: "JetBrains Mono, monospace", fontSize: "11px", fontStyle: "bold", color: "#fde047"
          }).setOrigin(0.5);
          btn.add([pad, lbl]);
          btn.setSize(112, 38);
          btn.setInteractive({ useHandCursor: true });
          btn.on("pointerdown", () => this.triggerConsole(c.task));
          this.consoleGlows[key] = { pad, lbl, container: btn };
        });

        // Dynamic floating [E] interact prompt
        this.promptText = this.add.text(0, 0, "[E] INTERACT", {
          fontFamily: "JetBrains Mono, monospace", fontSize: "11px", fontStyle: "bold",
          color: "#09101d", backgroundColor: "#fde047", padding: { x: 8, y: 3 }
        }).setOrigin(0.5).setDepth(35).setVisible(false);

        // Pharmacy live bar
        this.supplyBg = this.add.rectangle(530, 130, 190, 10, 0x09101d).setStrokeStyle(2, 0x000000).setDepth(11);
        this.supplyFill = this.add.rectangle(437, 130, 186, 6, 0x34d399).setOrigin(0, 0.5).setDepth(12);
        this.supplyLbl = this.add.text(632, 130, "100%", {
          fontFamily: "JetBrains Mono, monospace", fontSize: "10px", fontStyle: "bold", color: "#e2e8f0"
        }).setOrigin(0, 0.5).setDepth(12);

        // Queue capacity badge in Waiting Area
        this.waitBadge = this.add.text(530, 212, "QUEUE 0/8", {
          fontFamily: "JetBrains Mono, monospace", fontSize: "12px", fontStyle: "bold",
          color: "#22d3ee", backgroundColor: "#0a1020cc", padding: { x: 9, y: 3 }
        }).setOrigin(0.5).setDepth(11);

        // Input bindings
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys("W,A,S,D,E");
        this.input.keyboard.on("keydown-E", () => this.handleInteractKey());

        // Spawn initial patients unique to this level!
        (controller.level.initialPatients || ["routine", "urgent"]).forEach((prio) => this.spawnPatient(prio));

        this.recomputeIntelligence();
        this.pushLog(`${controller.level.code}: ${controller.level.name} started!`, "good");
        this.emitSync();
      }

      ensureSvgTexture(key, opts, cb) {
        if (this.textures.exists(key)) { cb?.(); return; }
        const img = new Image();
        img.onload = () => {
          if (!this.textures.exists(key)) this.textures.addImage(key, img);
          cb?.();
        };
        img.src = characterDataURL(opts);
      }

      drawHospitalMap(theme) {
        const g = this.add.graphics();
        // Subtle architectural background grid
        g.lineStyle(1, 0xffffff, 0.04);
        for (let x = 0; x < WORLD_W; x += 40) g.lineBetween(x, 0, x, WORLD_H);
        for (let y = 0; y < WORLD_H; y += 40) g.lineBetween(0, y, WORLD_W, y);

        // Connecting corridors
        const corridors = [
          [256, 318, 76, 84],  // Reception <-> Waiting
          [480, 142, 100, 50], // Waiting <-> Pharmacy
          [480, 530, 100, 48], // Waiting <-> Doctor Room
          [730, 114, 82, 56],  // Waiting <-> Gen 1
          [730, 330, 82, 56],  // Waiting <-> Gen 2
          [730, 554, 82, 56]   // Waiting <-> ER
        ];
        corridors.forEach(([x, y, w, h]) => {
          g.fillStyle(Phaser.Display.Color.HexStringToColor(theme.corridor).color, 1);
          g.fillRect(x, y, w, h);
          g.lineStyle(3, 0x0a1020, 1);
          g.strokeRect(x, y, w, h);
        });

        // Draw each of the 6+ hospital rooms
        const roomColors = {
          reception: theme.floorRec,
          waiting: theme.floorWait,
          pharmacy: theme.floorPharm,
          docroom: theme.floorDoc,
          general1: theme.floorGen,
          general2: theme.floorGen,
          er: theme.floorEr
        };

        Object.entries(ROOMS).forEach(([key, r]) => {
          const fc = Phaser.Display.Color.HexStringToColor(roomColors[key]).color;
          g.fillStyle(fc, 1);
          g.fillRoundedRect(r.x, r.y, r.w, r.h, 16);

          // Top wall perspective band
          g.fillStyle(0x000000, 0.28);
          g.fillRoundedRect(r.x, r.y, r.w, 34, { tl: 16, tr: 16, bl: 0, br: 0 });

          // Tile pattern
          g.lineStyle(1, 0x000000, 0.14);
          for (let tx = r.x + 48; tx < r.x + r.w; tx += 48) g.lineBetween(tx, r.y + 34, tx, r.y + r.h);
          for (let ty = r.y + 78; ty < r.y + r.h; ty += 48) g.lineBetween(r.x, ty, r.x + r.w, ty);

          // Crisp comic-game outer wall
          g.lineStyle(5, 0x090f1d, 1);
          g.strokeRoundedRect(r.x, r.y, r.w, r.h, 16);

          // Room label
          this.add.text(r.x + 14, r.y + 10, r.label, {
            fontFamily: "Fredoka, sans-serif", fontSize: "13px", fontStyle: "bold", color: "#ffffffaa"
          }).setDepth(5);
        });

        // Subtle glowing level accent strip along ER Room
        g.fillStyle(0xef4444, 0.7);
        g.fillRect(816, 668, 408, 6);

        // Examination beds inside Gen 1, Gen 2, ER
        Object.values(DOC_SPOTS).forEach((spot, idx) => {
          g.fillStyle(0x0f172a, 1);
          g.fillRoundedRect(spot.bedX - 54, spot.bedY - 26, 98, 52, 10);
          g.lineStyle(3, 0x000000, 1);
          g.strokeRoundedRect(spot.bedX - 54, spot.bedY - 26, 98, 52, 10);
          g.fillStyle(idx === 2 ? 0xf43f5e : 0x14b8a6, 0.25);
          g.fillRoundedRect(spot.bedX - 46, spot.bedY - 18, 82, 36, 6);
        });

        // Reception entrance welcome mat & waiting benches
        g.fillStyle(Phaser.Display.Color.HexStringToColor(theme.accent).color, 0.25);
        g.fillRoundedRect(102, 415, 96, 64, 12);
        this.add.text(150, 447, "ENTRANCE", {
          fontFamily: "JetBrains Mono, monospace", fontSize: "10px", fontStyle: "bold", color: "#e0f2fe"
        }).setOrigin(0.5).setDepth(4);
      }

      spawnPatient(priority) {
        const pool = SCENARIOS.filter((s) => s.priority === priority);
        const sc = pool[Math.floor(Math.random() * pool.length)];
        const look = PATIENT_LOOKS[(this.patientSeq + sc.lookIdx) % PATIENT_LOOKS.length];
        this.patientSeq++;
        const id = "P" + String(this.patientSeq).padStart(2, "0");

        const used = this.waiting.map((p) => p.slotIdx);
        let slotIdx = 0;
        for (let i = 0; i < WAITING_SLOTS.length; i++) {
          if (!used.includes(i)) { slotIdx = i; break; }
        }
        const dest = WAITING_SLOTS[slotIdx];

        const p = {
          id,
          complaint: sc.complaint,
          priority: sc.priority,
          serviceTime: sc.serviceTime,
          look,
          arrivalElapsed: this.elapsed,
          waitTime: 0,
          slotIdx,
          status: "waiting",
          assignedDocId: null,
          x: 150 + (Math.random() - 0.5) * 30,
          y: 445 + (Math.random() - 0.5) * 20,
          path: [{ x: 290, y: 360 }, { x: dest.x, y: dest.y }],
          sprite: null,
          badge: null,
          ring: null,
          shadow: null,
          warned: false
        };

        const texKey = `tex_pat_${this.patientSeq}_${priority}`;
        this.ensureSvgTexture(texKey, {
          skin: look.skin,
          hair: look.hair,
          hairStyle: look.hairStyle,
          uniform: look.shirt,
          glasses: look.glasses,
          role: "patient",
          priority: p.priority
        }, () => {
          if (p.sprite) p.sprite.setTexture(texKey);
        });

        p.shadow = this.add.ellipse(p.x, p.y + 15, 22, 8, 0x000000, 0.35).setDepth(13);
        p.ring = this.add.graphics().setDepth(13);
        p.sprite = this.add.image(p.x, p.y, texKey).setDisplaySize(34, 34).setDepth(15).setInteractive({ useHandCursor: true, draggable: true });
        this.input.setDraggable(p.sprite);

        p.sprite.on("pointerdown", () => {
          if (this.paused || this.taskFrozen || this.ended) return;
          if (p.status === "waiting") {
            audio.pickup();
            this.setSelectedPatient(p.id);
          }
        });

        p.sprite.on("dragstart", () => {
          if (this.paused || this.taskFrozen || this.ended || p.status !== "waiting") return;
          p.isDragging = true;
          p.sprite.setDepth(32).setDisplaySize(42, 42);
          p.badge.setDepth(33);
          this.setSelectedPatient(p.id);
        });

        p.sprite.on("drag", (_pointer, dragX, dragY) => {
          if (!p.isDragging || p.status !== "waiting") return;
          p.sprite.setPosition(dragX, dragY);
          p.shadow.setPosition(dragX, dragY + 20);
          p.badge.setPosition(dragX, dragY - 26);
          p.ring.clear();
        });

        p.sprite.on("dragend", (_pointer) => {
          if (!p.isDragging) return;
          p.isDragging = false;
          p.sprite.setDepth(15).setDisplaySize(34, 34);
          p.badge.setDepth(17);

          const wx = p.sprite.x;
          const wy = p.sprite.y;
          const dropDoc = this.findDoctorRoomAt(wx, wy);
          if (dropDoc) {
            const res = this.assignPatient(p.id, dropDoc.id);
            if (!res.ok) {
              // Snap back cleanly to waiting position
              p.sprite.setPosition(p.x, p.y);
              p.shadow.setPosition(p.x, p.y + 15);
              p.badge.setPosition(p.x, p.y - 23);
            }
          } else {
            // Dropped outside a doctor room -> snap back smoothly
            p.sprite.setPosition(p.x, p.y);
            p.shadow.setPosition(p.x, p.y + 15);
            p.badge.setPosition(p.x, p.y - 23);
          }
        });

        const pm = PRIORITIES[p.priority];
        p.badge = this.add.text(p.x, p.y - 23, `${p.id} ${pm.shortLabel}`, {
          fontFamily: "JetBrains Mono, monospace", fontSize: "8.5px", fontStyle: "bold",
          color: "#fff", backgroundColor: pm.badgeBg, padding: { x: 4, y: 1 }
        }).setOrigin(0.5).setDepth(17);

        this.waiting.push(p);
        this.allArrivals.push({ id, priority: p.priority, complaint: p.complaint, serviceTime: p.serviceTime, arrivalElapsed: this.elapsed });

        // Ripple check: Red patient arrives while ER Bay treats non-ER!
        if (priority === "emergency") {
          const erDoc = this.doctors.find((d) => d.roleCode === "emergency");
          if (erDoc && erDoc.status === "busy" && erDoc.currentPatient && erDoc.currentPatient.priority !== "emergency") {
            this.erRippleDelays++;
            this.rippleCount++;
            this.spawnRipple(DOC_SPOTS.doc3.x - 60, DOC_SPOTS.doc3.y, 0xef4444);
            this.spawnFloat(DOC_SPOTS.doc3.bedX, DOC_SPOTS.doc3.bedY - 26, "ER BLOCKED!", "#ff6b81");
            this.cameras.main.shake(220, 0.008);
            this.pushLog(`RIPPLE! ${id} (ER) blocked by ${erDoc.currentPatient.id}!`, "ripple");
            this.setCoach(`Chain reaction! ${id} (Emergency) arrived, but ER Room is busy with a ${erDoc.currentPatient.priority.toUpperCase()} case!`, "Ripple Effect Triggered");
            audio.ripple();
          } else {
            this.spawnRipple(150, 445, 0xef4444);
            audio.emergency();
          }
        } else {
          audio.arrival();
        }

        if (this.waiting.length >= controller.level.capacity) {
          this.rippleCount++;
          this.spawnRipple(530, 360, 0xef4444);
          this.cameras.main.shake(180, 0.006);
          this.pushLog(`Waiting Area FULL (${this.waiting.length}/${controller.level.capacity})!`, "ripple");
        }
      }

      setSelectedPatient(pid) {
        this.selectedPatientId = pid;
        if (pid) {
          const p = this.waiting.find((x) => x.id === pid);
          if (p) {
            this.carryBadge.setText(`CARRYING ${p.id} (${p.priority.toUpperCase()})`).setVisible(true);
          }
        } else {
          this.carryBadge.setVisible(false);
        }
        this.emitSync();
      }

      assignPatient(patientId, docId) {
        const idx = this.waiting.findIndex((p) => p.id === patientId);
        if (idx === -1) return { ok: false, reason: "Patient already assigned." };
        const p = this.waiting[idx];
        const doc = this.doctors.find((d) => d.id === docId);
        if (!doc) return { ok: false, reason: "Invalid room." };
        if (doc.status === "offline") {
          audio.blocked();
          this.spawnFloat(DOC_SPOTS[doc.id].bedX, DOC_SPOTS[doc.id].bedY - 22, "ON BREAK!", "#f59e0b");
          return { ok: false, reason: `${doc.name} is on break in the Doctor Room!` };
        }
        if (doc.status === "busy") {
          audio.blocked();
          this.spawnFloat(DOC_SPOTS[doc.id].bedX, DOC_SPOTS[doc.id].bedY - 22, "ROOM BUSY", "#f87171");
          return { ok: false, reason: `${doc.name} is busy (${Math.ceil(doc.serviceRemaining)}s left).` };
        }
        if (p.priority === "emergency" && doc.roleCode === "general") {
          audio.blocked();
          this.spawnFloat(DOC_SPOTS[doc.id].bedX, DOC_SPOTS[doc.id].bedY - 22, "ER ONLY!", "#ff4d6d");
          this.setCoach("Safety rule: General rooms can't handle Emergency cases. Send Red patients to Dr. Sofia!", "Room Compatibility");
          return { ok: false, reason: "Emergency cases require the Emergency Room!" };
        }

        // Valid assignment (or risky ER override)
        this.waiting.splice(idx, 1);
        p.status = "in_service";
        p.assignedDocId = doc.id;
        const spot = DOC_SPOTS[doc.id];
        p.path = [{ x: 760, y: spot.bedY }, { x: spot.bedX, y: spot.bedY }];

        doc.status = "busy";
        doc.currentPatient = p;
        doc.serviceTotal = p.serviceTime;
        doc.serviceRemaining = p.serviceTime;
        doc.progBg.setVisible(true);
        doc.progFill.setVisible(true);

        const freeGen = this.doctors.filter((d) => d.roleCode === "general" && d.status === "available");

        if (p.priority !== "emergency" && doc.roleCode === "emergency") {
          this.misallocations++;
          this.erMisallocations++;
          this.rippleCount++;
          const erWaiting = this.waiting.some((x) => x.priority === "emergency");
          this.decisionLog.push({
            time: formatMMSS(this.elapsed),
            kind: "mistake",
            yourDecision: `Assigned ${p.id} (${p.priority.toUpperCase()} — ${p.complaint}) to Emergency Room.`,
            consequence: erWaiting
              ? `An Emergency patient was waiting and got blocked for ${p.serviceTime}s!`
              : freeGen.length > 0
                ? `Occupied the ER while ${freeGen[0].name} (General) was free.`
                : `Removed critical safety buffer for ${p.serviceTime}s.`,
            betterAlternative: freeGen.length > 0
              ? `Use ${freeGen[0].name} (${freeGen[0].roomLabel}) and keep ER free.`
              : `Hold briefly for a General room to open.`
          });
          this.spawnRipple(spot.bedX, spot.bedY, 0xef4444);
          this.spawnFloat(spot.bedX, spot.bedY - 26, "⚠ RIPPLE RISK!", "#fbbf24");
          this.cameras.main.shake(180, 0.006);
          this.pushLog(`Ripple! ${p.id} (${p.priority.toUpperCase()}) sent to ER.`, "ripple");
          this.setCoach(`Careful! Putting ${p.id} (${p.priority.toUpperCase()}) in the ER locks out critical emergencies!`, "Ripple Effect Warning");
          audio.ripple();
          controller.callbacks.onCoachEvent?.({ kind: "misallocation", priority: p.priority, erWaiting });
        } else {
          if (p.priority === "emergency") {
            this.decisionLog.push({
              time: formatMMSS(this.elapsed),
              kind: "best",
              yourDecision: `Fast-tracked ${p.id} (EMERGENCY) to Dr. Sofia after ${p.waitTime.toFixed(1)}s wait.`,
              consequence: "Critical patient handled promptly — zero ripple escalation!",
              betterAlternative: "Optimal choice!"
            });
            this.setCoach("Great priority call! Fast ER routing prevents chain-reaction congestion.", "Smart Operations");
          }
          this.spawnFloat(spot.bedX, spot.bedY - 26, p.priority === "emergency" ? "+FAST ER!" : "+MATCH!", "#34d399");
          this.pushLog(`${p.id} → ${doc.roomLabel}`, "good");
          audio.assign();
        }

        this.setSelectedPatient(null);
        this.recomputeIntelligence();
        this.emitSync();
        return { ok: true };
      }

      completePatient(doc) {
        const p = doc.currentPatient;
        p.status = "served";
        this.served.push(p);
        this.spawnRipple(DOC_SPOTS[doc.id].bedX, DOC_SPOTS[doc.id].bedY, 0x34d399);
        this.spawnFloat(DOC_SPOTS[doc.id].bedX, DOC_SPOTS[doc.id].bedY - 24, `✓ ${p.id} SERVED`, "#4ade80");
        p.sprite?.destroy();
        p.badge?.destroy();
        p.ring?.destroy();
        p.shadow?.destroy();

        doc.currentPatient = null;
        doc.status = "available";
        doc.serviceRemaining = 0;
        doc.serviceTotal = 0;
        doc.servedCount++;
        doc.progBg.setVisible(false);
        doc.progFill.setVisible(false);
        this.pushLog(`✓ ${doc.name} finished ${p.id}!`, "good");
        audio.taskDone();
      }

      triggerConsole(taskType) {
        if (this.paused || this.taskFrozen || this.ended) return;
        if (taskType === "doctor_call") {
          const off = this.doctors.find((d) => d.status === "offline");
          if (!off) {
            this.spawnFloat(530, 610, "ALL DOCS ACTIVE", "#34d399");
            return;
          }
          this.taskFrozen = true;
          controller.callbacks.onOpenTask?.({ type: "doctor_call", doctorName: off.fullName, docId: off.id });
        } else if (taskType === "pharmacy") {
          this.taskFrozen = true;
          controller.callbacks.onOpenTask?.({ type: "pharmacy", supply: Math.round(this.supply) });
        } else if (taskType === "registration") {
          if (!this.regReady) {
            this.spawnFloat(150, 255, `WAIT ${Math.ceil(this.regCooldown)}s`, "#fbbf24");
            return;
          }
          this.taskFrozen = true;
          controller.callbacks.onOpenTask?.({ type: "registration" });
        }
      }

      completeMiniTask(type, docId) {
        this.taskFrozen = false;
        this.tasksCompleted++;
        audio.taskDone();
        if (type === "pharmacy") {
          this.supply = 100;
          this.spawnFloat(530, 75, "SUPPLIES 100%!", "#4ade80");
          this.spawnRipple(530, 88, 0x34d399);
          this.pushLog("💊 Pharmacy restocked! Treatment speed boosted.", "good");
        } else if (type === "doctor_call") {
          const doc = this.doctors.find((d) => d.id === docId || d.status === "offline");
          if (doc) {
            doc.status = "available";
            doc.offlineRemaining = 0;
            this.outages.forEach((w) => { if (w.docId === doc.id && w.end > this.elapsed) w.end = this.elapsed; });
            this.spawnFloat(DOC_SPOTS[doc.id].x, DOC_SPOTS[doc.id].y - 30, "DOCTOR BACK!", "#4ade80");
            this.pushLog(`✓ ${doc.name} paged back early from Doctor Room!`, "good");
          }
        } else if (type === "registration") {
          this.regReady = false;
          this.regCooldown = 14;
          const oldest = this.waiting[0];
          if (oldest) oldest.waitTime = Math.max(0, oldest.waitTime - 6);
          this.spawnFloat(150, 255, "CHECK-IN BONUS!", "#22d3ee");
          this.pushLog("📋 Fast Registration cut waiting queue stress!", "good");
        }
        this.emitSync();
      }

      cancelMiniTask() {
        this.taskFrozen = false;
      }

      findDoctorRoomAt(wx, wy) {
        for (const doc of this.doctors) {
          const r = ROOMS[doc.roomKey];
          if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
            return doc;
          }
        }
        return null;
      }

      handleInteractKey() {
        if (this.paused || this.taskFrozen || this.ended || !this.activePrompt) return;
        const ap = this.activePrompt;
        if (ap.kind === "patient") {
          audio.pickup();
          this.setSelectedPatient(this.selectedPatientId === ap.id ? null : ap.id);
        } else if (ap.kind === "doctor") {
          if (this.selectedPatientId) this.assignPatient(this.selectedPatientId, ap.id);
        } else if (ap.kind === "console") {
          this.triggerConsole(ap.task);
        }
      }

      triggerEvent(ev) {
        const meta = EVENTS_META[ev.type] || EVENTS_META.PATIENT_SURGE;
        if (ev.type === "PATIENT_SURGE") {
          const cnt = ev.count || 3;
          this.spawnPatient("urgent");
          for (let i = 1; i < cnt; i++) this.spawnPatient("routine");
        } else if (ev.type === "EMERGENCY_ARRIVAL") {
          this.spawnPatient("emergency");
        } else if (ev.type === "AMBULANCE_DOUBLE") {
          this.spawnPatient("emergency");
          this.spawnPatient("urgent");
        } else if (ev.type === "PHARMACY_SHORTAGE") {
          this.supply = Math.max(15, this.supply - 38);
          this.spawnRipple(530, 88, 0xf59e0b);
        } else if (ev.type === "DOCTOR_UNAVAILABLE") {
          const gen = this.doctors.filter((d) => d.roleCode === "general" && d.status === "available");
          const target = gen[0];
          if (target) {
            target.status = "offline";
            target.offlineRemaining = ev.duration || 15;
            this.outages.push({ docId: target.id, start: this.elapsed, end: this.elapsed + target.offlineRemaining });
            this.spawnRipple(DOC_SPOTS[target.id].x, DOC_SPOTS[target.id].y, 0xf59e0b);
          }
        }
        this.rippleCount++;
        this.cameras.main.shake(260, 0.007);
        this.pushLog(`${meta.icon} ${meta.title}`, "event");
        audio.alert();
        controller.callbacks.onEvent?.(meta);
      }

      spawnRipple(x, y, color) {
        const c = this.add.circle(x, y, 16).setStrokeStyle(6, color, 0.95).setDepth(30);
        this.tweens.add({
          targets: c,
          scale: 8,
          alpha: 0,
          duration: 950,
          ease: "Cubic.easeOut",
          onComplete: () => c.destroy()
        });
      }

      spawnFloat(x, y, text, color) {
        const t = this.add.text(x, y, text, {
          fontFamily: "Fredoka, sans-serif", fontSize: "18px", fontStyle: "bold",
          color, stroke: "#090f1d", strokeThickness: 5
        }).setOrigin(0.5).setDepth(40);
        this.tweens.add({
          targets: t,
          y: y - 48,
          alpha: 0,
          duration: 1200,
          ease: "Cubic.easeOut",
          onComplete: () => t.destroy()
        });
      }

      pushLog(text, type = "info") {
        this.eventLog.unshift({ time: formatMMSS(this.elapsed), text, type });
        if (this.eventLog.length > 14) this.eventLog.pop();
      }

      setCoach(text, sub = "LIVE COACH") {
        this.coachText = text;
        this.coachSub = sub;
      }

      recomputeIntelligence() {
        const erWait = this.waiting.filter((p) => p.priority === "emergency");
        const genWait = this.waiting.filter((p) => p.priority !== "emergency");
        const erDoc = this.doctors.find((d) => d.roleCode === "emergency");
        const freeGen = this.doctors.filter((d) => d.roleCode === "general" && d.status === "available");
        const offDocs = this.doctors.filter((d) => d.status === "offline");

        let bn = null;
        if (erWait.length > 0 && erDoc.status === "busy") {
          const blk = erDoc.currentPatient && erDoc.currentPatient.priority !== "emergency";
          bn = {
            key: "er", severity: "critical",
            title: blk ? "ER BLOCKED BY RIPPLE!" : "EMERGENCY QUEUE OVERLOADED",
            message: `${erWait.length} Emergency waiting for Dr. Sofia.`,
            suggestion: "Keep Emergency Room strictly for Red cases!"
          };
        } else if (this.waiting.length >= controller.level.capacity) {
          bn = {
            key: "full", severity: "critical",
            title: "WAITING AREA FULL!",
            message: `Queue hit ${this.waiting.length}/${controller.level.capacity}.`,
            suggestion: freeGen.length ? `Assign patient to ${freeGen[0].roomLabel}!` : "Clear next open room fast!"
          };
        } else if (this.supply < 30) {
          bn = {
            key: "supply", severity: "warn",
            title: "LOW PHARMACY SUPPLIES!",
            message: `Stock at ${Math.round(this.supply)}% — treatments slowed 25%!`,
            suggestion: "Visit PHARMACY (top) and press E to restock!"
          };
        } else if (genWait.length >= 4) {
          bn = {
            key: "gen", severity: "warn",
            title: "LONG GENERAL WAIT TIMES",
            message: `${genWait.length} patients waiting.`,
            suggestion: offDocs.length ? `Page ${offDocs[0].name} in Doctor Room!` : "Route Urgent cases first!"
          };
        }

        if (bn) {
          if (!this.bottleneckActive || this.lastBnKey !== bn.key) {
            this.bottleneckCount++;
            this.lastBnKey = bn.key;
          }
          this.bottleneckActive = true;
        } else {
          this.bottleneckActive = false;
          this.lastBnKey = null;
        }
        this.currentBn = bn;

        const recs = [];
        if (erWait.length > 0 && erDoc.status === "available") recs.push({ tone: "critical", text: `Assign ${erWait[0].id} (RED) to Emergency Room now!` });
        if (offDocs.length > 0) recs.push({ tone: "urgent", text: `Visit Doctor Room to page ${offDocs[0].name} back (${Math.ceil(offDocs[0].offlineRemaining)}s left).` });
        if (this.supply < 40) recs.push({ tone: "urgent", text: `Pharmacy stock low (${Math.round(this.supply)}%) — restock to keep speed high!` });
        if (genWait.length > 0 && freeGen.length > 0) {
          const next = genWait.find((p) => p.priority === "urgent") || genWait[0];
          recs.push({ tone: "ok", text: `${freeGen[0].roomLabel} open — assign ${next.id} (${next.priority.toUpperCase()}).` });
        }
        if (recs.length === 0) recs.push({ tone: "ok", text: "Hospital flow balanced! Keep ER clear for unexpected waves." });
        this.recs = recs.slice(0, 3);
      }

      moveEntity(e, dt, speed) {
        if (!e.path || !e.path.length) return;
        const t = e.path[0];
        const dx = t.x - e.x, dy = t.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d < 4) { e.x = t.x; e.y = t.y; e.path.shift(); return; }
        const st = Math.min(d, speed * dt);
        e.x += (dx / d) * st;
        e.y += (dy / d) * st;
      }

      update(time, deltaMs) {
        if (this.paused || this.taskFrozen || this.ended) return;
        const dt = Math.min(0.05, deltaMs / 1000);
        this.elapsed += dt;
        this.remaining = Math.max(0, controller.level.duration - this.elapsed);

        if (!this.regReady) {
          this.regCooldown -= dt;
          if (this.regCooldown <= 0) this.regReady = true;
        }

        // Player WASD / Arrow movement inside walkable hospital bounds
        let vx = 0, vy = 0;
        if (this.cursors.left.isDown || this.keys.A.isDown) vx -= 1;
        if (this.cursors.right.isDown || this.keys.D.isDown) vx += 1;
        if (this.cursors.up.isDown || this.keys.W.isDown) vy -= 1;
        if (this.cursors.down.isDown || this.keys.S.isDown) vy += 1;
        if (vx !== 0 || vy !== 0) {
          const len = Math.hypot(vx, vy);
          this.player.x = clamp(this.player.x + (vx / len) * this.player.speed * dt, 70, WORLD_W - 70);
          this.player.y = clamp(this.player.y + (vy / len) * this.player.speed * dt, 66, WORLD_H - 64);
          this.player.bob += dt * 15;
          this.playerSprite.setFlipX(vx < 0);
        }
        const bobOffset = (vx !== 0 || vy !== 0) ? Math.abs(Math.sin(this.player.bob)) * 4 : Math.sin(time * 0.004) * 1.5;
        this.playerSprite.setPosition(this.player.x, this.player.y - bobOffset);
        this.playerShadow.setPosition(this.player.x, this.player.y + 24);
        this.playerTag.setPosition(this.player.x, this.player.y - 38 - bobOffset);
        this.carryBadge.setPosition(this.player.x, this.player.y + 38);

        // Pharmacy drain creates real multi-room ripple pressure!
        this.supply = clamp(this.supply - (controller.level.supplyDrainRate || 0.7) * dt, 10, 100);
        const speedFactor = this.supply < 30 ? 0.75 : 1.0;
        this.supplyFill.setSize(186 * (this.supply / 100), 6);
        this.supplyFill.setFillStyle(this.supply < 30 ? 0xef4444 : this.supply < 55 ? 0xf59e0b : 0x34d399);
        this.supplyLbl.setText(`${Math.round(this.supply)}%`);

        // Scheduled arrivals
        if (this.elapsed >= this.nextArrivalAt && this.remaining > 6 && this.scheduledCount < controller.level.basePatients) {
          const r = Math.random();
          const prio = r < controller.level.emergencyChance ? "emergency" : r < controller.level.emergencyChance + controller.level.urgentChance ? "urgent" : "routine";
          this.spawnPatient(prio);
          this.scheduledCount++;
          const [minI, maxI] = controller.level.arrivalInterval;
          this.nextArrivalAt = this.elapsed + minI + Math.random() * (maxI - minI);
        }

        // Scheduled level events
        (controller.level.events || []).forEach((ev, idx) => {
          if (!this.triggeredEvents.has(idx) && this.elapsed >= ev.at) {
            this.triggeredEvents.add(idx);
            this.triggerEvent(ev);
          }
        });

        // Update waiting patients
        for (const p of this.waiting) {
          p.waitTime += dt;
          if (p.isDragging) continue;
          this.moveEntity(p, dt, 175);
          p.sprite.setPosition(p.x, p.y);
          p.shadow.setPosition(p.x, p.y + 15);
          p.badge.setPosition(p.x, p.y - 23);

          const pm = PRIORITIES[p.priority];
          const ratio = clamp(p.waitTime / pm.maxPatience, 0, 1);
          p.ring.clear();
          p.ring.lineStyle(3, this.selectedPatientId === p.id ? 0x22d3ee : ratio > 0.7 ? 0xef4444 : ratio > 0.45 ? 0xf59e0b : 0x14b8a6, 0.95);
          p.ring.beginPath();
          p.ring.arc(p.x, p.y + 14, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ratio));
          p.ring.strokePath();
        }

        // Update doctors & room highlights
        const selP = this.selectedPatientId ? this.waiting.find((x) => x.id === this.selectedPatientId) : null;
        for (const doc of this.doctors) {
          const room = ROOMS[doc.roomKey];
          doc.highlight.clear();
          if (selP && doc.status === "available") {
            if (selP.priority === "emergency" && doc.roleCode === "general") {
              doc.highlight.lineStyle(4, 0xef4444, 0.55);
              doc.highlight.strokeRoundedRect(room.x + 4, room.y + 4, room.w - 8, room.h - 8, 14);
            } else if (selP.priority !== "emergency" && doc.roleCode === "emergency") {
              doc.highlight.lineStyle(5, 0xf59e0b, 0.9);
              doc.highlight.strokeRoundedRect(room.x + 4, room.y + 4, room.w - 8, room.h - 8, 14);
            } else {
              doc.highlight.lineStyle(5, 0x34d399, 0.95);
              doc.highlight.strokeRoundedRect(room.x + 4, room.y + 4, room.w - 8, room.h - 8, 14);
            }
          }

          if (doc.status === "offline") {
            doc.offlineRemaining -= dt;
            doc.sprite.setAlpha(0.35);
            doc.statusText.setText(`BREAK ${Math.ceil(doc.offlineRemaining)}s`).setColor("#f59e0b");
            if (doc.offlineRemaining <= 0) {
              doc.status = "available";
              doc.sprite.setAlpha(1);
              this.spawnFloat(DOC_SPOTS[doc.id].x, DOC_SPOTS[doc.id].y - 30, "BACK ONLINE!", "#4ade80");
              controller.callbacks.onEvent?.(EVENTS_META.RESOURCE_RECOVERY);
            }
          } else if (doc.status === "busy" && doc.currentPatient) {
            const cp = doc.currentPatient;
            this.moveEntity(cp, dt, 240);
            cp.sprite.setPosition(cp.x, cp.y);
            cp.shadow.setPosition(cp.x, cp.y + 15);
            cp.badge.setPosition(cp.x, cp.y - 23);
            cp.ring.clear();

            doc.sprite.setAlpha(1);
            doc.busyTime += dt;
            doc.serviceRemaining -= dt * speedFactor;
            doc.statusText.setText(`BUSY ${Math.ceil(doc.serviceRemaining)}s`).setColor("#c084fc");
            const pct = clamp((doc.serviceTotal - doc.serviceRemaining) / Math.max(1, doc.serviceTotal), 0, 1);
            doc.progFill.setSize(114 * pct, 6);
            doc.progFill.setFillStyle(doc.roleCode === "emergency" && cp.priority !== "emergency" ? 0xf59e0b : 0x22d3ee);

            if (doc.serviceRemaining <= 0) this.completePatient(doc);
          } else {
            doc.sprite.setAlpha(1);
            doc.statusText.setText("READY").setColor("#34d399");
          }
        }

        // Update console visual pulse
        const anyOff = this.doctors.some((d) => d.status === "offline");
        this.consoleGlows.docroom.pad.setStrokeStyle(3, anyOff ? 0xf59e0b : 0x475569);
        this.consoleGlows.pharmacy.pad.setStrokeStyle(3, this.supply < 45 ? 0xf59e0b : 0x34d399);
        this.consoleGlows.reception.pad.setStrokeStyle(3, this.regReady ? 0x22d3ee : 0x475569);

        // Compute nearest interactable for [E] prompt
        this.updateNearestPrompt();

        if (this.waiting.length >= controller.level.capacity) this.overloadSeconds += dt;
        this.waitBadge.setText(`QUEUE ${this.waiting.length}/${controller.level.capacity}`);
        this.waitBadge.setColor(this.waiting.length >= controller.level.capacity ? "#ff4d6d" : "#22d3ee");

        this.recomputeIntelligence();

        if (time - this.lastSync > 160) {
          this.lastSync = time;
          this.emitSync();
        }

        if (this.remaining <= 0) {
          this.finishShift();
        }
      }

      updateNearestPrompt() {
        let best = null;
        let bestDist = 76;

        // Waiting patients
        for (const p of this.waiting) {
          const d = Math.hypot(this.player.x - p.x, this.player.y - p.y);
          if (d < bestDist) {
            bestDist = d;
            best = { kind: "patient", id: p.id, x: p.x, y: p.y - 50, text: `[E] PICK ${p.id}` };
          }
        }
        // Doctor assignment if carrying a patient
        if (this.selectedPatientId) {
          for (const doc of this.doctors) {
            const spot = DOC_SPOTS[doc.id];
            const d = Math.hypot(this.player.x - spot.bedX, this.player.y - spot.bedY);
            if (d < 110) {
              best = { kind: "doctor", id: doc.id, x: spot.bedX, y: spot.bedY - 46, text: `[E] ASSIGN → ${doc.roomLabel}` };
              break;
            }
          }
        }
        // Consoles
        Object.values(CONSOLES).forEach((c) => {
          const d = Math.hypot(this.player.x - c.x, this.player.y - c.y);
          if (d < 78) {
            best = { kind: "console", task: c.task, x: c.x, y: c.y - 34, text: `[E] ${c.label}` };
          }
        });

        this.activePrompt = best;
        if (best) {
          this.promptText.setText(best.text).setPosition(best.x, best.y).setVisible(true);
        } else {
          this.promptText.setVisible(false);
        }
      }

      getSummary() {
        const all = [...this.served, ...this.waiting];
        const avgWait = all.length ? all.reduce((s, p) => s + p.waitTime, 0) / all.length : 0;
        const er = all.filter((p) => p.priority === "emergency");
        const erAvgDelay = er.length ? er.reduce((s, p) => s + p.waitTime, 0) / er.length : 0;
        const utilization = clamp(Math.round((this.doctors.reduce((s, d) => s + d.busyTime, 0) / (3 * Math.max(1, this.elapsed))) * 100), 0, 100);
        const inServiceCount = this.doctors.filter((d) => d.status === "busy").length;
        return {
          levelId: controller.level.id,
          levelName: controller.level.name,
          servedCount: this.served.length,
          waitingCount: this.waiting.length,
          totalPatients: this.patientSeq,
          inServiceCount,
          avgWait,
          erAvgDelay,
          utilization,
          misallocations: this.misallocations,
          erRippleDelays: this.erRippleDelays,
          bottleneckCount: this.bottleneckCount,
          overloadSeconds: this.overloadSeconds,
          tasksCompleted: this.tasksCompleted,
          ripples: this.rippleCount,
          arrivals: this.allArrivals,
          outages: this.outages,
          decisions: this.decisionLog,
          bestDecision: this.decisionLog.find((d) => d.kind === "best")?.yourDecision || (this.misallocations === 0 ? "Protected Emergency Room all shift with zero mismatches!" : `Treated ${this.served.length} patients under pressure.`),
          biggestMistake: this.decisionLog.find((d) => d.kind === "mistake")?.yourDecision || (this.waiting.length > 3 ? `Left ${this.waiting.length} patients waiting when shift ended.` : "No major misallocations detected!")
        };
      }

      emitSync() {
        const sum = this.getSummary();
        controller.callbacks.onState?.({
          remaining: this.remaining,
          remainingText: formatMMSS(this.remaining),
          supply: Math.round(this.supply),
          stress: clamp(Math.round((this.waiting.length / controller.level.capacity) * 58 + (this.waiting.filter((p) => p.priority === "emergency").length * 18) + (this.supply < 30 ? 18 : 0)), 0, 100),
          servedCount: sum.servedCount,
          totalPatients: sum.totalPatients,
          expectedTotal: Math.max(controller.level.basePatients, sum.totalPatients),
          waiting: this.waiting.map((p) => ({
            id: p.id, complaint: p.complaint, priority: p.priority,
            waitTime: p.waitTime, serviceTime: p.serviceTime, look: p.look
          })),
          doctors: this.doctors.map((d) => ({
            id: d.id, name: d.name, roomLabel: d.roomLabel, roleCode: d.roleCode,
            status: d.status, remaining: d.status === "offline" ? d.offlineRemaining : d.serviceRemaining
          })),
          selectedPatientId: this.selectedPatientId,
          ripples: this.rippleCount,
          tasksCompleted: this.tasksCompleted,
          bottleneck: this.currentBn,
          recs: this.recs,
          coachText: this.coachText,
          coachSub: this.coachSub,
          eventLog: this.eventLog
        });
      }

      finishShift() {
        if (this.ended) return;
        this.ended = true;
        audio.victory();
        controller.callbacks.onEnd?.(this.getSummary());
      }
    }

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: this.container,
      width: WORLD_W,
      height: WORLD_H,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      backgroundColor: this.level.theme.bg,
      scene: [HospitalScene]
    });
  }

  selectPatient(id) { this.scene?.setSelectedPatient(id); }
  assignSelectedToDoctor(docId) { if (this.scene?.selectedPatientId) this.scene.assignPatient(this.scene.selectedPatientId, docId); }
  dropPatientAtClientPoint(patientId, clientX, clientY) {
    const canvas = this.game?.canvas;
    if (!canvas || !this.scene) return false;
    const rect = canvas.getBoundingClientRect();
    const wx = ((clientX - rect.left) / rect.width) * WORLD_W;
    const wy = ((clientY - rect.top) / rect.height) * WORLD_H;
    const doc = this.scene.findDoctorRoomAt(wx, wy);
    if (!doc) return false;
    const res = this.scene.assignPatient(patientId, doc.id);
    return Boolean(res.ok);
  }
  triggerTask(task) { this.scene?.triggerConsole(task); }
  completeTask(type, docId) { this.scene?.completeMiniTask(type, docId); }
  cancelTask() { this.scene?.cancelMiniTask(); }
  setPaused(p) { if (this.scene) this.scene.paused = p; }
  destroy() {
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
      this.scene = null;
    }
  }
}
