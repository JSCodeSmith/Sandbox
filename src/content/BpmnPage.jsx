import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Play,
  Square,
  Clock,
  CheckSquare,
  User,
  Cpu,
  Plus,
  Minus,
  Maximize2,
  Undo2,
  Redo2,
  Trash2,
  MousePointer2,
  Hand,
  ArrowRight,
  Download,
  Upload,
  Copy,
  Check,
  X,
  Grid3x3,
  Layers,
  BookOpen,
  Code2,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Info,
  FolderOpen,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Self-contained Dark Theme CSS (No Tailwind required)
// ---------------------------------------------------------------------------

const BPMN_CSS = `
.bpmn-root {
  --bg: #050507;
  --bg-elev: #0a0b0f;
  --bg-bar: #0d0e13;
  --bg-panel: #0b0c10;
  --bg-card: #12141b;
  --bg-card-hover: #1a1d27;
  --border: rgba(255, 255, 255, 0.11);
  --border-strong: rgba(255, 255, 255, 0.2);
  --text: #f4f4f5;
  --text-muted: #a1a1aa;
  --text-dim: #71717a;
  --sky: #38bdf8;
  --emerald: #34d399;
  --amber: #fbbf24;
  --violet: #a78bfa;
  --rose: #f43f5e;
  box-sizing: border-box;
  min-height: 100vh;
  width: 100%;
  background: var(--bg);
  color: var(--text);
  display: flex;
  flex-direction: column;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.4;
}

.bpmn-root *, .bpmn-root *::before, .bpmn-root *::after {
  box-sizing: border-box;
}

.bpmn-root button, .bpmn-root input, .bpmn-root select, .bpmn-root textarea {
  font-family: inherit;
  color: inherit;
}

.bpmn-root button {
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  outline: none;
}

.bpmn-root button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

/* Header */
.bpmn-header {
  border-bottom: 1px solid var(--border);
  background: rgba(10, 11, 15, 0.96);
  backdrop-filter: blur(8px);
  position: sticky;
  top: 0;
  z-index: 30;
  padding: 10px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.bpmn-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.bpmn-logo {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.25), rgba(167, 139, 250, 0.2));
  border: 1px solid rgba(255, 255, 255, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.bpmn-crumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.bpmn-crumb-accent {
  color: var(--sky);
  font-weight: 600;
}

.bpmn-title {
  margin: 1px 0 0 0;
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bpmn-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.bpmn-tabs {
  display: flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.65);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 2px;
  gap: 2px;
}

.bpmn-tab {
  padding: 6px 11px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 0.15s, color 0.15s;
}

.bpmn-tab:hover { color: #fff; }
.bpmn-tab.active {
  background: rgba(255, 255, 255, 0.13);
  color: #fff;
}

.bpmn-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 500;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.05);
  color: #e4e4e7;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}

.bpmn-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.12);
  border-color: var(--border-strong);
}

.bpmn-btn-icon {
  padding: 6px;
  min-width: 30px;
  height: 30px;
}

.bpmn-btn-sky {
  background: rgba(56, 189, 248, 0.14);
  border-color: rgba(56, 189, 248, 0.35);
  color: #bae6fd;
}
.bpmn-btn-sky:hover:not(:disabled) {
  background: rgba(56, 189, 248, 0.25);
  border-color: rgba(56, 189, 248, 0.55);
}

.bpmn-btn-violet {
  background: rgba(167, 139, 250, 0.14);
  border-color: rgba(167, 139, 250, 0.35);
  color: #ddd6fe;
}
.bpmn-btn-violet:hover:not(:disabled) {
  background: rgba(167, 139, 250, 0.25);
}

.bpmn-btn-emerald {
  background: rgba(52, 211, 153, 0.14);
  border-color: rgba(52, 211, 153, 0.35);
  color: #a7f3d0;
}
.bpmn-btn-emerald:hover:not(:disabled) {
  background: rgba(52, 211, 153, 0.25);
}

.bpmn-btn-amber {
  background: rgba(251, 191, 36, 0.18);
  border-color: rgba(251, 191, 36, 0.45);
  color: #fde68a;
}

.bpmn-btn-rose {
  background: rgba(244, 63, 94, 0.11);
  border-color: rgba(244, 63, 94, 0.28);
  color: #fda4af;
}
.bpmn-btn-rose:hover:not(:disabled) {
  background: rgba(244, 63, 94, 0.22);
}

.bpmn-btn-primary {
  background: var(--sky);
  border-color: var(--sky);
  color: #050507;
  font-weight: 600;
}
.bpmn-btn-primary:hover:not(:disabled) {
  background: #7dd3fc;
}

/* Studio shell */
.bpmn-studio {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 60px);
  min-height: 580px;
}

/* Toolbar */
.bpmn-toolbar {
  border-bottom: 1px solid var(--border);
  background: var(--bg-bar);
  padding: 8px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.bpmn-toolbar-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.bpmn-sep {
  width: 1px;
  height: 20px;
  background: var(--border);
  margin: 0 2px;
}

.bpmn-zoom-box {
  display: inline-flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid var(--border);
  border-radius: 7px;
  overflow: hidden;
  height: 30px;
}

.bpmn-zoom-box button {
  padding: 0 7px;
  height: 100%;
  color: #d4d4d8;
  display: inline-flex;
  align-items: center;
}
.bpmn-zoom-box button:hover { background: rgba(255, 255, 255, 0.1); }

.bpmn-zoom-val {
  min-width: 46px;
  text-align: center;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #e4e4e7;
}

/* Workspace 3-column layout */
.bpmn-workspace {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

/* Left Palette */
.bpmn-palette {
  width: 220px;
  flex-shrink: 0;
  border-right: 1px solid var(--border);
  background: var(--bg-panel);
  padding: 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bpmn-section-label {
  margin: 0 0 8px 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-dim);
}

.bpmn-palette-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.bpmn-palette-item {
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--bg-card) !important;
  border: 1px solid rgba(255, 255, 255, 0.06) !important;
  color: #e4e4e7 !important;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  cursor: grab;
  transition: background 0.15s, border-color 0.15s;
}

.bpmn-palette-item:hover {
  background: var(--bg-card-hover) !important;
  border-color: rgba(255, 255, 255, 0.18) !important;
}

.bpmn-palette-item:active { cursor: grabbing; }

.bpmn-palette-lane {
  background: rgba(56, 189, 248, 0.1) !important;
  border-color: rgba(56, 189, 248, 0.28) !important;
  color: #bae6fd !important;
  cursor: pointer;
}
.bpmn-palette-lane:hover {
  background: rgba(56, 189, 248, 0.2) !important;
}

.bpmn-hints {
  margin-top: auto;
  border-radius: 9px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid var(--border);
  padding: 10px 11px;
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.55;
}
.bpmn-hints strong {
  color: #f4f4f5;
  font-weight: 600;
}
.bpmn-hints p {
  margin: 2px 0;
}

/* Glyph previews */
.bpmn-glyph-circle {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.bpmn-glyph-inner {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  border: 1px solid;
}
.bpmn-glyph-diamond {
  width: 15px;
  height: 15px;
  transform: rotate(45deg);
  border: 1.8px solid;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  margin-left: 2px;
  flex-shrink: 0;
}
.bpmn-glyph-diamond > span {
  transform: rotate(-45deg);
  display: block;
}

/* Canvas Area */
.bpmn-canvas-wrap {
  flex: 1;
  position: relative;
  overflow: hidden;
  background-color: var(--bg);
  min-width: 0;
  min-height: 460px;
}

.bpmn-svg {
  width: 100%;
  height: 100%;
  display: block;
  user-select: none;
  touch-action: none;
}

.bpmn-banner {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(14, 165, 233, 0.2);
  border: 1px solid rgba(56, 189, 248, 0.5);
  color: #e0f2fe;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  backdrop-filter: blur(8px);
}

.bpmn-toast {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 30;
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  border: 1px solid var(--border-strong);
  background: rgba(17, 19, 26, 0.96);
  color: #f4f4f5;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}
.bpmn-toast.warn {
  background: rgba(69, 26, 3, 0.94);
  border-color: rgba(245, 158, 11, 0.45);
  color: #fde68a;
}

.bpmn-sim-bar {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  max-width: 92%;
  border-radius: 12px;
  background: rgba(14, 16, 23, 0.96);
  border: 1px solid rgba(52, 211, 153, 0.45);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.65);
  padding: 10px 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  backdrop-filter: blur(8px);
}

.bpmn-sim-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: var(--emerald);
  box-shadow: 0 0 10px var(--emerald);
  animation: bpmn-pulse 1.4s infinite ease-in-out;
}
@keyframes bpmn-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.85); }
}

/* Right Inspector */
.bpmn-inspector {
  width: 256px;
  flex-shrink: 0;
  border-left: 1px solid var(--border);
  background: var(--bg-panel);
  padding: 14px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.bpmn-inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bpmn-badge {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: #d4d4d8;
  font-weight: 500;
}

.bpmn-summary-card {
  border-radius: 10px;
  border: 1px solid var(--border);
  background: #111319;
  padding: 14px;
  color: var(--text-muted);
  font-size: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bpmn-summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  text-align: center;
}

.bpmn-stat {
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.06);
  padding: 8px 4px;
}
.bpmn-stat-num {
  font-size: 16px;
  font-weight: 700;
  color: #fff;
}
.bpmn-stat-lbl {
  font-size: 10px;
  color: var(--text-dim);
}

.bpmn-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.bpmn-field label {
  font-size: 11px;
  color: var(--text-muted);
}

.bpmn-input, .bpmn-select, .bpmn-textarea {
  width: 100%;
  padding: 7px 10px;
  border-radius: 7px;
  background: #040406;
  border: 1px solid var(--border-strong);
  color: #fff;
  font-size: 12px;
  outline: none;
}
.bpmn-input:focus, .bpmn-select:focus, .bpmn-textarea:focus {
  border-color: var(--sky);
}
.bpmn-textarea {
  resize: none;
}

.bpmn-swatches {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bpmn-swatch {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 2px solid transparent;
  padding: 0;
}
.bpmn-swatch.active {
  border-color: #fff;
  transform: scale(1.1);
}

.bpmn-inspector-footer {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-size: 11px;
  color: var(--text-dim);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.bpmn-footer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* Templates Dropdown */
.bpmn-dropdown-wrap {
  position: relative;
}
.bpmn-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: 215px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: #101218;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.7);
  padding: 6px;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.bpmn-dropdown-item {
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  border-radius: 7px;
  font-size: 12px;
  color: #e4e4e7;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.bpmn-dropdown-item:hover {
  background: rgba(255, 255, 255, 0.1);
}

/* Guide View */
.bpmn-guide {
  max-width: 1040px;
  width: 100%;
  margin: 0 auto;
  padding: 28px 20px 48px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.bpmn-guide-hero {
  border-radius: 16px;
  border: 1px solid var(--border);
  background: var(--bg-bar);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bpmn-guide-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: #7dd3fc;
  font-size: 11px;
  font-weight: 600;
}
.bpmn-guide-hero h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #fff;
}
.bpmn-guide-hero p {
  margin: 0;
  color: var(--text-muted);
  font-size: 13.5px;
  max-width: 720px;
  line-height: 1.55;
}

.bpmn-guide-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}
.bpmn-guide-card {
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--bg-panel);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bpmn-guide-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.bpmn-guide-card h3 {
  margin: 0;
  font-size: 13.5px;
  color: #fff;
}
.bpmn-guide-card p {
  margin: 0;
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.5;
}

.bpmn-pre {
  margin: 0;
  border-radius: 10px;
  background: #020203;
  border: 1px solid var(--border);
  padding: 14px;
  font-size: 11.5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #d4d4d8;
  overflow-x: auto;
  line-height: 1.55;
  max-height: 320px;
}

/* Modal */
.bpmn-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.bpmn-modal {
  width: 100%;
  max-width: 660px;
  max-height: 85vh;
  border-radius: 14px;
  border: 1px solid var(--border-strong);
  background: #0e1016;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.bpmn-modal-head {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.bpmn-modal-head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}
.bpmn-modal-body {
  padding: 16px 18px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bpmn-modal-foot {
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.bpmn-inline-editor {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.52);
  backdrop-filter: blur(2px);
  padding: 16px;
}
.bpmn-inline-card {
  width: 100%;
  max-width: 340px;
  border-radius: 12px;
  border: 1px solid var(--border-strong);
  background: #0f1117;
  padding: 16px;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.7);
}

/* Mobile Quick Bar */
.bpmn-mobile-bar {
  display: none;
  position: absolute;
  bottom: 8px;
  left: 8px;
  right: 8px;
  z-index: 15;
  gap: 6px;
  overflow-x: auto;
  background: rgba(13, 14, 20, 0.95);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 6px;
  backdrop-filter: blur(8px);
}

@media (max-width: 900px) {
  .bpmn-inspector {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    z-index: 25;
    box-shadow: -12px 0 32px rgba(0, 0, 0, 0.65);
  }
}

@media (max-width: 680px) {
  .bpmn-palette {
    display: none;
  }
  .bpmn-mobile-bar {
    display: flex;
  }
  .bpmn-hide-sm {
    display: none !important;
  }
}
`;

