import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, StepForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayForEachPage.css";
import "./ArrayMapPage.css";

/* ══════════════════════════════════════════════
   Reutilizables
   ══════════════════════════════════════════════ */
function CodeBlock({ code, language = "javascript" }) {
  return (
    <div className="code-block">
      <div className="code-block-header"><span>{language}</span></div>
      <Highlight theme={themes.nightOwl} code={code.trim()} language={language}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre className={className} style={{ ...style, background: "transparent", margin: 0, padding: "16px 18px", overflowX: "auto" }}>
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })}>
                {line.map((token, key) => <span key={key} {...getTokenProps({ token })} />)}
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </div>
  );
}

function Section({ emoji, title, children }) {
  return (
    <section className="push-section">
      <h2 className="push-section-title">
        <span className="push-section-emoji">{emoji}</span>{title}
      </h2>
      <div className="push-section-body">{children}</div>
    </section>
  );
}

const fmt = (v) => (v === undefined ? "undefined" : typeof v === "string" ? `"${v}"` : String(v));
const fmtArr = (list) => `[${list.map(fmt).join(", ")}]`;
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function MapFlowNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && (
        <motion.div className="vflow-pulse" animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }} />
      )}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function MapConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer", "--c": data.color, width: 190 }}>
      {["t", "b", "l", "r"].map((id) => {
        const pos = { t: Position.Top, b: Position.Bottom, l: Position.Left, r: Position.Right }[id];
        return (
          <Fragment key={id}>
            <Handle type="target" position={pos} id={id} style={{ opacity: 0 }} />
            <Handle type="source" position={pos} id={id} style={{ opacity: 0 }} />
          </Fragment>
        );
      })}
      <div className="concept-emoji">{data.emoji}</div>
      <div className="concept-title">{data.title}</div>
      <div className="concept-desc">{data.desc}</div>
      {data.isSelected && <div className="px-selected-badge">👆 seleccionado</div>}
    </div>
  );
}

const nodeTypes = { mapFlow: MapFlowNode, mapConcept: MapConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const MP_PRESETS = {
  double: {
    label: "Duplicar [2, 5, 8, 10] → (n) => n * 2",
    transformLabel: "n * 2",
    cells: [
      { v: 2, isHole: false },
      { v: 5, isHole: false },
      { v: 8, isHole: false },
      { v: 10, isHole: false },
    ],
    fn: (v) => v * 2,
  },
  labels: {
    label: 'Etiquetar ["JS", "React", "TS"] → (t, i) => `${i + 1}. ${t}`',
    transformLabel: "`${i + 1}. ${t}`",
    cells: [
      { v: "JS", isHole: false },
      { v: "React", isHole: false },
      { v: "TS", isHole: false },
    ],
    fn: (v, i) => `${i + 1}. ${v}`,
  },
  sparse: {
    label: "Disperso [3, <hueco>, 7] → (n) => n + 10",
    transformLabel: "n + 10",
    cells: [
      { v: 3, isHole: false },
      { v: undefined, isHole: true },
      { v: 7, isHole: false },
    ],
    fn: (v) => v + 10,
  },
};

function computeMapState(preset, stepIndex) {
  const { cells, fn } = preset;
  const clamped = Math.max(0, Math.min(stepIndex, cells.length));
  const outSlots = [];
  let mappedCount = 0;
  const logs = [];

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (i < clamped) {
      if (c.isHole) {
        outSlots.push({ v: undefined, isHole: true, ready: true });
        logs.push(`[idx=${i}] <hueco> → se preserva hueco vacío en el nuevo arreglo`);
      } else {
        const res = fn(c.v, i);
        mappedCount += 1;
        outSlots.push({ v: res, isHole: false, ready: true });
        logs.push(`[idx=${i}] ${fmt(c.v)} → ${fmt(res)}`);
      }
    } else {
      outSlots.push({ v: null, isHole: c.isHole, ready: false });
    }
  }

  return {
    clamped,
    outSlots,
    mappedCount,
    logs: logs.length > 0 ? logs.slice(-4) : ["Listo para proyectar desde índice 0."],
    isDone: clamped >= cells.length,
  };
}

