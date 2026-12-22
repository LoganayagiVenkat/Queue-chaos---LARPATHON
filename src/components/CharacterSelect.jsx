import React, { useState } from "react";
import { CharacterAvatar } from "../characters.jsx";
import { OUTFITS, OUTFIT_COLORS } from "../gameData.js";
import { audio } from "../audio.js";

export default function CharacterSelect({ player, onConfirm, onBack }) {
  const [name, setName] = useState(player.name || "OPS MANAGER");
  const [outfit, setOutfit] = useState(player.outfit || OUTFITS[0]);
  const [color, setColor] = useState(player.color || OUTFIT_COLORS[0].hex);

  return (
    <div className="screen-sub">
      <div className="sub-top">
        <button className="gbtn gbtn-sm gbtn-dark" onClick={onBack}>← BACK</button>
        <div className="sub-heading">CHARACTER SELECTION</div>
        <div style={{ width: 88 }} />
      </div>

      <div className="char-layout">
        <div className="char-preview-card">
          <div className="spotlight" />
          <CharacterAvatar
            skin="#e8b893"
            hair="#211f2e"
            hairStyle="short"
            uniform={color}
            coat={outfit.coat}
            accessory={outfit.accessory}
            role="player"
            size={150}
          />
          <h3>{name.trim() || "OPS MANAGER"}</h3>
          <p>{outfit.name} · {outfit.desc}</p>
        </div>

        <div className="char-controls-card">
          <label className="field-lbl">YOUR MANAGER NAME</label>
          <input
            className="ginput"
            maxLength={18}
            value={name}
            onChange={(e) => setName(e.target.value.toUpperCase())}
            placeholder="ENTER NAME..."
          />

          <label className="field-lbl">CHOOSE OUTFIT</label>
          <div className="outfit-grid">
            {OUTFITS.map((o) => (
              <button
                key={o.id}
                className={`outfit-tile ${outfit.id === o.id ? "active" : ""}`}
                onClick={() => { audio.click(); setOutfit(o); }}
              >
                <CharacterAvatar
                  skin="#e8b893"
                  hair="#211f2e"
                  uniform={color}
                  coat={o.coat}
                  accessory={o.accessory}
                  role="player"
                  size={50}
                />
                <strong>{o.name}</strong>
                <small>{o.desc}</small>
              </button>
            ))}
          </div>

          <label className="field-lbl">UNIFORM COLOR</label>
          <div className="color-row">
            {OUTFIT_COLORS.map((c) => (
              <button
                key={c.hex}
                className={`swatch ${color === c.hex ? "active" : ""}`}
                style={{ background: c.hex }}
                title={c.name}
                onClick={() => { audio.click(); setColor(c.hex); }}
              />
            ))}
          </div>

          <button
            className="gbtn gbtn-green gbtn-lg"
            onClick={() => {
              audio.taskDone();
              onConfirm({ name: name.trim() || "OPS MANAGER", outfit, color });
            }}
          >
            ✓ CONFIRM CHARACTER
          </button>
        </div>
      </div>
    </div>
  );
}