// ---------------------------------------------------------------------------
// Config & Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY = "bpmn_studio_dark_state_v1";

const NODE_META = {
  start: {
    label: "Inicio",
    category: "event",
    defaultText: "Inicio",
    w: 56,
    h: 56,
    color: "#22c55e",
    bg: "#071f12",
    desc: "Dispara el comienzo del proceso de negocio.",
  },
  intermediate: {
    label: "Intermedio",
    category: "event",
    defaultText: "Espera",
    w: 56,
    h: 56,
    color: "#f59e0b",
    bg: "#241904",
    desc: "Evento que ocurre durante el proceso (tiempo, mensaje o señal).",
  },
  end: {
    label: "Fin",
    category: "event",
    defaultText: "Fin",
    w: 56,
    h: 56,
    color: "#f43f5e",
    bg: "#26080f",
    desc: "Marca la finalización de una ruta o del proceso completo.",
  },
  task: {
    label: "Actividad",
    category: "task",
    defaultText: "Nueva tarea",
    w: 164,
    h: 72,
    color: "#a1a1aa",
    bg: "#14161c",
    desc: "Actividad estándar ejecutada dentro del flujo.",
  },
  userTask: {
    label: "Tarea Usuario",
    category: "task",
    defaultText: "Revisar solicitud",
    w: 164,
    h: 72,
    color: "#38bdf8",
    bg: "#091826",
    desc: "Requiere intervención humana mediante formulario o aprobación.",
  },
  serviceTask: {
    label: "Tarea Sistema",
    category: "task",
    defaultText: "Procesar API",
    w: 164,
    h: 72,
    color: "#a78bfa",
    bg: "#161029",
    desc: "Automatizada por un sistema, microservicio, ERP o webhook.",
  },
  gatewayXor: {
    label: "Compuerta XOR",
    category: "gateway",
    defaultText: "¿Aprobado?",
    w: 66,
    h: 66,
    color: "#fbbf24",
    bg: "#211906",
    desc: "Decisión exclusiva: solo una ruta de salida se activa.",
  },
  gatewayAnd: {
    label: "Compuerta AND",
    category: "gateway",
    defaultText: "Paralelo",
    w: 66,
    h: 66,
    color: "#2dd4bf",
    bg: "#081f1e",
    desc: "Divide o sincroniza caminos que ocurren al mismo tiempo.",
  },
  gatewayOr: {
    label: "Compuerta OR",
    category: "gateway",
    defaultText: "Inclusiva",
    w: 66,
    h: 66,
    color: "#f472b6",
    bg: "#240d1a",
    desc: "Permite activar una o varias rutas según condiciones.",
  },
};

const LANE_COLORS = [
  "#38bdf8",
  "#a78bfa",
  "#34d399",
  "#fbbf24",
  "#f472b6",
  "#fb923c",
];

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

const TEMPLATES = {
  compra: {
    name: "Aprobación de Compra",
    lanes: [
      { id: "lane-1", name: "Solicitante", x: 60, y: 40, w: 980, h: 170, color: "#38bdf8" },
      { id: "lane-2", name: "Jefatura", x: 60, y: 210, w: 980, h: 180, color: "#fbbf24" },
      { id: "lane-3", name: "Finanzas / ERP", x: 60, y: 390, w: 980, h: 180, color: "#a78bfa" },
    ],
    nodes: [
      { id: "n1", type: "start", label: "Solicitud creada", x: 155, y: 97, note: "El colaborador detecta una necesidad de compra." },
      { id: "n2", type: "userTask", label: "Registrar pedido", x: 270, y: 89, note: "Completa monto, centro de costo y justificación." },
      { id: "n3", type: "userTask", label: "Evaluar presupuesto", x: 270, y: 264, note: "Revisión de impacto en el presupuesto del área." },
      { id: "n4", type: "gatewayXor", label: "¿Aprobado?", x: 520, y: 267, note: "Decisión exclusiva de aprobación." },
      { id: "n5", type: "task", label: "Notificar rechazo", x: 660, y: 264, note: "Se informa el motivo al solicitante." },
      { id: "n6", type: "end", label: "Rechazado", x: 890, y: 272, note: "Cierre sin orden de compra." },
      { id: "n7", type: "serviceTask", label: "Emitir orden ERP", x: 471, y: 444, note: "Genera OC automática y reserva fondos." },
      { id: "n8", type: "intermediate", label: "Espera factura", x: 705, y: 452, note: "Aguarda recepción de comprobante electrónico." },
      { id: "n9", type: "serviceTask", label: "Programar pago", x: 805, y: 444, note: "Agenda transferencia al proveedor." },
      { id: "n10", type: "end", label: "Completado", x: 965, y: 452, note: "Proceso finalizado con trazabilidad." },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2", label: "", style: "ortho" },
      { id: "e2", source: "n2", target: "n3", label: "Enviar", style: "ortho" },
      { id: "e3", source: "n3", target: "n4", label: "", style: "ortho" },
      { id: "e4", source: "n4", target: "n5", label: "No", style: "ortho" },
      { id: "e5", source: "n5", target: "n6", label: "", style: "ortho" },
      { id: "e6", source: "n4", target: "n7", label: "Sí", style: "ortho" },
      { id: "e7", source: "n7", target: "n8", label: "", style: "ortho" },
      { id: "e8", source: "n8", target: "n9", label: "Recibida", style: "ortho" },
      { id: "e9", source: "n9", target: "n10", label: "", style: "ortho" },
    ],
  },
  soporte: {
    name: "Atención de Tickets TI",
    lanes: [
      { id: "lane-s1", name: "Mesa de Ayuda", x: 60, y: 40, w: 940, h: 180, color: "#34d399" },
      { id: "lane-s2", name: "Ingeniería N2", x: 60, y: 220, w: 940, h: 180, color: "#38bdf8" },
    ],
    nodes: [
      { id: "s1", type: "start", label: "Ticket recibido", x: 155, y: 102, note: "Ingreso por correo o portal." },
      { id: "s2", type: "userTask", label: "Clasificar prioridad", x: 265, y: 94, note: "Asigna severidad P1-P4." },
      { id: "s3", type: "gatewayXor", label: "¿Resuelve N1?", x: 500, y: 97, note: "Evalúa si requiere escalamiento." },
      { id: "s4", type: "task", label: "Aplicar solución", x: 645, y: 94, note: "Aplica guía de resolución estándar." },
      { id: "s5", type: "serviceTask", label: "Escalar y diagnosticar", x: 451, y: 274, note: "Ejecuta logs y análisis automático." },
      { id: "s6", type: "userTask", label: "Corregir incidencia", x: 660, y: 274, note: "Despliega parche en producción." },
      { id: "s7", type: "end", label: "Ticket cerrado", x: 890, y: 102, note: "Envía encuesta CSAT al usuario." },
    ],
    edges: [
      { id: "se1", source: "s1", target: "s2", label: "", style: "ortho" },
      { id: "se2", source: "s2", target: "s3", label: "", style: "ortho" },
      { id: "se3", source: "s3", target: "s4", label: "Sí", style: "ortho" },
      { id: "se4", source: "s3", target: "s5", label: "No", style: "ortho" },
      { id: "se5", source: "s5", target: "s6", label: "", style: "ortho" },
      { id: "se6", source: "s4", target: "s7", label: "", style: "ortho" },
      { id: "se7", source: "s6", target: "s7", label: "Validado", style: "ortho" },
    ],
  },
  onboarding: {
    name: "Onboarding Paralelo",
    lanes: [
      { id: "lane-o1", name: "Talento Humano", x: 60, y: 40, w: 940, h: 170, color: "#f472b6" },
      { id: "lane-o2", name: "Tecnología", x: 60, y: 210, w: 940, h: 170, color: "#a78bfa" },
    ],
    nodes: [
      { id: "o1", type: "start", label: "Contrato firmado", x: 155, y: 97, note: "Dispara actividades de ingreso." },
      { id: "o2", type: "gatewayAnd", label: "Abrir frentes", x: 295, y: 92, note: "Inicia tareas simultáneas." },
      { id: "o3", type: "userTask", label: "Inducción cultural", x: 435, y: 89, note: "Sesión de bienvenida e identidad." },
      { id: "o4", type: "serviceTask", label: "Crear cuentas SSO", x: 435, y: 259, note: "Provisiona correo, Slack y repos." },
      { id: "o5", type: "gatewayAnd", label: "Sincronizar", x: 675, y: 92, note: "Espera a que ambos frentes terminen." },
      { id: "o6", type: "end", label: "Listo para iniciar", x: 830, y: 97, note: "Colaborador operativo." },
    ],
    edges: [
      { id: "oe1", source: "o1", target: "o2", label: "", style: "ortho" },
      { id: "oe2", source: "o2", target: "o3", label: "", style: "ortho" },
      { id: "oe3", source: "o2", target: "o4", label: "", style: "ortho" },
      { id: "oe4", source: "o3", target: "o5", label: "", style: "ortho" },
      { id: "oe5", source: "o4", target: "o5", label: "", style: "ortho" },
      { id: "oe6", source: "o5", target: "o6", label: "", style: "ortho" },
    ],
  },
  vacio: {
    name: "Lienzo vacío",
    lanes: [
      { id: "lane-v1", name: "Departamento 1", x: 60, y: 60, w: 860, h: 200, color: "#38bdf8" },
      { id: "lane-v2", name: "Departamento 2", x: 60, y: 260, w: 860, h: 200, color: "#a78bfa" },
    ],
    nodes: [],
    edges: [],
  },
};

