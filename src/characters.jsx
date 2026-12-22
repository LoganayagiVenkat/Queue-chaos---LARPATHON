/* ==========================================================
   ORIGINAL HOSPITAL CARTOON CHARACTER RENDERER
   SINGLE SOURCE OF TRUTH: Used identically for:
   - Queue panel portraits (SVG / Canvas)
   - Character Selection preview
   - Mission Briefing lineup
   - Phaser 3 2D game world sprites!
   NO copied Among Us bean/visor assets — 100% original hospital characters.
   ========================================================== */

import React from "react";

export function buildCharacterSVGMarkup({
  skin = "#f0c8a8",
  hair = "#2c3148",
  hairStyle = "short",
  uniform = "#22d3ee",
  glasses = false,
  role = "patient", // "player" | "doctor" | "patient"
  accessory = "none",
  priority = null,  // "emergency" | "urgent" | "routine" | null
  coat = false,
  size = 64
}) {
  const stroke = "#0d1322";
  const isEr = priority === "emergency";
  const isUrg = priority === "urgent";

  // Hair back
  let hairBack = "";
  let hairFront = "";
  if (hairStyle === "bun") {
    hairFront = `<circle cx="32" cy="11" r="6.5" fill="${hair}" stroke="${stroke}" stroke-width="2.4"/>
      <path d="M18 25 C18 13, 46 13, 46 25 C42 20, 22 20, 18 25 Z" fill="${hair}" stroke="${stroke}" stroke-width="2.4"/>`;
  } else if (hairStyle === "ponytail") {
    hairBack = `<path d="M43 20 Q54 24 51 39 Q46 37 42 28 Z" fill="${hair}" stroke="${stroke}" stroke-width="2.2"/>`;
    hairFront = `<path d="M18 25 C18 13, 46 13, 46 25 C41 20, 22 20, 18 25 Z" fill="${hair}" stroke="${stroke}" stroke-width="2.4"/>`;
  } else if (hairStyle === "bob") {
    hairBack = `<rect x="15" y="19" width="34" height="20" rx="11" fill="${hair}" stroke="${stroke}" stroke-width="2.4"/>`;
    hairFront = `<path d="M18 25 C18 13, 46 13, 46 25 C41 19, 23 19, 18 25 Z" fill="${hair}" stroke="${stroke}" stroke-width="2.4"/>`;
  } else if (hairStyle === "curly") {
    hairFront = `<circle cx="22" cy="16" r="6" fill="${hair}" stroke="${stroke}" stroke-width="2"/>
      <circle cx="32" cy="13" r="6.5" fill="${hair}" stroke="${stroke}" stroke-width="2"/>
      <circle cx="42" cy="16" r="6" fill="${hair}" stroke="${stroke}" stroke-width="2"/>`;
  } else {
    hairFront = `<path d="M18 25 C18 13, 46 13, 46 25 C42 19, 24 19, 18 25 Z" fill="${hair}" stroke="${stroke}" stroke-width="2.4"/>`;
  }

  // Facial expression matching role / predefined patient priority
  let mouth = `<path d="M27.5 34 Q32 37.5 36.5 34" stroke="${stroke}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`;
  let brows = "";
  let sweat = "";
  if (isUrg) {
    mouth = `<path d="M27.5 35.5 Q32 32.5 36.5 35.5" stroke="${stroke}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`;
    brows = `<path d="M23.5 24.5 L28.5 26 M40.5 24.5 L35.5 26" stroke="${hair}" stroke-width="2" stroke-linecap="round"/>`;
  } else if (isEr) {
    mouth = `<ellipse cx="32" cy="35.5" rx="4" ry="2.8" fill="#5e1624" stroke="${stroke}" stroke-width="1.6"/>`;
    brows = `<path d="M23.5 26 L28.5 24 M40.5 26 L35.5 24" stroke="${hair}" stroke-width="2.2" stroke-linecap="round"/>`;
    sweat = `<path d="M45 21 Q48.5 26 45 28.5 Q41.5 26 45 21 Z" fill="#67e8f9" stroke="${stroke}" stroke-width="1.5"/>`;
  }

  const glassesEl = glasses
    ? `<rect x="22" y="26.5" width="8" height="5.5" rx="2" fill="rgba(255,255,255,0.22)" stroke="${stroke}" stroke-width="1.8"/>
       <rect x="34" y="26.5" width="8" height="5.5" rx="2" fill="rgba(255,255,255,0.22)" stroke="${stroke}" stroke-width="1.8"/>
       <line x1="30" y1="29" x2="34" y2="29" stroke="${stroke}" stroke-width="1.8"/>`
    : "";

  // Torso clothing
  const isDoctor = role === "doctor";
  const showCoat = isDoctor || coat;
  const body = showCoat
    ? `<path d="M13 58 L17 42 Q32 39 47 42 L51 58 Z" fill="#f8fafc" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"/>
       <path d="M25 41 L32 52 L39 41 Z" fill="${uniform}" stroke="${stroke}" stroke-width="1.8"/>`
    : `<path d="M13 58 L17 42 Q32 39 47 42 L51 58 Z" fill="${uniform}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"/>
       <path d="M25 41 Q32 46 39 41" fill="none" stroke="${stroke}" stroke-width="1.8"/>`;

  // Role accessories
  let extras = "";
  if (isDoctor) {
    extras += `<path d="M21 43 C20 51, 25 53, 27 51" fill="none" stroke="#475569" stroke-width="2.2" stroke-linecap="round"/>
               <circle cx="27" cy="51" r="2.6" fill="${uniform}" stroke="${stroke}" stroke-width="1.5"/>
               <rect x="37" y="47" width="6" height="6" rx="1.5" fill="${uniform}" stroke="${stroke}" stroke-width="1.3"/>
               <path d="M40 48.5 V51.5 M38.5 50 H41.5" stroke="#fff" stroke-width="1.2"/>`;
  }
  if (accessory === "headset") {
    extras += `<path d="M17 26 C17 13, 47 13, 47 26" fill="none" stroke="#0f172a" stroke-width="2.5"/>
               <rect x="14.5" y="25" width="4.5" height="8" rx="2" fill="#38bdf8" stroke="${stroke}" stroke-width="1.4"/>
               <path d="M17 32 Q22 36 27 35" fill="none" stroke="#0f172a" stroke-width="1.8"/>`;
  } else if (accessory === "cap") {
    extras += `<path d="M16 21 Q32 10 48 21 L49 23 L15 23 Z" fill="${uniform}" stroke="${stroke}" stroke-width="2.2"/>`;
  } else if (accessory === "clipboard") {
    extras += `<rect x="44" y="44" width="11" height="13" rx="2" fill="#e2e8f0" stroke="${stroke}" stroke-width="1.8"/>
               <rect x="47" y="42" width="5" height="3" rx="1" fill="#f59e0b" stroke="${stroke}" stroke-width="1.2"/>`;
  } else if (accessory === "badge") {
    extras += `<rect x="20" y="46" width="8" height="9" rx="1.5" fill="#fde047" stroke="${stroke}" stroke-width="1.4"/>`;
  }

  // Priority ring border for patients
  const ringColor =
    priority === "emergency" ? "#ef4444" :
    priority === "urgent" ? "#f59e0b" :
    priority === "routine" ? "#14b8a6" : uniform;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
    <circle cx="32" cy="32" r="29" fill="#0f1c33" stroke="${ringColor}" stroke-width="3.2"/>
    <g>
      ${hairBack}
      ${body}
      <rect x="28" y="36" width="8" height="7" rx="3" fill="${skin}" stroke="${stroke}" stroke-width="2"/>
      <circle cx="18.5" cy="29.5" r="3.4" fill="${skin}" stroke="${stroke}" stroke-width="2"/>
      <circle cx="45.5" cy="29.5" r="3.4" fill="${skin}" stroke="${stroke}" stroke-width="2"/>
      <circle cx="32" cy="28.5" r="13.5" fill="${skin}" stroke="${stroke}" stroke-width="2.6"/>
      ${hairFront}
      ${brows}
      <circle cx="26.5" cy="29" r="2.1" fill="${stroke}"/>
      <circle cx="37.5" cy="29" r="2.1" fill="${stroke}"/>
      <circle cx="25.8" cy="28.2" r="0.8" fill="#fff"/>
      <circle cx="36.8" cy="28.2" r="0.8" fill="#fff"/>
      ${glassesEl}
      ${mouth}
      ${sweat}
      ${extras}
    </g>
  </svg>`;
}

export function CharacterAvatar({ size = 48, className = "", ...props }) {
  const markup = buildCharacterSVGMarkup({ ...props, size });
  return (
    <span
      className={className}
      style={{ display: "inline-flex", width: size, height: size, flexShrink: 0 }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

// Convert identical SVG character markup into an Image data-URL texture for Phaser 3!
export function characterDataURL(opts) {
  const svg = buildCharacterSVGMarkup({ ...opts, size: 96 });
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
