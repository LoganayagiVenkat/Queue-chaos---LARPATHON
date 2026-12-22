# Queue Chaos – The Ripple Effect

**A Full-Stack 2D Hospital Operations Strategy Game**  
*"One decision can change the entire hospital."*

> **Educational Simulation Notice:** Uses fictional patient scenarios and predefined urgency categories. Does **not** provide medical diagnosis or clinical triage.

## Tech Stack
- **Frontend:** React 18, Phaser 3 (2D top-down hospital game world), Socket.IO client, Web Audio API (SFX + toggleable background music)
- **Backend:** Node.js, Express.js, MongoDB (Mongoose with automatic persistent JSON fallback at `backend/data/store.json`), Socket.IO

## Key Features
- **Original Cartoon Hospital Art & Single Source of Truth:** Every character portrait in the Queue Strip, Character Select, Briefing, and Results uses the **exact same SVG texture renderer** as the Phaser 3 map sprites!
- **6 Interactive Hospital Rooms:** Reception, Waiting Area, General Consultation 1 & 2, Emergency Room, Pharmacy, and Doctor Room.
- **WASD / Arrow Movement + `E` / Click Interactions:** Walk your customized hospital manager around the hospital, pick up waiting patients, assign them to suitable doctors, and trigger mini-tasks.
- **4 Visually & Mechanically Distinct Levels:**
  - `LVL 1` **The Rush Hour** (Cyan morning shift, all doctors ready)
  - `LVL 2` **Doctor Shortage** (Amber caution shift, Dr. Liam starts on break!)
  - `LVL 3` **Emergency Surge** (Crimson red-alert shift, ambulance double waves!)
  - `LVL 4` **Hospital Overload** (Purple night crisis, Dr. Maya resting + low pharmacy stock!)
- **3 Real Interactive Mini-Tasks:** Reception Check-In Badge Stamp, Pharmacy Supply Crate Restock, and Doctor Room Pager Call-Back.
- **Live Ripple Effect + What-If Decision Replay:** Authoritative server scoring (`S`/`A`/`B/C`), Socket.IO real-time leaderboard updates, game history, and optional server-side Gemini AI Coach.

## Quick Start
```powershell
npm run install:all
npm run build
npm start
```
Then open **`http://localhost:3000`** in your browser!

### Optional Development Mode (Hot Reload)
Run in two terminals:
```powershell
npm run dev:backend
npm run dev:frontend
```

### Environment Variables
Copy `.env.example` to `backend/.env`:
- `PORT=3000`
- `MONGODB_URI=mongodb://127.0.0.1:27017/queue_chaos` *(optional — auto-falls back to JSON storage if MongoDB is unavailable)*
- `GEMINI_API_KEY=` *(optional — server-side only; built-in rules coach works offline)*

## Folder Structure
```
Larpathon/
├── backend/
│   ├── server.js       # Express + Socket.IO + MongoDB/JSON API server
│   ├── gameRules.js    # Authoritative levels, scenarios, scoring & What-If replay
│   ├── models.js       # Mongoose schemas (Player, GameSession)
│   └── store.js        # Dual MongoDB / JSON persistence layer
├── frontend/
│   ├── src/
│   │   ├── PhaserHospital.js  # Phaser 3 2D 6-room hospital world
│   │   ├── characters.js      # Shared original hospital cartoon character art
│   │   ├── audio.js           # Web Audio SFX + background music loop
│   │   ├── gameData.js        # 4 distinct levels, outfits, doctors & scenarios
│   │   ├── api.js             # REST + Socket.IO client
│   │   └── components/        # MainMenu, CharacterSelect, Briefing, GameHUD, MiniTaskModal, ResultsScreen, Modals
└── package.json        # Root scripts (install:all, build, start)
```