// ---------------------------------------------------------------------------
// Helpers: Geometry, Paths & BPMN XML Export
// ---------------------------------------------------------------------------

const uid = (prefix = "el") => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

const getNodeSize = (type) => {
  const m = NODE_META[type] || NODE_META.task;
  return { w: m.w, h: m.h };
};

const getNodeCenter = (node) => {
  const { w, h } = getNodeSize(node.type);
  return { x: node.x + w / 2, y: node.y + h / 2 };
};

const getAnchor = (node, side) => {
  const { w, h } = getNodeSize(node.type);
  if (side === "top") return { x: node.x + w / 2, y: node.y };
  if (side === "bottom") return { x: node.x + w / 2, y: node.y + h };
  if (side === "left") return { x: node.x, y: node.y + h / 2 };
  return { x: node.x + w, y: node.y + h / 2 };
};

function computeEdgeGeometry(src, tgt, style = "ortho") {
  const sc = getNodeCenter(src);
  const tc = getNodeCenter(tgt);
  const dx = tc.x - sc.x;
  const dy = tc.y - sc.y;

  let sSide = "right";
  let tSide = "left";

  if (Math.abs(dx) >= Math.abs(dy) * 0.85) {
    sSide = dx >= 0 ? "right" : "left";
    tSide = dx >= 0 ? "left" : "right";
  } else {
    sSide = dy >= 0 ? "bottom" : "top";
    tSide = dy >= 0 ? "top" : "bottom";
  }

  const p1 = getAnchor(src, sSide);
  const p2 = getAnchor(tgt, tSide);

  if (style === "bezier") {
    const dist = Math.max(48, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.42);
    const c1 = {
      x: p1.x + (sSide === "right" ? dist : sSide === "left" ? -dist : 0),
      y: p1.y + (sSide === "bottom" ? dist : sSide === "top" ? -dist : 0),
    };
    const c2 = {
      x: p2.x + (tSide === "right" ? dist : tSide === "left" ? -dist : 0),
      y: p2.y + (tSide === "bottom" ? dist : tSide === "top" ? -dist : 0),
    };
    const d = `M ${p1.x} ${p1.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`;
    const mid = {
      x: 0.125 * p1.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * p2.x,
      y: 0.125 * p1.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * p2.y,
    };
    return { d, mid, p1, p2 };
  }

  const horizontal = sSide === "left" || sSide === "right";
  if (horizontal) {
    const midX = (p1.x + p2.x) / 2;
    return {
      d: `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`,
      mid: { x: midX, y: (p1.y + p2.y) / 2 },
      p1,
      p2,
    };
  }
  const midY = (p1.y + p2.y) / 2;
  return {
    d: `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${p2.y}`,
    mid: { x: (p1.x + p2.x) / 2, y: midY },
    p1,
    p2,
  };
}

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function generateBpmnXml(doc) {
  const tagForType = (type) => {
    switch (type) {
      case "start":
        return "startEvent";
      case "intermediate":
        return "intermediateCatchEvent";
      case "end":
        return "endEvent";
      case "userTask":
        return "userTask";
      case "serviceTask":
        return "serviceTask";
      case "gatewayXor":
        return "exclusiveGateway";
      case "gatewayAnd":
        return "parallelGateway";
      case "gatewayOr":
        return "inclusiveGateway";
      default:
        return "task";
    }
  };

  const laneRefs = doc.lanes.map((lane) => {
    const insideNodes = doc.nodes.filter((n) => {
      const c = getNodeCenter(n);
      return c.x >= lane.x && c.x <= lane.x + lane.w && c.y >= lane.y && c.y <= lane.y + lane.h;
    });
    const refs = insideNodes
      .map((n) => `        <bpmn:flowNodeRef>${escapeXml(n.id)}</bpmn:flowNodeRef>`)
      .join("\n");
    return `      <bpmn:lane id="${escapeXml(lane.id)}" name="${escapeXml(lane.name)}">\n${refs}\n      </bpmn:lane>`;
  });

  const nodeLines = doc.nodes.map((n) => `    <bpmn:${tagForType(n.type)} id="${escapeXml(n.id)}" name="${escapeXml(n.label)}" />`);

  const edgeLines = doc.edges.map((e) => {
    const nameAttr = e.label ? ` name="${escapeXml(e.label)}"` : "";
    return `    <bpmn:sequenceFlow id="${escapeXml(e.id)}"${nameAttr} sourceRef="${escapeXml(e.source)}" targetRef="${escapeXml(e.target)}" />`;
  });

  const laneShapes = doc.lanes.map(
    (l) =>
      `      <bpmndi:BPMNShape id="${escapeXml(l.id)}_di" bpmnElement="${escapeXml(l.id)}" isHorizontal="true">\n        <dc:Bounds x="${Math.round(l.x)}" y="${Math.round(l.y)}" width="${Math.round(l.w)}" height="${Math.round(l.h)}" />\n      </bpmndi:BPMNShape>`
  );

  const nodeShapes = doc.nodes.map((n) => {
    const { w, h } = getNodeSize(n.type);
    return `      <bpmndi:BPMNShape id="${escapeXml(n.id)}_di" bpmnElement="${escapeXml(n.id)}">\n        <dc:Bounds x="${Math.round(n.x)}" y="${Math.round(n.y)}" width="${w}" height="${h}" />\n      </bpmndi:BPMNShape>`;
  });

  const edgeShapes = doc.edges.map((e) => {
    const src = doc.nodes.find((n) => n.id === e.source);
    const tgt = doc.nodes.find((n) => n.id === e.target);
    if (!src || !tgt) return "";
    const sc = getNodeCenter(src);
    const tc = getNodeCenter(tgt);
    return `      <bpmndi:BPMNEdge id="${escapeXml(e.id)}_di" bpmnElement="${escapeXml(e.id)}">\n        <di:waypoint x="${Math.round(sc.x)}" y="${Math.round(sc.y)}" />\n        <di:waypoint x="${Math.round(tc.x)}" y="${Math.round(tc.y)}" />\n      </bpmndi:BPMNEdge>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="Definitions_1"
                  targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="false">
${doc.lanes.length ? `    <bpmn:laneSet id="LaneSet_1">\n${laneRefs.join("\n")}\n    </bpmn:laneSet>` : ""}
${nodeLines.join("\n")}
${edgeLines.join("\n")}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
${laneShapes.join("\n")}
${nodeShapes.join("\n")}
${edgeShapes.filter(Boolean).join("\n")}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
}

function copyTextFallback(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    });
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
  return Promise.resolve();
}

function cloneDoc(doc) {
  return {
    lanes: doc.lanes.map((l) => ({ ...l })),
    nodes: doc.nodes.map((n) => ({ ...n })),
    edges: doc.edges.map((e) => ({ ...e })),
  };
}

function loadInitialDoc() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.lanes) && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return cloneDoc(TEMPLATES.compra);
}

// ---------------------------------------------------------------------------
// Palette Glyph
// ---------------------------------------------------------------------------

function PaletteGlyph({ type }) {
  const m = NODE_META[type];
  if (type === "start") {
    return <span className="bpmn-glyph-circle" style={{ border: `2px solid ${m.color}`, background: m.bg }} />;
  }
  if (type === "intermediate") {
    return (
      <span className="bpmn-glyph-circle" style={{ border: `2px solid ${m.color}`, background: m.bg }}>
        <span className="bpmn-glyph-inner" style={{ borderColor: m.color }} />
      </span>
    );
  }
  if (type === "end") {
    return <span className="bpmn-glyph-circle" style={{ border: `3.5px solid ${m.color}`, background: m.bg }} />;
  }
  if (type === "task") return <CheckSquare size={16} color={m.color} style={{ flexShrink: 0 }} />;
  if (type === "userTask") return <User size={16} color={m.color} style={{ flexShrink: 0 }} />;
  if (type === "serviceTask") return <Cpu size={16} color={m.color} style={{ flexShrink: 0 }} />;
  if (type.startsWith("gateway")) {
    const sym = type === "gatewayXor" ? "×" : type === "gatewayAnd" ? "+" : "○";
    return (
      <span className="bpmn-glyph-diamond" style={{ borderColor: m.color, background: m.bg, color: m.color }}>
        <span>{sym}</span>
      </span>
    );
  }
  return <Layers size={16} color="#38bdf8" />;
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function BpmnPage() {
  const [activeTab, setActiveTab] = useState("studio");
  const [doc, setDoc] = useState(loadInitialDoc);
  const [history, setHistory] = useState(() => ({ past: [], future: [] }));

  const [tool, setTool] = useState("select");
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [edgeStyle, setEdgeStyle] = useState("ortho");

  const [zoom, setZoom] = useState(0.88);
  const [pan, setPan] = useState({ x: 24, y: 18 });

  const [selection, setSelection] = useState(null);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [editing, setEditing] = useState(null);

  const [connectFrom, setConnectFrom] = useState(null);
  const [pointerWorld, setPointerWorld] = useState({ x: 0, y: 0 });

  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [showTemplates, setShowTemplates] = useState(false);
  const [modalMode, setModalMode] = useState(null);
  const [jsonInput, setJsonInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);

  const [simActive, setSimActive] = useState(false);
  const [simNodeId, setSimNodeId] = useState(null);
  const [simChoices, setSimChoices] = useState([]);
  const [simVisited, setSimVisited] = useState([]);

  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const docBeforeDragRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // ignore storage errors
    }
  }, [doc]);

  const showToast = useCallback((msg, tone = "info") => {
    setToast({ msg, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const commitDoc = useCallback((updater, pushHistory = true) => {
    setDoc((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (pushHistory) {
        setHistory((h) => ({
          past: [...h.past.slice(-39), cloneDoc(prev)],
          future: [],
        }));
      }
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (!history.past.length) return;
    const prevDoc = history.past[history.past.length - 1];
    setHistory({
      past: history.past.slice(0, -1),
      future: [cloneDoc(doc), ...history.future.slice(0, 39)],
    });
    setDoc(prevDoc);
    setSelection(null);
    showToast("Acción deshecha");
  }, [doc, history, showToast]);

  const handleRedo = useCallback(() => {
    if (!history.future.length) return;
    const nextDoc = history.future[0];
    setHistory({
      past: [...history.past.slice(-39), cloneDoc(doc)],
      future: history.future.slice(1),
    });
    setDoc(nextDoc);
    setSelection(null);
    showToast("Acción rehecha");
  }, [doc, history, showToast]);

  const clientToWorld = useCallback(
    (clientX, clientY) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  const snap = useCallback((v) => (snapToGrid ? Math.round(v / 10) * 10 : v), [snapToGrid]);

  const handleFitView = useCallback(() => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    const xs = [];
    const ys = [];
    doc.lanes.forEach((l) => {
      xs.push(l.x, l.x + l.w);
      ys.push(l.y, l.y + l.h);
    });
    doc.nodes.forEach((n) => {
      const { w, h } = getNodeSize(n.type);
      xs.push(n.x, n.x + w);
      ys.push(n.y, n.y + h);
    });
    if (!xs.length) {
      setZoom(0.95);
      setPan({ x: 30, y: 30 });
      return;
    }
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const bw = Math.max(200, maxX - minX);
    const bh = Math.max(180, maxY - minY);
    const pad = 40;
    const scale = Math.min(
      1.5,
      Math.max(0.35, Math.min((rect.width - pad * 2) / bw, (rect.height - pad * 2) / bh))
    );
    setZoom(Number(scale.toFixed(2)));
    setPan({
      x: (rect.width - bw * scale) / 2 - minX * scale,
      y: (rect.height - bh * scale) / 2 - minY * scale,
    });
  }, [doc]);

  useEffect(() => {
    const t = setTimeout(handleFitView, 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDeleteSelected = useCallback(() => {
    if (!selection) return;
    commitDoc((prev) => {
      if (selection.kind === "node") {
        return {
          ...prev,
          nodes: prev.nodes.filter((n) => n.id !== selection.id),
          edges: prev.edges.filter((e) => e.source !== selection.id && e.target !== selection.id),
        };
      }
      if (selection.kind === "edge") {
        return {
          ...prev,
          edges: prev.edges.filter((e) => e.id !== selection.id),
        };
      }
      if (selection.kind === "lane") {
        return {
          ...prev,
          lanes: prev.lanes.filter((l) => l.id !== selection.id),
        };
      }
      return prev;
    });
    setSelection(null);
    showToast("Elemento eliminado", "warn");
  }, [commitDoc, selection, showToast]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selection) {
          e.preventDefault();
          handleDeleteSelected();
        }
      }
      if (e.key === "Escape") {
        setConnectFrom(null);
        setEditing(null);
        setTool("select");
      }
      if (e.key.toLowerCase() === "v") setTool("select");
      if (e.key.toLowerCase() === "h") setTool("pan");
      if (e.key.toLowerCase() === "c") setTool("connect");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDeleteSelected, handleRedo, handleUndo, selection]);

  const addNode = useCallback(
    (type, worldPos = null) => {
      const m = NODE_META[type];
      if (!m) return;
      let pos = worldPos;
      if (!pos) {
        const rect = svgRef.current?.getBoundingClientRect();
        if (rect) {
          const center = clientToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
          pos = {
            x: snap(center.x - m.w / 2 + (Math.random() - 0.5) * 40),
            y: snap(center.y - m.h / 2 + (Math.random() - 0.5) * 40),
          };
        } else {
          pos = { x: 240, y: 140 };
        }
      }
      const newNode = {
        id: uid("n"),
        type,
        label: m.defaultText,
        x: snap(pos.x),
        y: snap(pos.y),
        note: "",
      };
      commitDoc((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
      setSelection({ kind: "node", id: newNode.id });
      setTool("select");
      showToast(`${m.label} añadido al lienzo`);
    },
    [clientToWorld, commitDoc, showToast, snap]
  );

  const addLane = useCallback(() => {
    const last = doc.lanes[doc.lanes.length - 1];
    const newLane = {
      id: uid("lane"),
      name: `Carril ${doc.lanes.length + 1}`,
      x: last ? last.x : 60,
      y: last ? last.y + last.h : 40,
      w: last ? last.w : 940,
      h: 170,
      color: LANE_COLORS[doc.lanes.length % LANE_COLORS.length],
    };
    commitDoc((prev) => ({ ...prev, lanes: [...prev.lanes, newLane] }));
    setSelection({ kind: "lane", id: newLane.id });
    showToast("Nuevo carril agregado");
  }, [commitDoc, doc.lanes, showToast]);

  const createEdge = useCallback(
    (sourceId, targetId) => {
      if (!sourceId || !targetId || sourceId === targetId) return;
      const exists = doc.edges.some((e) => e.source === sourceId && e.target === targetId);
      if (exists) {
        showToast("Esa conexión ya existe", "warn");
        return;
      }
      const srcNode = doc.nodes.find((n) => n.id === sourceId);
      const newEdge = {
        id: uid("e"),
        source: sourceId,
        target: targetId,
        label: srcNode?.type === "gatewayXor" ? "Opción" : "",
        style: edgeStyle,
      };
      commitDoc((prev) => ({ ...prev, edges: [...prev.edges, newEdge] }));
      setSelection({ kind: "edge", id: newEdge.id });
      showToast("Flujo de secuencia conectado");
    },
    [commitDoc, doc.edges, doc.nodes, edgeStyle, showToast]
  );

  const handlePaletteDragStart = (e, type) => {
    e.dataTransfer.setData("application/x-bpmn-type", type);
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleCanvasDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleCanvasDrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("application/x-bpmn-type");
    if (!type) return;
    if (type === "lane") {
      addLane();
      return;
    }
    const world = clientToWorld(e.clientX, e.clientY);
    const { w, h } = getNodeSize(type);
    addNode(type, { x: world.x - w / 2, y: world.y - h / 2 });
  };

  const handleSvgPointerDown = (e) => {
    if (e.button === 1 || tool === "pan" || e.shiftKey) {
      dragRef.current = {
        kind: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      svgRef.current?.setPointerCapture?.(e.pointerId);
      return;
    }
    if (connectFrom) {
      setConnectFrom(null);
      return;
    }
    setSelection(null);
    setShowTemplates(false);
  };

  const handleSvgPointerMove = (e) => {
    const world = clientToWorld(e.clientX, e.clientY);
    setPointerWorld(world);

    const d = dragRef.current;
    if (!d) return;

    if (d.kind === "pan") {
      setPan({
        x: d.origPanX + (e.clientX - d.startX),
        y: d.origPanY + (e.clientY - d.startY),
      });
      return;
    }

    if (d.kind === "node") {
      const nx = snap(d.origX + (world.x - d.startWorldX));
      const ny = snap(d.origY + (world.y - d.startWorldY));
      setDoc((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === d.id ? { ...n, x: nx, y: ny } : n)),
      }));
      return;
    }

    if (d.kind === "laneMove") {
      const nx = snap(d.origX + (world.x - d.startWorldX));
      const ny = snap(d.origY + (world.y - d.startWorldY));
      setDoc((prev) => ({
        ...prev,
        lanes: prev.lanes.map((l) => (l.id === d.id ? { ...l, x: nx, y: ny } : l)),
      }));
      return;
    }

    if (d.kind === "laneResize") {
      const dw = world.x - d.startWorldX;
      const dh = world.y - d.startWorldY;
      setDoc((prev) => ({
        ...prev,
        lanes: prev.lanes.map((l) => {
          if (l.id !== d.id) return l;
          return {
            ...l,
            w: d.axis === "w" || d.axis === "wh" ? Math.max(360, snap(d.origW + dw)) : l.w,
            h: d.axis === "h" || d.axis === "wh" ? Math.max(110, snap(d.origH + dh)) : l.h,
          };
        }),
      }));
    }
  };

  const handleSvgPointerUp = () => {
    const d = dragRef.current;
    if (d && (d.kind === "node" || d.kind === "laneMove" || d.kind === "laneResize")) {
      if (docBeforeDragRef.current) {
        if (JSON.stringify(docBeforeDragRef.current) !== JSON.stringify(doc)) {
          setHistory((h) => ({
            past: [...h.past.slice(-39), docBeforeDragRef.current],
            future: [],
          }));
        }
        docBeforeDragRef.current = null;
      }
    }
    dragRef.current = null;
  };

  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 40) return;
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    const nextZoom = Math.min(2.0, Math.max(0.35, Number((zoom * factor).toFixed(2))));
    const worldX = (mouseX - pan.x) / zoom;
    const worldY = (mouseY - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({
      x: mouseX - worldX * nextZoom,
      y: mouseY - worldY * nextZoom,
    });
  };

  const startNodeDrag = (e, node) => {
    e.stopPropagation();
    if (tool === "connect") {
      if (!connectFrom) {
        const c = getNodeCenter(node);
        setConnectFrom({ nodeId: node.id, x: c.x, y: c.y });
      } else if (connectFrom.nodeId !== node.id) {
        createEdge(connectFrom.nodeId, node.id);
        setConnectFrom(null);
      } else {
        setConnectFrom(null);
      }
      return;
    }
    if (connectFrom) {
      createEdge(connectFrom.nodeId, node.id);
      setConnectFrom(null);
      return;
    }
    setSelection({ kind: "node", id: node.id });
    if (tool === "pan") return;
    const world = clientToWorld(e.clientX, e.clientY);
    docBeforeDragRef.current = cloneDoc(doc);
    dragRef.current = {
      kind: "node",
      id: node.id,
      startWorldX: world.x,
      startWorldY: world.y,
      origX: node.x,
      origY: node.y,
    };
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const startConnectFromPort = (e, node) => {
    e.stopPropagation();
    const c = getNodeCenter(node);
    setConnectFrom({ nodeId: node.id, x: c.x, y: c.y });
    setSelection({ kind: "node", id: node.id });
  };

  const startLaneDrag = (e, lane) => {
    e.stopPropagation();
    setSelection({ kind: "lane", id: lane.id });
    if (tool === "pan") return;
    const world = clientToWorld(e.clientX, e.clientY);
    docBeforeDragRef.current = cloneDoc(doc);
    dragRef.current = {
      kind: "laneMove",
      id: lane.id,
      startWorldX: world.x,
      startWorldY: world.y,
      origX: lane.x,
      origY: lane.y,
    };
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const startLaneResize = (e, lane, axis) => {
    e.stopPropagation();
    setSelection({ kind: "lane", id: lane.id });
    const world = clientToWorld(e.clientX, e.clientY);
    docBeforeDragRef.current = cloneDoc(doc);
    dragRef.current = {
      kind: "laneResize",
      id: lane.id,
      axis,
      startWorldX: world.x,
      startWorldY: world.y,
      origW: lane.w,
      origH: lane.h,
    };
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const commitEdit = () => {
    if (!editing) return;
    const val = editing.value.trim();
    if (editing.kind === "node" && val) {
      commitDoc((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === editing.id ? { ...n, label: val } : n)),
      }));
    } else if (editing.kind === "lane" && val) {
      commitDoc((prev) => ({
        ...prev,
        lanes: prev.lanes.map((l) => (l.id === editing.id ? { ...l, name: val } : l)),
      }));
    } else if (editing.kind === "edge") {
      commitDoc((prev) => ({
        ...prev,
        edges: prev.edges.map((e) => (e.id === editing.id ? { ...e, label: val } : e)),
      }));
    }
    setEditing(null);
  };

  const loadTemplate = (key) => {
    const tpl = TEMPLATES[key];
    if (!tpl) return;
    commitDoc(cloneDoc(tpl));
    setSelection(null);
    setShowTemplates(false);
    stopSimulation();
    setTimeout(handleFitView, 80);
    showToast(`Plantilla cargada: ${tpl.name}`);
  };

  const stopSimulation = () => {
    setSimActive(false);
    setSimNodeId(null);
    setSimChoices([]);
    setSimVisited([]);
  };

  const startSimulation = () => {
    const startNode = doc.nodes.find((n) => n.type === "start") || doc.nodes[0];
    if (!startNode) {
      showToast("Agrega un evento de inicio primero", "warn");
      return;
    }
    setSimActive(true);
    setSimNodeId(startNode.id);
    setSimVisited([startNode.id]);
    setSimChoices(doc.edges.filter((e) => e.source === startNode.id));
    showToast("Simulación iniciada");
  };

  const advanceSimulation = (edge) => {
    const nextNode = doc.nodes.find((n) => n.id === edge.target);
    if (!nextNode) {
      stopSimulation();
      return;
    }
    setSimNodeId(nextNode.id);
    setSimVisited((v) => [...v, nextNode.id]);
    const outgoing = doc.edges.filter((e) => e.source === nextNode.id);
    setSimChoices(outgoing);
    if (!outgoing.length) showToast(`Fin de ruta: ${nextNode.label}`);
  };

  const selectedEntity = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === "node") return doc.nodes.find((n) => n.id === selection.id) || null;
    if (selection.kind === "edge") return doc.edges.find((e) => e.id === selection.id) || null;
    if (selection.kind === "lane") return doc.lanes.find((l) => l.id === selection.id) || null;
    return null;
  }, [doc, selection]);

  const xmlOutput = useMemo(() => (modalMode === "xml" ? generateBpmnXml(doc) : ""), [doc, modalMode]);

  const handleDownloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Descargado ${filename}`);
  };

  const handleCopy = (text) => {
    copyTextFallback(text).then(() => {
      setCopied(true);
      showToast("Copiado al portapapeles");
      setTimeout(() => setCopied(false), 1600);
    });
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed.lanes) || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
        showToast("JSON inválido: faltan lanes, nodes o edges", "warn");
        return;
      }
      commitDoc(parsed);
      setModalMode(null);
      setJsonInput("");
      setTimeout(handleFitView, 80);
      showToast("Diagrama importado");
    } catch {
      showToast("Error al leer el JSON", "warn");
    }
  };

  const integrationSnippet = `// 1. Instalar bpmn-js (estándar BPMN 2.0 XML)
npm install bpmn-js

// 2. O usar @xyflow/react para flujos personalizados en React
npm install @xyflow/react

// 3. Cargar el XML exportado desde este módulo en bpmn-js:
import BpmnModeler from "bpmn-js/lib/Modeler";
import "bpmn-js/dist/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-js.css";

const modeler = new BpmnModeler({ container: "#canvas" });
await modeler.importXML(bpmnXmlString);`;

  return (
    <div className="bpmn-root">
      <style>{BPMN_CSS}</style>

      {/* Header */}
      <header className="bpmn-header">
        <div className="bpmn-brand">
          <div className="bpmn-logo">🧭</div>
          <div style={{ minWidth: 0 }}>
            <div className="bpmn-crumb">
              <span>⚙️ Operaciones</span>
              <span>/</span>
              <span className="bpmn-crumb-accent">bpmn-proceso</span>
            </div>
            <h1 className="bpmn-title">BPMN 2.0 · Modelador Interactivo de Procesos</h1>
          </div>
        </div>

        <div className="bpmn-header-actions">
          <div className="bpmn-tabs">
            <button
              onClick={() => setActiveTab("studio")}
              className={`bpmn-tab ${activeTab === "studio" ? "active" : ""}`}
            >
              <Layers size={14} /> Lienzo
            </button>
            <button
              onClick={() => setActiveTab("guide")}
              className={`bpmn-tab ${activeTab === "guide" ? "active" : ""}`}
            >
              <BookOpen size={14} /> Guía &amp; Símbolos
            </button>
          </div>

          <button onClick={() => setModalMode("xml")} className="bpmn-btn bpmn-btn-sky">
            <Download size={14} />
            <span className="bpmn-hide-sm">BPMN XML</span>
          </button>
          <button
            onClick={() => {
              setJsonInput(JSON.stringify(doc, null, 2));
              setModalMode("json");
            }}
            className="bpmn-btn"
          >
            <Upload size={14} />
            <span className="bpmn-hide-sm">JSON</span>
          </button>
          <button
            onClick={() => setModalMode("code")}
            className="bpmn-btn bpmn-btn-violet"
            title="Integración con bpmn-js y @xyflow/react"
          >
            <Code2 size={14} />
            <span className="bpmn-hide-sm">bpmn-js</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      {activeTab === "studio" ? (
        <div className="bpmn-studio">
          {/* Toolbar */}
          <div className="bpmn-toolbar">
            <div className="bpmn-toolbar-group">
              <button
                onClick={() => setShowLeft((v) => !v)}
                className="bpmn-btn bpmn-btn-icon"
                title="Mostrar/ocultar paleta"
              >
                {showLeft ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
              </button>

              <div className="bpmn-sep" />

              {[
                { id: "select", icon: MousePointer2, label: "Seleccionar", title: "Seleccionar y mover (V)" },
                { id: "pan", icon: Hand, label: "Mano", title: "Mover lienzo (H)" },
                { id: "connect", icon: ArrowRight, label: "Conectar", title: "Conectar elementos (C)" },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTool(t.id);
                      setConnectFrom(null);
                    }}
                    className={`bpmn-btn ${tool === t.id ? "bpmn-btn-sky" : ""}`}
                    title={t.title}
                  >
                    <Icon size={14} />
                    <span className="bpmn-hide-sm">{t.label}</span>
                  </button>
                );
              })}

              <div className="bpmn-sep" />

              <button
                onClick={handleUndo}
                disabled={!history.past.length}
                className="bpmn-btn bpmn-btn-icon"
                title="Deshacer (Ctrl+Z)"
              >
                <Undo2 size={14} />
              </button>
              <button
                onClick={handleRedo}
                disabled={!history.future.length}
                className="bpmn-btn bpmn-btn-icon"
                title="Rehacer (Ctrl+Shift+Z)"
              >
                <Redo2 size={14} />
              </button>
              <button
                onClick={handleDeleteSelected}
                disabled={!selection}
                className="bpmn-btn bpmn-btn-icon bpmn-btn-rose"
                title="Eliminar seleccionado (Supr)"
              >
                <Trash2 size={14} />
              </button>

              <div className="bpmn-sep" />

              <button
                onClick={() => setEdgeStyle((s) => (s === "ortho" ? "bezier" : "ortho"))}
                className="bpmn-btn"
                title="Cambiar estilo de nuevas flechas"
              >
                {edgeStyle === "ortho" ? "Flecha: Ortogonal" : "Flecha: Curva"}
              </button>
              <button
                onClick={() => setSnapToGrid((s) => !s)}
                className={`bpmn-btn bpmn-btn-icon ${snapToGrid ? "bpmn-btn-emerald" : ""}`}
                title="Ajustar a cuadrícula (10px)"
              >
                <Grid3x3 size={14} />
              </button>
            </div>

            <div className="bpmn-toolbar-group">
              <div className="bpmn-dropdown-wrap">
                <button
                  onClick={() => setShowTemplates((v) => !v)}
                  className="bpmn-btn"
                >
                  <FolderOpen size={14} color="#fbbf24" />
                  <span className="bpmn-hide-sm">Plantillas</span>
                </button>
                {showTemplates && (
                  <div className="bpmn-dropdown">
                    {Object.entries(TEMPLATES).map(([key, tpl]) => (
                      <button
                        key={key}
                        onClick={() => loadTemplate(key)}
                        className="bpmn-dropdown-item"
                      >
                        <span>{tpl.name}</span>
                        <span style={{ fontSize: 10, color: "#71717a" }}>{tpl.nodes.length}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={simActive ? stopSimulation : startSimulation}
                className={`bpmn-btn ${simActive ? "bpmn-btn-amber" : "bpmn-btn-emerald"}`}
              >
                {simActive ? <Square size={12} /> : <Play size={12} />}
                <span className="bpmn-hide-sm">{simActive ? "Detener" : "Simular"}</span>
              </button>

              <div className="bpmn-sep" />

              <div className="bpmn-zoom-box">
                <button
                  onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                  title="Alejar"
                >
                  <Minus size={14} />
                </button>
                <span className="bpmn-zoom-val">{Math.round(zoom * 100)}%</span>
                <button
                  onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.1).toFixed(2))))}
                  title="Acercar"
                >
                  <Plus size={14} />
                </button>
              </div>
              <button
                onClick={handleFitView}
                className="bpmn-btn bpmn-btn-icon"
                title="Encuadrar vista"
              >
                <Maximize2 size={14} />
              </button>
              <button
                onClick={() => setShowRight((v) => !v)}
                className="bpmn-btn bpmn-btn-icon"
                title="Mostrar/ocultar inspector"
              >
                <SlidersHorizontal size={14} />
              </button>
            </div>
          </div>

          {/* 3-Column Workspace */}
          <div className="bpmn-workspace">
            {/* Left Palette */}
            {showLeft && (
              <aside className="bpmn-palette">
                <div>
                  <p className="bpmn-section-label">Eventos</p>
                  <div className="bpmn-palette-list">
                    {["start", "intermediate", "end"].map((type) => (
                      <button
                        key={type}
                        draggable
                        onDragStart={(e) => handlePaletteDragStart(e, type)}
                        onClick={() => addNode(type)}
                        className="bpmn-palette-item"
                      >
                        <PaletteGlyph type={type} />
                        <span>{NODE_META[type].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="bpmn-section-label">Tareas</p>
                  <div className="bpmn-palette-list">
                    {["task", "userTask", "serviceTask"].map((type) => (
                      <button
                        key={type}
                        draggable
                        onDragStart={(e) => handlePaletteDragStart(e, type)}
                        onClick={() => addNode(type)}
                        className="bpmn-palette-item"
                      >
                        <PaletteGlyph type={type} />
                        <span>{NODE_META[type].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="bpmn-section-label">Compuertas</p>
                  <div className="bpmn-palette-list">
                    {["gatewayXor", "gatewayAnd", "gatewayOr"].map((type) => (
                      <button
                        key={type}
                        draggable
                        onDragStart={(e) => handlePaletteDragStart(e, type)}
                        onClick={() => addNode(type)}
                        className="bpmn-palette-item"
                      >
                        <PaletteGlyph type={type} />
                        <span>{NODE_META[type].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="bpmn-section-label">Contenedores</p>
                  <button
                    draggable
                    onDragStart={(e) => handlePaletteDragStart(e, "lane")}
                    onClick={addLane}
                    className="bpmn-palette-item bpmn-palette-lane"
                  >
                    <Layers size={16} color="#38bdf8" />
                    <span>Carril (Swimlane)</span>
                  </button>
                </div>

                <div className="bpmn-hints">
                  <p><strong>Atajos rápidos</strong></p>
                  <p>• Arrastra o clic para crear</p>
                  <p>• Doble clic para editar texto</p>
                  <p>• <strong>C</strong> conectar · <strong>H</strong> mover lienzo</p>
                  <p>• <strong>Supr</strong> borrar · <strong>Ctrl+Z</strong> deshacer</p>
                </div>
              </aside>
            )}

            {/* Central Editing Canvas */}
            <main
              className="bpmn-canvas-wrap"
              onDragOver={handleCanvasDragOver}
              onDrop={handleCanvasDrop}
              style={{
                backgroundImage: "radial-gradient(rgba(255,255,255,0.11) 1px, transparent 1px)",
                backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
                backgroundPosition: `${pan.x}px ${pan.y}px`,
              }}
            >
              {connectFrom && (
                <div className="bpmn-banner">
                  <ArrowRight size={14} />
                  Haz clic en otro elemento para conectar el flujo
                  <button onClick={() => setConnectFrom(null)} style={{ color: "#bae6fd", display: "flex" }}>
                    <X size={14} />
                  </button>
                </div>
              )}

              {simActive && (
                <div className="bpmn-sim-bar">
                  <span className="bpmn-sim-dot" />
                  <span style={{ fontSize: 12, color: "#e4e4e7" }}>
                    Token en:{" "}
                    <strong style={{ color: "#6ee7b7" }}>
                      {doc.nodes.find((n) => n.id === simNodeId)?.label || "—"}
                    </strong>
                  </span>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    {simChoices.length > 0 ? (
                      simChoices.map((edge) => {
                        const tgt = doc.nodes.find((n) => n.id === edge.target);
                        return (
                          <button
                            key={edge.id}
                            onClick={() => advanceSimulation(edge)}
                            className="bpmn-btn bpmn-btn-emerald"
                          >
                            <ArrowRight size={12} />
                            {edge.label ? `${edge.label} → ` : ""}
                            {tgt?.label || "Siguiente"}
                          </button>
                        );
                      })
                    ) : (
                      <button onClick={startSimulation} className="bpmn-btn">
                        <RotateCcw size={12} /> Reiniciar
                      </button>
                    )}
                    <button onClick={stopSimulation} className="bpmn-btn">
                      Salir
                    </button>
                  </div>
                </div>
              )}

              {toast && (
                <div className={`bpmn-toast ${toast.tone === "warn" ? "warn" : ""}`}>
                  {toast.msg}
                </div>
              )}

              <svg
                ref={svgRef}
                className="bpmn-svg"
                style={{
                  cursor: tool === "pan" ? "grab" : tool === "connect" ? "crosshair" : "default",
                }}
                onPointerDown={handleSvgPointerDown}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onWheel={handleWheel}
              >
                <defs>
                  <marker id="bpmn-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
                  </marker>
                  <marker id="bpmn-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                  </marker>
                  <marker id="bpmn-arrow-sim" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
                  </marker>
                  <filter id="glow-sim" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {/* Swimlanes */}
                  {doc.lanes.map((lane) => {
                    const isSel = selection?.kind === "lane" && selection.id === lane.id;
                    return (
                      <g key={lane.id}>
                        <rect
                          x={lane.x}
                          y={lane.y}
                          width={lane.w}
                          height={lane.h}
                          rx={6}
                          fill="#0b0d12"
                          fillOpacity={0.82}
                          stroke={isSel ? lane.color : "rgba(255,255,255,0.14)"}
                          strokeWidth={isSel ? 2 : 1}
                        />
                        <rect
                          x={lane.x}
                          y={lane.y}
                          width={40}
                          height={lane.h}
                          rx={6}
                          fill={lane.color}
                          fillOpacity={0.14}
                          stroke={isSel ? lane.color : "rgba(255,255,255,0.14)"}
                          strokeWidth={1}
                          style={{ cursor: "move" }}
                          onPointerDown={(e) => startLaneDrag(e, lane)}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setEditing({ kind: "lane", id: lane.id, value: lane.name });
                          }}
                        />
                        <text
                          x={lane.x + 20}
                          y={lane.y + lane.h / 2}
                          transform={`rotate(-90, ${lane.x + 20}, ${lane.y + lane.h / 2})`}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#e4e4e7"
                          fontSize={12}
                          fontWeight={600}
                          letterSpacing={0.5}
                          style={{ pointerEvents: "none" }}
                        >
                          {lane.name}
                        </text>
                        <rect
                          x={lane.x + 48}
                          y={lane.y + lane.h - 6}
                          width={lane.w - 64}
                          height={10}
                          fill="transparent"
                          style={{ cursor: "ns-resize" }}
                          onPointerDown={(e) => startLaneResize(e, lane, "h")}
                        />
                        <rect
                          x={lane.x + lane.w - 6}
                          y={lane.y + 10}
                          width={10}
                          height={lane.h - 24}
                          fill="transparent"
                          style={{ cursor: "ew-resize" }}
                          onPointerDown={(e) => startLaneResize(e, lane, "w")}
                        />
                        <g style={{ cursor: "nwse-resize" }} onPointerDown={(e) => startLaneResize(e, lane, "wh")}>
                          <rect x={lane.x + lane.w - 16} y={lane.y + lane.h - 16} width={16} height={16} fill="transparent" />
                          <path
                            d={`M ${lane.x + lane.w - 11} ${lane.y + lane.h - 4} L ${lane.x + lane.w - 4} ${lane.y + lane.h - 11} M ${lane.x + lane.w - 7} ${lane.y + lane.h - 4} L ${lane.x + lane.w - 4} ${lane.y + lane.h - 7}`}
                            stroke={isSel ? lane.color : "rgba(255,255,255,0.3)"}
                            strokeWidth={1.5}
                            strokeLinecap="round"
                          />
                        </g>
                      </g>
                    );
                  })}

                  {/* Sequence Flows */}
                  {doc.edges.map((edge) => {
                    const src = doc.nodes.find((n) => n.id === edge.source);
                    const tgt = doc.nodes.find((n) => n.id === edge.target);
                    if (!src || !tgt) return null;
                    const { d, mid } = computeEdgeGeometry(src, tgt, edge.style || "ortho");
                    const isSel = selection?.kind === "edge" && selection.id === edge.id;
                    const isSimEdge = simActive && simVisited.includes(edge.source) && simVisited.includes(edge.target);
                    const strokeColor = isSimEdge ? "#34d399" : isSel ? "#38bdf8" : "#64748b";
                    const marker = isSimEdge
                      ? "url(#bpmn-arrow-sim)"
                      : isSel
                      ? "url(#bpmn-arrow-active)"
                      : "url(#bpmn-arrow)";

                    return (
                      <g
                        key={edge.id}
                        style={{ cursor: "pointer" }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelection({ kind: "edge", id: edge.id });
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditing({ kind: "edge", id: edge.id, value: edge.label || "" });
                        }}
                      >
                        <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                        <path
                          d={d}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={isSel || isSimEdge ? 2.6 : 1.9}
                          markerEnd={marker}
                          strokeLinejoin="round"
                        />
                        {edge.label && (
                          <g>
                            <rect
                              x={mid.x - Math.max(22, edge.label.length * 4.2 + 10)}
                              y={mid.y - 11}
                              width={Math.max(44, edge.label.length * 8.4 + 20)}
                              height={22}
                              rx={6}
                              fill="#0a0c12"
                              stroke={isSel ? "#38bdf8" : "rgba(255,255,255,0.2)"}
                              strokeWidth={1}
                            />
                            <text
                              x={mid.x}
                              y={mid.y + 0.5}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#e4e4e7"
                              fontSize={11}
                              fontWeight={500}
                            >
                              {edge.label}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {connectFrom && (
                    <line
                      x1={connectFrom.x}
                      y1={connectFrom.y}
                      x2={pointerWorld.x}
                      y2={pointerWorld.y}
                      stroke="#38bdf8"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      markerEnd="url(#bpmn-arrow-active)"
                      style={{ pointerEvents: "none" }}
                    />
                  )}

                  {/* Nodes */}
                  {doc.nodes.map((node) => {
                    const meta = NODE_META[node.type] || NODE_META.task;
                    const { w, h } = getNodeSize(node.type);
                    const isSel = selection?.kind === "node" && selection.id === node.id;
                    const isHover = hoveredNodeId === node.id;
                    const isSimCurrent = simActive && simNodeId === node.id;
                    const cx = node.x + w / 2;
                    const cy = node.y + h / 2;
                    const showPorts = isSel || isHover || tool === "connect";

                    return (
                      <g
                        key={node.id}
                        style={{ cursor: "move" }}
                        onPointerDown={(e) => startNodeDrag(e, node)}
                        onPointerEnter={() => setHoveredNodeId(node.id)}
                        onPointerLeave={() => setHoveredNodeId(null)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditing({ kind: "node", id: node.id, value: node.label });
                        }}
                        filter={isSimCurrent ? "url(#glow-sim)" : undefined}
                      >
                        {isSel && (
                          <rect
                            x={node.x - 6}
                            y={node.y - 6}
                            width={w + 12}
                            height={h + 12}
                            rx={meta.category === "event" ? 40 : 12}
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth={1.4}
                            strokeDasharray="4 3"
                          />
                        )}

                        {meta.category === "event" && (
                          <g>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={w / 2}
                              fill={meta.bg}
                              stroke={isSimCurrent ? "#34d399" : meta.color}
                              strokeWidth={node.type === "end" ? 4.5 : 2.5}
                            />
                            {node.type === "intermediate" && (
                              <>
                                <circle cx={cx} cy={cy} r={w / 2 - 5.5} fill="none" stroke={meta.color} strokeWidth={1.6} />
                                <Clock x={cx - 8} y={cy - 8} width={16} height={16} color={meta.color} />
                              </>
                            )}
                            <text x={cx} y={node.y + h + 16} textAnchor="middle" fill="#e4e4e7" fontSize={11.5} fontWeight={500}>
                              {node.label}
                            </text>
                          </g>
                        )}

                        {meta.category === "task" && (
                          <g>
                            <rect
                              x={node.x}
                              y={node.y}
                              width={w}
                              height={h}
                              rx={10}
                              fill={meta.bg}
                              stroke={isSimCurrent ? "#34d399" : isSel ? "#38bdf8" : meta.color}
                              strokeWidth={isSimCurrent ? 2.5 : 1.7}
                            />
                            {node.type === "userTask" && <User x={node.x + 10} y={node.y + 9} width={14} height={14} color={meta.color} />}
                            {node.type === "serviceTask" && <Cpu x={node.x + 10} y={node.y + 9} width={14} height={14} color={meta.color} />}
                            {node.type === "task" && <CheckSquare x={node.x + 10} y={node.y + 9} width={14} height={14} color={meta.color} />}
                            <text x={cx} y={cy + 6} textAnchor="middle" fill="#f4f4f5" fontSize={12.5} fontWeight={500}>
                              {node.label.length > 22 ? `${node.label.slice(0, 21)}…` : node.label}
                            </text>
                            <text x={node.x + 28} y={node.y + 20} fill={meta.color} fontSize={9.5} fontWeight={600} letterSpacing={0.3}>
                              {meta.label.toUpperCase()}
                            </text>
                          </g>
                        )}

                        {meta.category === "gateway" && (
                          <g>
                            <polygon
                              points={`${cx},${node.y} ${node.x + w},${cy} ${cx},${node.y + h} ${node.x},${cy}`}
                              fill={meta.bg}
                              stroke={isSimCurrent ? "#34d399" : meta.color}
                              strokeWidth={2.2}
                              strokeLinejoin="round"
                            />
                            {node.type === "gatewayXor" && (
                              <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fill={meta.color} fontSize={26} fontWeight={700}>
                                ×
                              </text>
                            )}
                            {node.type === "gatewayAnd" && (
                              <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fill={meta.color} fontSize={26} fontWeight={700}>
                                +
                              </text>
                            )}
                            {node.type === "gatewayOr" && (
                              <circle cx={cx} cy={cy} r={11} fill="none" stroke={meta.color} strokeWidth={3} />
                            )}
                            <text x={cx} y={node.y + h + 16} textAnchor="middle" fill="#e4e4e7" fontSize={11.5} fontWeight={500}>
                              {node.label}
                            </text>
                          </g>
                        )}

                        {showPorts &&
                          ["right", "bottom", "left", "top"].map((side) => {
                            const pt = getAnchor(node, side);
                            return (
                              <circle
                                key={side}
                                cx={pt.x}
                                cy={pt.y}
                                r={5.5}
                                fill="#0ea5e9"
                                stroke="#050507"
                                strokeWidth={1.8}
                                style={{ cursor: "crosshair" }}
                                onPointerDown={(e) => startConnectFromPort(e, node)}
                              />
                            );
                          })}
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* Inline Label Editor */}
              {editing && (
                <div className="bpmn-inline-editor">
                  <div className="bpmn-inline-card">
                    <p style={{ margin: "0 0 8px 0", fontSize: 12, fontWeight: 600, color: "#e4e4e7" }}>
                      Editar etiqueta ({editing.kind === "lane" ? "Carril" : editing.kind === "edge" ? "Flujo" : "Elemento"})
                    </p>
                    <input
                      autoFocus
                      className="bpmn-input"
                      value={editing.value}
                      onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitEdit();
                        if (e.key === "Escape") setEditing(null);
                      }}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
                      <button onClick={() => setEditing(null)} className="bpmn-btn">
                        Cancelar
                      </button>
                      <button onClick={commitEdit} className="bpmn-btn bpmn-btn-primary">
                        Guardar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Mobile Quick-Add */}
              <div className="bpmn-mobile-bar">
                {["start", "userTask", "serviceTask", "gatewayXor", "intermediate", "end"].map((type) => (
                  <button
                    key={type}
                    onClick={() => addNode(type)}
                    className="bpmn-btn"
                    style={{ flexShrink: 0, fontSize: 11, padding: "6px 8px" }}
                  >
                    <PaletteGlyph type={type} />
                    {NODE_META[type].label.split(" ")[0]}
                  </button>
                ))}
                <button
                  onClick={addLane}
                  className="bpmn-btn bpmn-btn-sky"
                  style={{ flexShrink: 0, fontSize: 11, padding: "6px 8px" }}
                >
                  <Layers size={13} /> Carril
                </button>
              </div>
            </main>

            {/* Right Inspector */}
            {showRight && (
              <aside className="bpmn-inspector">
                <div className="bpmn-inspector-head">
                  <span className="bpmn-section-label" style={{ margin: 0 }}>Propiedades</span>
                  {selectedEntity && (
                    <span className="bpmn-badge">
                      {selection.kind === "node" ? "Nodo" : selection.kind === "lane" ? "Carril" : "Flujo"}
                    </span>
                  )}
                </div>

                {!selectedEntity ? (
                  <div className="bpmn-summary-card">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#f4f4f5", fontWeight: 600 }}>
                      <Info size={15} color="#38bdf8" /> Resumen del modelo
                    </div>
                    <div className="bpmn-summary-grid">
                      <div className="bpmn-stat">
                        <div className="bpmn-stat-num">{doc.lanes.length}</div>
                        <div className="bpmn-stat-lbl">Carriles</div>
                      </div>
                      <div className="bpmn-stat">
                        <div className="bpmn-stat-num">{doc.nodes.length}</div>
                        <div className="bpmn-stat-lbl">Nodos</div>
                      </div>
                      <div className="bpmn-stat">
                        <div className="bpmn-stat-num">{doc.edges.length}</div>
                        <div className="bpmn-stat-lbl">Flujos</div>
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: 11, color: "#71717a", lineHeight: 1.5 }}>
                      Selecciona cualquier evento, tarea, compuerta, flecha o carril en el lienzo para editar sus propiedades.
                    </p>
                  </div>
                ) : selection.kind === "node" ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div className="bpmn-field">
                      <label>Etiqueta</label>
                      <input
                        className="bpmn-input"
                        value={selectedEntity.label}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            nodes: prev.nodes.map((n) => (n.id === selectedEntity.id ? { ...n, label: v } : n)),
                          }));
                        }}
                      />
                    </div>
                    <div className="bpmn-field">
                      <label>Tipo BPMN</label>
                      <select
                        className="bpmn-select"
                        value={selectedEntity.type}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          commitDoc((prev) => ({
                            ...prev,
                            nodes: prev.nodes.map((n) => (n.id === selectedEntity.id ? { ...n, type: nextType } : n)),
                          }));
                        }}
                      >
                        {Object.entries(NODE_META).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="bpmn-field">
                      <label>Notas / Regla</label>
                      <textarea
                        rows={3}
                        className="bpmn-textarea"
                        value={selectedEntity.note || ""}
                        placeholder="Describe criterios, SLA o responsable..."
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            nodes: prev.nodes.map((n) => (n.id === selectedEntity.id ? { ...n, note: v } : n)),
                          }));
                        }}
                      />
                    </div>
                    <button
                      onClick={() => {
                        const c = getNodeCenter(selectedEntity);
                        setConnectFrom({ nodeId: selectedEntity.id, x: c.x, y: c.y });
                        setTool("connect");
                      }}
                      className="bpmn-btn bpmn-btn-sky"
                      style={{ width: "100%", padding: "8px 10px" }}
                    >
                      <ArrowRight size={14} /> Conectar desde aquí
                    </button>
                    <button
                      onClick={handleDeleteSelected}
                      className="bpmn-btn bpmn-btn-rose"
                      style={{ width: "100%", padding: "8px 10px" }}
                    >
                      <Trash2 size={14} /> Eliminar elemento
                    </button>
                  </div>
                ) : selection.kind === "edge" ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div className="bpmn-field">
                      <label>Etiqueta de condición</label>
                      <input
                        className="bpmn-input"
                        value={selectedEntity.label || ""}
                        placeholder="Ej: Sí, No, Aprobado"
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            edges: prev.edges.map((ed) => (ed.id === selectedEntity.id ? { ...ed, label: v } : ed)),
                          }));
                        }}
                      />
                    </div>
                    <div className="bpmn-field">
                      <label>Trazado</label>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                        {[
                          { id: "ortho", label: "Ortogonal" },
                          { id: "bezier", label: "Curva" },
                        ].map((s) => (
                          <button
                            key={s.id}
                            onClick={() =>
                              commitDoc((prev) => ({
                                ...prev,
                                edges: prev.edges.map((ed) => (ed.id === selectedEntity.id ? { ...ed, style: s.id } : ed)),
                              }))
                            }
                            className={`bpmn-btn ${(selectedEntity.style || "ortho") === s.id ? "bpmn-btn-sky" : ""}`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={handleDeleteSelected}
                      className="bpmn-btn bpmn-btn-rose"
                      style={{ width: "100%", padding: "8px 10px" }}
                    >
                      <Trash2 size={14} /> Eliminar flujo
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div className="bpmn-field">
                      <label>Nombre del carril</label>
                      <input
                        className="bpmn-input"
                        value={selectedEntity.name}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            lanes: prev.lanes.map((l) => (l.id === selectedEntity.id ? { ...l, name: v } : l)),
                          }));
                        }}
                      />
                    </div>
                    <div className="bpmn-field">
                      <label>Alto ({Math.round(selectedEntity.h)}px)</label>
                      <input
                        type="range"
                        min={110}
                        max={420}
                        step={10}
                        value={selectedEntity.h}
                        onChange={(e) => {
                          const h = Number(e.target.value);
                          setDoc((prev) => ({
                            ...prev,
                            lanes: prev.lanes.map((l) => (l.id === selectedEntity.id ? { ...l, h } : l)),
                          }));
                        }}
                        style={{ width: "100%", accentColor: "#38bdf8" }}
                      />
                    </div>
                    <div className="bpmn-field">
                      <label>Color identificador</label>
                      <div className="bpmn-swatches">
                        {LANE_COLORS.map((c) => (
                          <button
                            key={c}
                            onClick={() =>
                              commitDoc((prev) => ({
                                ...prev,
                                lanes: prev.lanes.map((l) => (l.id === selectedEntity.id ? { ...l, color: c } : l)),
                              }))
                            }
                            className={`bpmn-swatch ${selectedEntity.color === c ? "active" : ""}`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={handleDeleteSelected}
                      className="bpmn-btn bpmn-btn-rose"
                      style={{ width: "100%", padding: "8px 10px" }}
                    >
                      <Trash2 size={14} /> Eliminar carril
                    </button>
                  </div>
                )}

                <div className="bpmn-inspector-footer">
                  <div className="bpmn-footer-row">
                    <span>Historial</span>
                    <span style={{ fontFamily: "monospace", color: "#d4d4d8" }}>
                      {history.past.length} atrás · {history.future.length} adelante
                    </span>
                  </div>
                  <div className="bpmn-footer-row">
                    <span>Guardado</span>
                    <span style={{ color: "#34d399" }}>Local automático</span>
                  </div>
                </div>
              </aside>
            )}
          </div>
        </div>
      ) : (
        /* Guide Tab */
        <div className="bpmn-guide">
          <section className="bpmn-guide-hero">
            <span className="bpmn-guide-pill">
              <Sparkles size={13} /> Estándar BPMN 2.0
            </span>
            <h2>Notación visual para modelar procesos claros</h2>
            <p>
              BPMN (Business Process Model and Notation) unifica el lenguaje entre negocio, operaciones y tecnología. Usa carriles para asignar responsables, eventos para marcar estados, tareas para ejecutar trabajo y compuertas para controlar decisiones.
            </p>
          </section>

          <section className="bpmn-guide-grid">
            {Object.entries(NODE_META).map(([key, m]) => (
              <div key={key} className="bpmn-guide-card">
                <div className="bpmn-guide-card-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <PaletteGlyph type={key} />
                    <h3>{m.label}</h3>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      padding: "2px 8px",
                      borderRadius: 999,
                      color: m.color,
                      border: `1px solid ${m.color}44`,
                      background: `${m.color}14`,
                    }}
                  >
                    {m.category === "event" ? "Evento" : m.category === "task" ? "Tarea" : "Compuerta"}
                  </span>
                </div>
                <p>{m.desc}</p>
              </div>
            ))}
          </section>

          <section className="bpmn-guide-hero">
            <h3 style={{ margin: 0, fontSize: 16, color: "#fff" }}>
              Integración con bpmn-js o @xyflow/react
            </h3>
            <p style={{ fontSize: 12.5 }}>
              Este componente no depende de Tailwind ni de librerías externas. Cuando quieras conectar el motor XML oficial de{" "}
              <code style={{ color: "#7dd3fc" }}>bpmn-js</code> o flujos personalizados con{" "}
              <code style={{ color: "#c4b5fd" }}>@xyflow/react</code>, exporta el archivo{" "}
              <code style={{ color: "#6ee7b7" }}>.bpmn</code> desde el botón superior e impórtalo directamente:
            </p>
            <pre className="bpmn-pre">
              <code>{integrationSnippet}</code>
            </pre>
          </section>
        </div>
      )}

      {/* Modals */}
      {modalMode && (
        <div className="bpmn-modal-backdrop">
          <div className="bpmn-modal">
            <div className="bpmn-modal-head">
              <h3>
                {modalMode === "xml"
                  ? "Exportar estándar BPMN 2.0 XML"
                  : modalMode === "json"
                  ? "Importar / Exportar JSON"
                  : "Integración con bpmn-js / @xyflow/react"}
              </h3>
              <button onClick={() => setModalMode(null)} style={{ color: "#a1a1aa", padding: 4 }}>
                <X size={16} />
              </button>
            </div>

            <div className="bpmn-modal-body">
              {modalMode === "xml" && (
                <>
                  <p style={{ margin: 0, fontSize: 12, color: "#a1a1aa" }}>
                    XML compatible con <code style={{ color: "#7dd3fc" }}>bpmn-js</code>, Camunda Modeler y herramientas BPMN 2.0 estándar.
                  </p>
                  <pre className="bpmn-pre">{xmlOutput}</pre>
                </>
              )}
              {modalMode === "json" && (
                <>
                  <p style={{ margin: 0, fontSize: 12, color: "#a1a1aa" }}>
                    Copia este JSON para respaldar tu diagrama o pega uno válido para cargarlo en el lienzo.
                  </p>
                  <textarea
                    rows={12}
                    className="bpmn-textarea"
                    style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 11.5 }}
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                  />
                </>
              )}
              {modalMode === "code" && (
                <>
                  <p style={{ margin: 0, fontSize: 12, color: "#a1a1aa" }}>
                    Usa este patrón dentro de tu proyecto React para enlazar el XML generado con{" "}
                    <code style={{ color: "#7dd3fc" }}>bpmn-js</code> o <code style={{ color: "#c4b5fd" }}>@xyflow/react</code>.
                  </p>
                  <pre className="bpmn-pre">{integrationSnippet}</pre>
                </>
              )}
            </div>

            <div className="bpmn-modal-foot">
              {modalMode === "xml" && (
                <>
                  <button onClick={() => handleCopy(xmlOutput)} className="bpmn-btn">
                    {copied ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                    Copiar XML
                  </button>
                  <button
                    onClick={() => handleDownloadFile(xmlOutput, "proceso-bpmn.bpmn", "application/xml")}
                    className="bpmn-btn bpmn-btn-primary"
                  >
                    <Download size={14} /> Descargar .bpmn
                  </button>
                </>
              )}
              {modalMode === "json" && (
                <>
                  <button onClick={() => handleCopy(jsonInput)} className="bpmn-btn">
                    {copied ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                    Copiar
                  </button>
                  <button onClick={handleImportJson} className="bpmn-btn bpmn-btn-emerald">
                    Cargar en lienzo
                  </button>
                </>
              )}
              {modalMode === "code" && (
                <button onClick={() => handleCopy(integrationSnippet)} className="bpmn-btn bpmn-btn-violet">
                  {copied ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                  Copiar código
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}