function MapSimulator() {
  const [presetKey, setPresetKey] = useState("double");
  const [stepCount, setStepCount] = useState(1); // arranque inmediato en 1er elemento
  const [autoPlay, setAutoPlay] = useState(false);

  const preset = MP_PRESETS[presetKey];
  const state = computeMapState(preset, stepCount);

  useEffect(() => {
    if (!autoPlay) return;
    if (stepCount >= preset.cells.length) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => setStepCount((s) => s + 1), 750);
    return () => clearTimeout(t);
  }, [autoPlay, stepCount, preset.cells.length]);

  const selectPreset = (key) => {
    setAutoPlay(false);
    setPresetKey(key);
    setStepCount(1);
  };

  const stepNext = () => {
    setAutoPlay(false);
    setStepCount((s) => (s < preset.cells.length ? s + 1 : 0));
  };

  const reset = () => {
    setAutoPlay(false);
    setStepCount(0);
  };

  const readyValues = state.outSlots.filter((s) => s.ready).map((s) => (s.isHole ? undefined : s.v));

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {Object.entries(MP_PRESETS).map(([key, p]) => (
            <button
              key={key}
              className={`fe-pill-btn ${presetKey === key ? "active" : ""}`}
              onClick={() => selectPreset(key)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original (no muta) · callback: <code>(element, index, array) =&gt; {preset.transformLabel}</code>
          </div>
          <div className="sim-array mp-array">
            {preset.cells.map((cell, idx) => {
              const isCurrent = state.clamped > 0 && idx === state.clamped - 1;
              return (
                <div
                  key={idx}
                  className={`sim-cell ${cell.isHole ? "mp-hole" : ""} ${isCurrent ? "mp-current" : ""}`}
                >
                  {isCurrent && (
                    <span className={`fe-step-badge ${cell.isHole ? "hole" : ""}`}>
                      {cell.isHole ? "hueco" : `idx=${idx}`}
                    </span>
                  )}
                  <span className="sim-cell-index">{idx}</span>
                  <span className="sim-cell-value">{cell.isHole ? "∅" : fmt(cell.v)}</span>
                </div>
              );
            })}
          </div>

          <div className="mp-output-box">
            <div className="mp-output-title">
              Nuevo arreglo devuelto por map() (longitud {preset.cells.length}):
            </div>
            <div className="sim-array mp-array" style={{ minHeight: 82, paddingTop: 6 }}>
              {state.outSlots.map((slot, idx) => (
                <div
                  key={idx}
                  className={`sim-cell ${slot.ready ? (slot.isHole ? "mp-hole" : "mp-mapped") : ""}`}
                >
                  <span className="sim-cell-index">{idx}</span>
                  <span className="sim-cell-value">
                    {!slot.ready ? "·" : slot.isHole ? "<empty>" : fmt(slot.v)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="fe-args-line">
            <strong>Traza de transformación:</strong>
            <div style={{ marginTop: 4 }}>
              {state.logs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>

        <div className={`pop-return ${state.isDone ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor de retorno de map()</div>
          <div className="pop-return-value">
            {state.isDone ? fmtArr(readyValues) : `${fmtArr(readyValues)} (parcial)`}
          </div>
          <div className="pop-return-type">
            Siempre devuelve un <strong>nuevo Array</strong> de la misma longitud que el arreglo original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={stepNext}>
            <StepForward size={14} /> Siguiente elemento
          </button>
          <button className="sim-btn-ghost" onClick={() => setAutoPlay((a) => !a)}>
            <Play size={14} /> {autoPlay ? "Pausar" : "Auto-mapear"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">elementos proyectados</span>
          <motion.span key={state.mappedCount} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {state.mappedCount}
          </motion.span>
          <span className="state-desc">Resultados insertados en el nuevo arreglo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud nuevo array</span>
          <span className="state-value">{preset.cells.length}</span>
          <span className="state-desc">Coincide con <code>arr.length</code> del arreglo original.</span>
        </div>
        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value">Intacto</span>
          <span className="state-desc"><code>map()</code> no muta el arreglo de entrada.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${autoPlay ? "mp-running" : state.isDone ? "mp-done" : "mp-idle"}`}>
            {autoPlay ? "🟢 MAPEANDO" : state.isDone ? "🔵 NUEVO ARRAY LISTO" : "⚪ EN CURSO"}
          </span>
          <span className="state-desc">Procesados {state.clamped} de {preset.cells.length} slots.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · crear arreglo destino", line: "const len = arr.length;\nconst result = new Array(len); // misma longitud inicial" },
  { tag: "paso 2 · invocar callback por índice", line: "for (let k = 0; k < len; k++) {\n  if (!(k in arr)) continue; // conserva huecos vacíos\n  result[k] = callbackFn.call(thisArg, arr[k], k, arr);\n}" },
  { tag: "paso 3 · almacenar cada retorno", line: "// Cada valor retornado por callbackFn se guarda en result[k]" },
  { tag: "paso 4 · retornar nuevo arreglo", line: "return result; // devuelve el nuevo Array sin mutar arr" },
];

function MapExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["m1", "m2", "m3", "m4"];
  const lastStep = path.length - 1;

  const reset = () => { setStep(-1); setRunning(false); };
  const run = () => { setStep(0); setRunning(true); };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) { setRunning(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1100);
    return () => clearTimeout(t);
  }, [step, running, lastStep]);

  const stateOf = (id) => {
    const idx = path.indexOf(id);
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "m1", type: "mapFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · RESERVAR ARREGLO", title: "Crear result de longitud len", desc: "No muta el arreglo origen", color: "#4ade80", state: stateOf("m1") },
    },
    {
      id: "m2", type: "mapFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · TRANSFORMAR ELEMENTO", title: "callbackFn(el, idx, arr)", desc: "Omite huecos dispersos", color: "#4a9eff", state: stateOf("m2") },
    },
    {
      id: "m3", type: "mapFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · GUARDAR PROYECCIÓN", title: "result[idx] = retorno", desc: "Mantiene el mismo índice", color: "#fbbf24", state: stateOf("m3") },
    },
    {
      id: "m4", type: "mapFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO FINAL", title: "return result", desc: "Nuevo Array proyectado", color: "#a78bfa", state: stateOf("m4") },
    },
  ];

  const edges = [
    ["m1", "m2", "k = 0..len-1"],
    ["m2", "m3", "retorna valor"],
    ["m3", "m4", "fin del recorrido"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#60a5fa" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar secuencia"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="interactive-grid">
        <div className="diagram-wrap interactive-diagram">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            onInit={refit}
            colorMode="dark"
            nodesDraggable={false}
            nodesConnectable={false}
            zoomOnScroll={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="exec-code-panel">
          <div className="exec-code-header">🖥️ Pseudocódigo interno de map()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se construye el nuevo arreglo."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · map() retorna un nuevo Array sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE NO MUTACIÓN + NUEVO ARREGLO
   ══════════════════════════════════════════════ */
function MapMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = [10, 20, 30];
  const mapped = [110, 120, 130];
  const done = phase === "done";

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1000));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Proyectando…" : "Ejecutar map((x) => x + 100)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ORIGINAL INTACTO</span>
            <span className="mut-side-title">arreglo de entrada</span>
          </div>
          <div className="mut-array-row">
            {original.map((v, i) => (
              <div key={i} className="mut-cell mut-cell-frozen">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">map()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ NUEVO ARRAY" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado devuelto</span>
          </div>
          <div className="mut-array-row">
            {(done ? mapped : original).map((v, i) => (
              <div key={i} className={`mut-cell ${done ? "mut-cell-added" : "mut-cell-frozen"}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar map((x) => x + 100) para ver que se crea un nuevo arreglo y el original no cambia."}
        {phase === "running" && "⚙️ Generando valores proyectados…"}
        {phase === "done" && "✅ El arreglo original sigue siendo [10, 20, 30] y map() devolvió el nuevo arreglo [110, 120, 130]."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const orig = [1, 2, 3];\nconst res = orig.map((n) => n * 2);\nconsole.log(res, orig);",
    question: "¿Qué imprimen `res` y `orig` al ejecutar `map()`?",
    hint: "map() devuelve un nuevo arreglo transformado y no muta el arreglo original.",
    options: [
      { text: "[2, 4, 6] y [1, 2, 3]", correct: true, feedback: "✅ res es [2, 4, 6] y orig permanece intacto como [1, 2, 3]." },
      { text: "[2, 4, 6] y [2, 4, 6]", correct: false, feedback: "❌ map() no muta el arreglo original." },
      { text: "undefined y [1, 2, 3]", correct: false, feedback: "❌ A diferencia de forEach(), map() sí devuelve un nuevo arreglo." },
      { text: "[1, 2, 3] y [2, 4, 6]", correct: false, feedback: "❌ res contiene los valores transformados." },
    ],
    explanation: "`map()` proyecta cada elemento a un nuevo arreglo y conserva el arreglo original sin cambios.",
  },
  {
    code: "const res = [1, 2, 3].map((n) => {\n  if (n % 2 === 0) return n * 10;\n});\nconsole.log(res);",
    question: "⚠️ Caso trampa: cuando el callback no ejecuta `return` (en n = 1 y n = 3), ¿qué pone `map()` en esas posiciones?",
    hint: "Si una función no retorna nada explícitamente, devuelve undefined.",
    options: [
      { text: "[undefined, 20, undefined]", correct: true, feedback: "✅ map() siempre genera un elemento por cada posición: donde no hay return explícito queda undefined." },
      { text: "[20]", correct: false, feedback: "❌ map() no filtra elementos como filter(); siempre mantiene la longitud del arreglo." },
      { text: "[1, 20, 3]", correct: false, feedback: "❌ Para n=1 y n=3 el callback retorna undefined, no el valor original." },
      { text: "[null, 20, null]", correct: false, feedback: "❌ El retorno implícito sin return es undefined, no null." },
    ],
    explanation: "`map()` siempre devuelve un arreglo de la misma longitud; si necesitás quitar elementos, usá `filter()`.",
  },
  {
    code: "const nums = [10, 20, 30];\nconst out = nums.map((n) => {\n  console.log(n);\n});\nconsole.log(out);",
    question: "⚠️ Caso trampa: se usa `map()` solo para hacer `console.log(n)` sin retornar nada. ¿Qué vale `out`?",
    hint: "Sin return, cada llamada al callback retorna undefined.",
    options: [
      { text: "[undefined, undefined, undefined]", correct: true, feedback: "✅ Crea un arreglo de 3 elementos donde cada posición es undefined." },
      { text: "undefined", correct: false, feedback: "❌ Ese es el retorno de forEach(), no de map()." },
      { text: "[10, 20, 30]", correct: false, feedback: "❌ console.log(n) retorna undefined, no n." },
      { text: "[]", correct: false, feedback: "❌ Tiene la misma longitud que nums (3)." },
    ],
    explanation: "Si no vas a usar el nuevo arreglo transformado, preferí `forEach()` o `for...of` en vez de `map()`.",
  },
  {
    code: "const users = [{ id: 1, name: 'Ana' }, { id: 2, name: 'Luis' }];\nconst names = users.map((u) => u.name);\nconsole.log(names);",
    question: "¿Qué devuelve `users.map((u) => u.name)`?",
    hint: "Extrae la propiedad `name` de cada objeto en un nuevo arreglo.",
    options: [
      { text: "['Ana', 'Luis']", correct: true, feedback: "✅ Proyecta cada objeto a su propiedad name." },
      { text: "[{ name: 'Ana' }, { name: 'Luis' }]", correct: false, feedback: "❌ Solo devuelve los valores de u.name, no objetos." },
      { text: "['Ana, Luis']", correct: false, feedback: "❌ Devuelve un arreglo de strings, no un único string." },
      { text: "2", correct: false, feedback: "❌ No devuelve la longitud." },
    ],
    explanation: "Extraer campos o transformar objetos a DTOs/estructuras de UI es uno de los usos más comunes de `map()`.",
  },
  {
    code: "const res = ['1', '2', '3'].map(Number);\nconsole.log(res);",
    question: "¿Qué devuelve `['1', '2', '3'].map(Number)`?",
    hint: "Number('1') -> 1, Number('2') -> 2, Number('3') -> 3.",
    options: [
      { text: "[1, 2, 3]", correct: true, feedback: "✅ Convierte cada string numérico a Number." },
      { text: "['1', '2', '3']", correct: false, feedback: "❌ Ahora son números, no strings." },
      { text: "[1, NaN, NaN]", correct: false, feedback: "❌ Esa trampa ocurre con parseInt cuando se pasa el índice como radix; Number(val) convierte '1', '2', '3' sin problema." },
      { text: "[6]", correct: false, feedback: "❌ No suma los elementos." },
    ],
    explanation: "`Number` convierte cada elemento a número (a diferencia de `parseInt`, que acepta un segundo argumento `radix` y puede confundirse si le pasás el índice accidentalmente).",
  },
  {
    code: "const res = ['10', '10', '10'].map(parseInt);\nconsole.log(res);",
    question: "⚠️ Caso trampa clásico: ¿por qué `['10', '10', '10'].map(parseInt)` NO devuelve `[10, 10, 10]`?",
    hint: "map() pasa (element, index, array); en parseInt(string, radix), el segundo argumento `index` (0, 1, 2) se usa como base (radix).",
    options: [
      { text: "[10, NaN, 2] (radix 0 → 10, radix 1 → NaN, radix 2 → 2)", correct: true, feedback: "✅ Clásico de entrevistas: parseInt('10', 0) = 10, parseInt('10', 1) = NaN, parseInt('10', 2) = 2." },
      { text: "[10, 10, 10]", correct: false, feedback: "❌ El índice 1 y el índice 2 se reciben como segundo argumento (radix) de parseInt." },
      { text: "[0, 1, 2]", correct: false, feedback: "❌ No devuelve los índices." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError; evalúa con distintos radix." },
    ],
    explanation: "Si usás `parseInt`, escribí `(n) => parseInt(n, 10)` para fijar la base 10.",
  },
  {
    code: "const a = [1, 2, 3].map((x) => x * 2).filter((x) => x > 3);\nconsole.log(a);",
    question: "¿Por qué se puede encadenar `.filter(...)` directamente después de `.map(...)`?",
    hint: "map() devuelve un nuevo Array, que a su vez tiene los métodos de Array.prototype.",
    options: [
      { text: "Porque map() devuelve un nuevo Array sobre el que se pueden encadenar otros métodos", correct: true, feedback: "✅ El retorno de map() es un Array, permitiendo pipelines fluidos como map().filter()." },
      { text: "Porque filter() muta el resultado de map() en el lugar", correct: false, feedback: "❌ Ambos devuelven nuevos arreglos." },
      { text: "Porque map() devuelve un Promise", correct: false, feedback: "❌ map() es síncrono y devuelve un Array." },
      { text: "Solo funciona si el arreglo tiene números", correct: false, feedback: "❌ Funciona con cualquier tipo de elemento." },
    ],
    explanation: "Al retornar un nuevo `Array`, `map()` encaja de forma natural en cadenas de métodos.",
  },
  {
    code: "const sparse = [2, , 4];\nconst res = sparse.map((n) => n * 3);\nconsole.log(res.length, 1 in res);",
    question: "¿Qué imprime `res.length` y `1 in res` en este arreglo disperso?",
    hint: "map() mantiene la longitud y conserva los huecos vacíos sin invocar el callback en el índice 1.",
    options: [
      { text: "3 y false", correct: true, feedback: "✅ res tiene longitud 3 y el índice 1 sigue siendo un hueco vacío (`1 in res === false`)." },
      { text: "3 y true", correct: false, feedback: "❌ El hueco en el índice 1 no invoca el callback y se conserva como hueco." },
      { text: "2 y false", correct: false, feedback: "❌ La longitud se conserva en 3." },
      { text: "3 y undefined", correct: false, feedback: "❌ `1 in res` es un booleano (false)." },
    ],
    explanation: "`map()` omite huecos vacíos y preserva su posición en el arreglo resultante.",
  },
  {
    code: "const nums = [5, 10];\nconst pair = nums.map((val, idx) => ({ idx, val }));\nconsole.log(pair[1]);",
    question: "¿Qué vale `pair[1]`?",
    hint: "En el índice 1, val es 10 e idx es 1.",
    options: [
      { text: "{ idx: 1, val: 10 }", correct: true, feedback: "✅ Crea el objeto { idx: 1, val: 10 } en la posición 1." },
      { text: "{ idx: 0, val: 5 }", correct: false, feedback: "❌ Ese es pair[0]." },
      { text: "{ idx: 1, val: 5 }", correct: false, feedback: "❌ El valor en el índice 1 es 10." },
      { text: "10", correct: false, feedback: "❌ El callback retorna un objeto con idx y val." },
    ],
    explanation: "Podés usar `index` dentro de `map()` para enriquecer cada elemento con su posición.",
  },
  {
    code: "¿Cuándo elegir `map()` en vez de `forEach()`?",
    question: "Elegí la opción correcta:",
    hint: "Compará lo que devuelve cada método.",
    options: [
      { text: "Cuando querés transformar cada elemento y obtener un nuevo arreglo resultante", correct: true, feedback: "✅ map() devuelve el nuevo arreglo transformado; forEach() devuelve undefined." },
      { text: "Cuando querés detener el bucle con break", correct: false, feedback: "❌ Tampoco map() soporta break." },
      { text: "Cuando querés reducir el arreglo a un único número", correct: false, feedback: "❌ Para acumular a un único valor usá reduce()." },
      { text: "Cuando querés mutar el arreglo original in-place", correct: false, feedback: "❌ map() está pensado para crear un nuevo arreglo sin mutar el original." },
    ],
    explanation: "`map()` = transformación 1 a 1 a un nuevo arreglo; `forEach()` = efectos secundarios sin retorno (`undefined`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.prototype.map(): nuevo Array, no mutación, retorno por elemento, huecos y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo cada retorno del callback forma el nuevo arreglo." };
}

function GameOverScreen({ answers, onRestart }) {
  const total = CHALLENGES.length;
  const correctCount = Object.values(answers).filter((a) => a.correct).length;
  const percentage = Math.round((correctCount / total) * 100);
  const congrats = getCongrats(percentage);
  const wrongOnes = CHALLENGES.map((ch, i) => ({ ch, i, ans: answers[i] })).filter((x) => x.ans && !x.ans.correct);

  return (
    <motion.div className="game-over" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
      <div className="game-over-hero">
        <div className="game-over-emoji">{congrats.emoji}</div>
        <h2 className="game-over-title">{congrats.title}</h2>
        <p className="game-over-msg">{congrats.msg}</p>
      </div>
      <div className="game-over-stats">
        <div className="stat-card"><span className="stat-label">Aciertos</span><span className="stat-value green">{correctCount} / {total}</span></div>
        <div className="stat-card"><span className="stat-label">Porcentaje</span><span className="stat-value">{percentage}%</span></div>
        <div className="stat-card"><span className="stat-label">Errores</span><span className="stat-value red">{total - correctCount}</span></div>
      </div>
      <div className="progress-bar-wrap">
        <div className="progress-bar-fill" style={{ width: `${percentage}%`, background: percentage >= 60 ? "#4ade80" : "#f87171" }} />
      </div>
      {wrongOnes.length > 0 ? (
        <div className="game-over-wrong">
          <h3>🔍 Repaso de errores</h3>
          {wrongOnes.map(({ ch, i, ans }) => {
            const wrongPick = ch.options[ans.selected];
            const correctOpt = ch.options.find((o) => o.correct);
            return (
              <div key={i} className="review-card">
                <div className="review-header"><span className="review-num">#{i + 1}</span><span className="review-question">{ch.question}</span></div>
                <div className="review-line wrong"><X size={14} /> <strong>Tu respuesta:</strong> <code>{wrongPick.text}</code></div>
                <div className="review-line correct"><Check size={14} /> <strong>Correcta:</strong> <code>{correctOpt.text}</code></div>
                <div className="review-feedback"><Info size={14} /> {wrongPick.feedback}</div>
                <div className="review-explain"><strong>Explicación:</strong> {ch.explanation}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! Sin errores. 🎯</div>
      )}
      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function MapChallenge() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [answers, setAnswers] = useState({});
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);

  const ch = CHALLENGES[current];
  const picked = selected !== null ? ch.options[selected] : null;

  const handleAnswer = (idx) => {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    setAnswers((a) => ({ ...a, [current]: { selected: idx, correct: ch.options[idx].correct } }));
  };
  const next = () => {
    if (current === CHALLENGES.length - 1) { setFinished(true); return; }
    setCurrent((c) => c + 1); setSelected(null); setAnswered(false); setShowHint(false);
  };
  const restart = () => {
    setCurrent(0); setSelected(null); setAnswered(false); setAnswers({}); setShowHint(false); setFinished(false);
  };

  if (finished) return <GameOverScreen answers={answers} onRestart={restart} />;

  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <div className="challenge">
      <div className="challenge-header">
        <span className="challenge-counter">Reto {current + 1} / {CHALLENGES.length}</span>
        <div className="challenge-progress">
          {Object.keys(answers).length > 0 && <span className="challenge-score">✓ {correctCount} / {Object.keys(answers).length}</span>}
          <div className="challenge-dots">
            {CHALLENGES.map((_, i) => {
              let cls = "dot";
              if (i === current) cls += " active";
              if (answers[i]?.correct === true) cls += " done";
              if (answers[i]?.correct === false) cls += " wrong";
              return <span key={i} className={cls} />;
            })}
          </div>
        </div>
      </div>

      <CodeBlock code={ch.code} />
      <p className="challenge-question"><Target size={16} /> {ch.question}</p>

      <div className="hint-zone">
        <button className={`hint-btn ${showHint ? "active" : ""}`} onClick={() => setShowHint((s) => !s)}>
          <HintIcon size={14} /> {showHint ? "Ocultar pista" : "Ver pista"}
        </button>
        <AnimatePresence>
          {showHint && (
            <motion.div className="hint-box" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <strong>💡 Pista:</strong> {ch.hint}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="challenge-options">
        {ch.options.map((opt, i) => {
          const isCorrect = answered && opt.correct;
          const isWrongPick = answered && selected === i && !opt.correct;
          return (
            <button
              key={i}
              className={`challenge-option ${selected === i ? "selected" : ""} ${isCorrect ? "correct" : ""} ${isWrongPick ? "wrong" : ""}`}
              onClick={() => handleAnswer(i)}
              disabled={answered}
            >
              <span className="option-letter">{String.fromCharCode(65 + i)}</span>
              <span className="option-text">{opt.text}</span>
              {isCorrect && <Check size={18} className="opt-icon-ok" />}
              {isWrongPick && <X size={18} className="opt-icon-bad" />}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {answered && (
          <motion.div className="challenge-feedback" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <div className={`feedback-badge ${picked.correct ? "ok" : "bad"}`}>
              {picked.correct ? "✅ ¡Correcto!" : "❌ No exactamente"}
            </div>
            <p className="feedback-text">{picked.feedback}</p>
            {picked.correct && <p className="feedback-explain"><strong>Explicación:</strong> {ch.explanation}</p>}
            <button className="feedback-next" onClick={next}>
              {current === CHALLENGES.length - 1 ? "Ver resultados 🏁" : "Siguiente reto"} <ArrowRight size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════
   MAPA CONCEPTUAL INTERACTIVO
   ══════════════════════════════════════════════ */
const CONCEPTS = {
  map: {
    emoji: "🗺️",
    title: "map()",
    desc: "proyecta a un nuevo Array",
    color: "#4ade80",
    code: "const dobles = [1, 2, 3].map((n) => n * 2);\n// dobles → [2, 4, 6]",
    role: "Centro de esta página: transforma cada elemento mediante callbackFn y devuelve un nuevo Array de igual longitud sin mutar el original.",
    extremo: "TRANSFORMACIÓN 1:1",
    accion: "PROYECTA ELEMENTOS",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
  forEach: {
    emoji: "🔁",
    title: "forEach()",
    desc: "efectos secundarios sin retorno",
    color: "#60a5fa",
    code: "[1, 2, 3].forEach((n) => console.log(n));\n// devuelve undefined",
    role: "Recorrido sin proyección: ejecuta efectos secundarios por elemento y siempre retorna undefined.",
    extremo: "RECORRIDO",
    accion: "EJECUTA CALLBACK",
    retorno: "undefined",
    muta: "NO (salvo en callback)",
    costo: "O(n)",
  },
  filter: {
    emoji: "🔎",
    title: "filter()",
    desc: "filtra a un subconjunto",
    color: "#fbbf24",
    code: "const pares = [1, 2, 3, 4].filter((n) => n % 2 === 0);\n// [2, 4]",
    role: "Selección condicional: conserva solo los elementos que cumplen una condición en un nuevo arreglo (puede tener menor longitud).",
    extremo: "FILTRADO",
    accion: "EVALÚA PREDICADO",
    retorno: "nuevo Array filtrado",
    muta: "NO",
    costo: "O(n)",
  },
  reduce: {
    emoji: "🧮",
    title: "reduce()",
    desc: "acumula a un valor final",
    color: "#a78bfa",
    code: "const suma = [1, 2, 3].reduce((acc, n) => acc + n, 0);\n// 6",
    role: "Agregación: condensa los elementos en un único valor o estructura acumulada.",
    extremo: "REDUCCIÓN",
    accion: "ACUMULA VALOR",
    retorno: "acumulador final",
    muta: "NO",
    costo: "O(n)",
  },
};

function MapConceptMap() {
  const [selected, setSelected] = useState("map");

  const positions = {
    map: { x: 330, y: 170 },
    forEach: { x: 40, y: 20 },
    filter: { x: 620, y: 20 },
    reduce: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "mapConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-fe", target: "forEach", sh: "l", th: "b", label: "nuevo Array vs undefined", color: "#60a5fa", animated: true },
    { id: "e-flt", target: "filter", sh: "r", th: "b", label: "transforma vs filtra", color: "#fbbf24" },
    { id: "e-rd", target: "reduce", sh: "b", th: "t", label: "proyecta vs acumula", color: "#a78bfa", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "map",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "map" || selected === e.target ? 2.2 : 1.2,
      strokeDasharray: e.dashed ? "6 4" : undefined,
    },
    labelStyle: { fill: e.color, fontSize: 11 },
    labelBgStyle: { fill: "#191919" },
  }));

  const info = CONCEPTS[selected];

  return (
    <div className="pop-concept">
      <div className="px-picker">
        <span className="px-picker-label">Elegí un concepto:</span>
        {Object.entries(CONCEPTS).map(([id, c]) => (
          <button
            key={id}
            className={`px-pick ${selected === id ? "on" : ""}`}
            style={{ "--c": c.color }}
            onClick={() => setSelected(id)}
          >
            {c.emoji} {c.title}
          </button>
        ))}
      </div>

      <div className="pop-concept-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          onInit={refit}
          colorMode="dark"
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          onNodeClick={(_, node) => setSelected(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div className="pop-detail">
        <div className="pop-detail-header">
          <span className="pop-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="pop-detail-title">{info.title}</h3>
            <p className="pop-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="pop-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="pop-meta-grid">
          {[
            ["Ámbito", info.extremo],
            ["Acción", info.accion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
            ["Costo", info.costo],
          ].map(([k, v]) => (
            <div key={k} className="pop-meta-item">
              <span className="pop-meta-label">{k}</span>
              <span className="pop-meta-value">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-map") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-map", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.map() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayMapPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🗺️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.map()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.map()</code> es un método de iteración de arreglos que crea un <strong>nuevo arreglo</strong> poblado con los resultados de llamar a una función proporcionada (<code>callbackFn</code>) sobre cada elemento del arreglo original, sin mutar este último.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una función de transformación uno a uno (<em>1-to-1</em>): toma cada elemento de un arreglo de entrada, aplica una regla de proyección en <code>callbackFn</code> y coloca cada resultado en la misma posición dentro de un arreglo nuevo.
        </p>
        <CodeBlock code={"const precios = [100, 200, 300];\nconst conDescuento = precios.map((p) => p * 0.9);\n// conDescuento → [90, 180, 270] · precios sigue siendo [100, 200, 300]"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Transformar valores de un arreglo (escalar números, formatear textos, convertir tipos).</li>
          <li>Extraer o proyectar propiedades de objetos (por ejemplo, obtener un arreglo de nombres o IDs).</li>
          <li>Generar listas de elementos derivados en React (como transformar datos a filas o tarjetas) manteniendo la inmutabilidad del estado.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>map()</code> invoca <code>callbackFn(element, index, array)</code> por cada elemento presente en el arreglo original en orden ascendente de índice, asigna cada valor retornado en el nuevo arreglo y devuelve ese nuevo <code>Array</code> de igual longitud. Los huecos vacíos en arreglos dispersos se omiten y se conservan como huecos.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>callbackFn(element, index, array)</code>: función que produce el nuevo elemento para cada posición.</li>
              <li><code>thisArg</code> <em>(opcional)</em>: valor usado como <code>this</code> al invocar <code>callbackFn</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p>Nuevo <code>Array</code></p>
            <p className="param-note">
              Devuelve un nuevo arreglo con los resultados de cada llamada a <code>callbackFn</code>, manteniendo el arreglo original intacto.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Avanzá elemento por elemento o cambiá de preset para observar cómo cada retorno del callback llena el nuevo arreglo sin mutar el original.
        </p>
        <MapSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <MapExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de no mutación y nuevo arreglo</h3>
        <MapMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Transformar números con index</h4>
            <CodeBlock code={"const base = [10, 20, 30];\nconst etiquetados = base.map((val, idx) => `${idx}: ${val}`);\nconsole.log(etiquetados); // ['0: 10', '1: 20', '2: 30']"} />
          </div>
          <div className="example-item">
            <h4>2. Proyectar propiedades de un arreglo de objetos</h4>
            <CodeBlock code={"const productos = [\n  { id: 1, nombre: 'Teclado' },\n  { id: 2, nombre: 'Mouse' },\n];\nconst nombres = productos.map((p) => p.nombre);\nconsole.log(nombres); // ['Teclado', 'Mouse']"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: usar map() sin aprovechar el retorno o pasar parseInt directo</h4>
            <CodeBlock code={"// Si no usás el nuevo arreglo, usá forEach:\n// [1, 2, 3].map((x) => console.log(x)); → crea [undefined, undefined, undefined]\n\n// Cuidado con parseInt(str, radix):\nconsole.log(['10', '10', '10'].map((n) => parseInt(n, 10))); // [10, 10, 10]"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar map() únicamente para efectos secundarios sin usar el arreglo devuelto</strong>
              Si no necesitás el nuevo arreglo, preferí <code>forEach()</code> o <code>for...of</code> para dejar clara la intención.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar return en funciones con llaves</strong>
              Sin <code>return</code>, cada posición del nuevo arreglo queda en <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que map() filtre o reduzca la longitud del arreglo</strong>
              <code>map()</code> siempre devuelve un arreglo de igual longitud; para filtrar usá <code>filter()</code>.
            </div>
          </div>
        </div>

        <MapChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Renderizado de listas en UI:</strong> convertir arreglos de datos en componentes o modelos listos para mostrar.</li>
          <li><Briefcase size={14} /> <strong>Normalización y formateo de datos:</strong> dar formato a precios, fechas o etiquetas antes de enviarlos o renderizarlos.</li>
          <li><Briefcase size={14} /> <strong>Pipelines inmutables:</strong> encadenar <code>map()</code> con <code>filter()</code> o <code>reduce()</code> sin alterar el estado original.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <MapConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>map()</code> es como <strong>pasar cada pieza por una cinta de estampado</strong>: la pieza original entra y sale intacta, mientras que en una bandeja paralela aparece una pieza nueva con el estampado aplicado.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/map" target="_blank" rel="noreferrer">
              Array.prototype.map()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.map ( callbackfn [ , thisArg ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}