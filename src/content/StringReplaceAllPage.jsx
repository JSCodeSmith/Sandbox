import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayForEachPage.css";
import "./StringReplaceAllPage.css";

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

const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function ReplaceAllFlowNode({ data }) {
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

function ReplaceAllConceptNode({ data }) {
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

const nodeTypes = { replaceAllFlow: ReplaceAllFlowNode, replaceAllConcept: ReplaceAllConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeReplaceAll(rawStr, rawPattern, rawReplacement) {
  const base = String(rawStr);
  const pattern = String(rawPattern);
  const replacement = String(rawReplacement);

  let matchCount = 0;
  let result = base;
  const cells = [];

  if (pattern.length === 0) {
    // Coincide antes y después de cada carácter
    matchCount = base.length + 1;
    let repNum = 1;
    for (let i = 0; i < base.length; i++) {
      for (let r = 0; r < replacement.length; r++) {
        cells.push({ ch: replacement[r], replaced: true, badge: r === 0 ? `#${repNum}` : undefined });
      }
      repNum++;
      cells.push({ ch: base[i], replaced: false });
    }
    for (let r = 0; r < replacement.length; r++) {
      cells.push({ ch: replacement[r], replaced: true, badge: r === 0 ? `#${repNum}` : undefined });
    }
    result = cells.map((c) => c.ch).join("");
  } else {
    let pos = 0;
    let repNum = 1;
    while (pos < base.length) {
      const idx = base.indexOf(pattern, pos);
      if (idx === -1) {
        for (let k = pos; k < base.length; k++) {
          cells.push({ ch: base[k], replaced: false });
        }
        break;
      }
      for (let k = pos; k < idx; k++) {
        cells.push({ ch: base[k], replaced: false });
      }
      matchCount++;
      for (let r = 0; r < replacement.length; r++) {
        cells.push({ ch: replacement[r], replaced: true, badge: r === 0 ? `#${repNum}` : undefined });
      }
      repNum++;
      pos = idx + pattern.length;
    }
    result = cells.map((c) => c.ch).join("");
  }

  const found = matchCount > 0;

  return {
    base,
    pattern,
    replacement,
    found,
    matchCount,
    result,
    cells,
    reason: found
      ? `Se reemplazaron ${matchCount} coincidencia(s) de "${pattern}" por "${replacement}" en un nuevo string.`
      : `No se encontró "${pattern}" en "${base}": se devuelve el string original sin cambios.`,
  };
}

function StringReplaceAllSimulator() {
  const [baseInput, setBaseInput] = useState("a-b-c-d");
  const [patternInput, setPatternInput] = useState("-");
  const [replacementInput, setReplacementInput] = useState("_");

  const evalState = computeReplaceAll(baseInput, patternInput, replacementInput);

  const applyPreset = (txt, pat, rep) => {
    setBaseInput(txt);
    setPatternInput(pat);
    setReplacementInput(rep);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${baseInput === "a-b-c-d" && patternInput === "-" && replacementInput === "_" ? "active" : ""}`}
            onClick={() => applyPreset("a-b-c-d", "-", "_")}
          >
            Todos los "-" → "_"
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "ha ha ha" && patternInput === "ha" && replacementInput === "he" ? "active" : ""}`}
            onClick={() => applyPreset("ha ha ha", "ha", "he")}
          >
            3 ocurrencias "ha"
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "2026-12-29" && patternInput === "X" && replacementInput === "Y" ? "active" : ""}`}
            onClick={() => applyPreset("2026-12-29", "X", "Y")}
          >
            Sin coincidencia
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "ab" && patternInput === "" && replacementInput === "*" ? "active" : ""}`}
            onClick={() => applyPreset("ab", "", "*")}
          >
            Patrón vacío ""
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original: <code>"{evalState.base}"</code> · Patrón: <code>"{evalState.pattern}"</code> → Reemplazo: <code>"{evalState.replacement}"</code>
          </div>

          <div className="sra-chars-row">
            {evalState.cells.length > 0 ? (
              evalState.cells.map((cell, idx) => (
                <div
                  key={idx}
                  className={`sra-char-cell ${cell.replaced ? "replaced" : ""}`}
                >
                  {cell.badge && <span className="fe-step-badge">{cell.badge}</span>}
                  <span className="sra-char-idx">{idx}</span>
                  <span className="sra-char-val">{cell.ch === " " ? "␣" : cell.ch}</span>
                </div>
              ))
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="sra-controls-bar">
            <label className="muted" htmlFor="sra-base"><code>str</code>:</label>
            <input
              id="sra-base"
              type="text"
              className="sra-text-input"
              value={baseInput}
              onChange={(e) => setBaseInput(e.target.value)}
            />
            <label className="muted" htmlFor="sra-pat"><code>pattern</code>:</label>
            <input
              id="sra-pat"
              type="text"
              className="sra-text-input"
              style={{ maxWidth: 115 }}
              value={patternInput}
              onChange={(e) => setPatternInput(e.target.value)}
            />
            <label className="muted" htmlFor="sra-rep"><code>replacement</code>:</label>
            <input
              id="sra-rep"
              type="text"
              className="sra-text-input"
              style={{ maxWidth: 125 }}
              value={replacementInput}
              onChange={(e) => setReplacementInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.found ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por replaceAll()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.result.length > 22 ? 16 : undefined }}>
            "{evalState.result}"
          </div>
          <div className="pop-return-type">
            Retorna un nuevo <code>string</code> con todas las ocurrencias sustituidas; el string original no se muta.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("a-b-c-d", "-", "_")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">reemplazos</span>
          <motion.span key={String(evalState.matchCount)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.matchCount}
          </motion.span>
          <span className="state-desc">Total de ocurrencias sustituidas.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud final</span>
          <span className="state-value">{evalState.result.length}</span>
          <span className="state-desc">Caracteres del nuevo string.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.found ? "sra-hit" : "sra-miss"}`}>
            {evalState.found ? "🔵 TODAS SUSTITUIDAS" : "⚪ SIN CAMBIO"}
          </span>
          <span className="state-desc">{evalState.found ? "Reemplaza cada coincidencia." : "Retorna string igual."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · validar pattern", line: "// Si pattern es RegExp sin flag global (/g), lanza TypeError" },
  { tag: "paso 2 · buscar todas las ocurrencias", line: "// Localiza cada coincidencia de pattern a lo largo de la cadena" },
  { tag: "paso 3 · sustituir cada coincidencia", line: "// Reemplaza todas las ocurrencias por replacement (string o función)" },
  { tag: "paso 4 · retornar nuevo string", line: "return nuevoString; // original permanece sin mutar" },
];

function StringReplaceAllExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ra1", "ra2", "ra3", "ra4"];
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
      id: "ra1", type: "replaceAllFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · VALIDAR PATRÓN", title: "Comprobar pattern", desc: "Si es RegExp sin /g, lanza TypeError", color: "#fbbf24", state: stateOf("ra1") },
    },
    {
      id: "ra2", type: "replaceAllFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · BÚSQUEDA GLOBAL", title: "Hallar ocurrencias", desc: "Ubica todas las coincidencias", color: "#38bdf8", state: stateOf("ra2") },
    },
    {
      id: "ra3", type: "replaceAllFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SUSTITUCIÓN TOTAL", title: "Reemplazar cada una", desc: "Aplica replacement en todas", color: "#4ade80", state: stateOf("ra3") },
    },
    {
      id: "ra4", type: "replaceAllFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return allReplacedStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("ra4") },
    },
  ];

  const edges = [
    ["ra1", "ra2", "patrón válido"],
    ["ra2", "ra3", "coincidencias"],
    ["ra3", "ra4", "cadena armada"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#38bdf8" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.replaceAll()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera replaceAll()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · replaceAll() sustituye todas las ocurrencias sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringReplaceAllMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "foo bar foo";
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
          <Play size={14} /> {phase === "running" ? "Reemplazando…" : 'Ejecutar "foo bar foo".replaceAll("foo", "baz")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 STRING INMUTABLE</span>
            <span className="mut-side-title">cadena original</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{`"${original}"`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">replaceAll()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ NUEVO STRING" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"baz bar baz"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "foo bar foo".replaceAll("foo", "baz") para ver el resultado.'}
        {phase === "running" && "⚙️ Reemplazando todas las coincidencias..."}
        {phase === "done" && '✅ El string original sigue siendo "foo bar foo" y replaceAll() devolvió "baz bar baz" (todas las ocurrencias).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("uno dos uno".replaceAll("uno", "1"));',
    question: "¿Qué devuelve `\"uno dos uno\".replaceAll(\"uno\", \"1\")`?",
    hint: "A diferencia de replace() con string, replaceAll() reemplaza todas las apariciones.",
    options: [
      { text: '"1 dos 1"', correct: true, feedback: "✅ Sustituye todas las ocurrencias de \"uno\" por \"1\" → \"1 dos 1\"." },
      { text: '"1 dos uno"', correct: false, feedback: "❌ Eso lo haría replace() con string; replaceAll() reemplaza todas." },
      { text: '"uno dos 1"', correct: false, feedback: "❌ Reemplaza ambas apariciones de \"uno\"." },
      { text: '"1"', correct: false, feedback: "❌ Conserva el resto de la cadena." },
    ],
    explanation: "`replaceAll()` sustituye todas las coincidencias del patrón de texto.",
  },
  {
    code: 'console.log("abc".replaceAll(/b/, "X"));',
    question: "⚠️ Caso trampa: se pasa una expresión regular `/b/` SIN el flag global `g` a `replaceAll()`. ¿Qué sucede?",
    hint: "Si pattern es una RegExp, debe tener el flag global 'g'; de lo contrario lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Pasar una RegExp sin el flag g a replaceAll() lanza TypeError." },
      { text: '"aXc"', correct: false, feedback: "❌ No reemplaza; lanza TypeError por faltar el flag g." },
      { text: '"abc"', correct: false, feedback: "❌ Lanza TypeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Cuando `pattern` es una `RegExp`, `replaceAll()` exige el flag `g`; si no, lanza `TypeError`.",
  },
  {
    code: 'console.log("a-b-c".replaceAll(/-/g, "_"));',
    question: "¿Qué devuelve `\"a-b-c\".replaceAll(/-/g, \"_\")` con la regex global `/-/g`?",
    hint: "La regex tiene flag g y coincide con cada guion \"-\".",
    options: [
      { text: '"a_b_c"', correct: true, feedback: "✅ Reemplaza todos los guiones por \"_\" → \"a_b_c\"." },
      { text: '"a_b-c"', correct: false, feedback: "❌ Tiene flag g, así que reemplaza todos." },
      { text: "TypeError", correct: false, feedback: "❌ Como tiene flag g, es válida." },
      { text: '"abc"', correct: false, feedback: "❌ Sustituye por \"_\", no por vacío." },
    ],
    explanation: "Una `RegExp` con flag `g` es válida en `replaceAll()` y reemplaza todas las coincidencias.",
  },
  {
    code: 'let s = "x x x";\ns.replaceAll("x", "y");\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.replaceAll(\"x\", \"y\")` sin reasignar `s`. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"x x x"', correct: true, feedback: "✅ Los strings son inmutables: s conserva \"x x x\"." },
      { text: '"y y y"', correct: false, feedback: "❌ s no fue reasignado." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor original." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`replaceAll()` retorna un nuevo string y no muta el string original.",
  },
  {
    code: 'console.log("12345".replaceAll("9", "0"));',
    question: "¿Qué devuelve `\"12345\".replaceAll(\"9\", \"0\")` cuando no hay coincidencias?",
    hint: "Si no se encuentra el patrón, devuelve una copia del string original.",
    options: [
      { text: '"12345"', correct: true, feedback: "✅ Sin coincidencias, devuelve \"12345\"." },
      { text: '"00000"', correct: false, feedback: "❌ No reemplaza caracteres que no coinciden." },
      { text: "-1", correct: false, feedback: "❌ Devuelve un string, no -1." },
      { text: '""', correct: false, feedback: "❌ Devuelve el string original." },
    ],
    explanation: "Cuando no hay coincidencias, `replaceAll()` devuelve el string sin modificar.",
  },
  {
    code: 'console.log("Hola hola".replaceAll("hola", "chao"));',
    question: "⚠️ Caso trampa: `\"Hola hola\"` tiene `\"Hola\"` (mayúscula) y `\"hola\"` (minúscula). ¿Qué devuelve `replaceAll(\"hola\", \"chao\")`?",
    hint: "El patrón de texto es sensible a mayúsculas/minúsculas.",
    options: [
      { text: '"Hola chao"', correct: true, feedback: "✅ Solo coincide la segunda \"hola\" → \"Hola chao\"." },
      { text: '"chao chao"', correct: false, feedback: "❌ \"Hola\" no coincide con \"hola\"." },
      { text: '"chao hola"', correct: false, feedback: "❌ La coincidencia está en la segunda palabra." },
      { text: '"Hola hola"', correct: false, feedback: "❌ La segunda palabra sí coincide." },
    ],
    explanation: "La búsqueda por string distingue mayúsculas y minúsculas.",
  },
  {
    code: 'console.log("1 2 3".replaceAll(/\\d/g, (d) => Number(d) * 10));',
    question: "¿Qué devuelve `\"1 2 3\".replaceAll(/\\d/g, (d) => Number(d) * 10)`?",
    hint: "Cada dígito coincide y se reemplaza por el resultado de la función (10, 20 y 30).",
    options: [
      { text: '"10 20 30"', correct: true, feedback: "✅ Cada dígito se multiplica por 10 → \"10 20 30\"." },
      { text: '"10 2 3"', correct: false, feedback: "❌ Al tener flag g, reemplaza todas las coincidencias." },
      { text: "60", correct: false, feedback: "❌ Retorna un string concatenado, no la suma numérica." },
      { text: "TypeError", correct: false, feedback: "❌ La regex tiene flag g y el callback es válido." },
    ],
    explanation: "Con una `RegExp` global y una función, `replaceAll()` transforma cada coincidencia.",
  },
  {
    code: 'console.log("ab".replaceAll("b", ""));',
    question: "¿Qué devuelve `\"ab\".replaceAll(\"b\", \"\")` al reemplazar por string vacío?",
    hint: "Sustituye todas las \"b\" por \"\", eliminándolas.",
    options: [
      { text: '"a"', correct: true, feedback: "✅ Elimina \"b\" y queda \"a\"." },
      { text: '""', correct: false, feedback: "❌ Solo quita \"b\"; \"a\" permanece." },
      { text: '"ab"', correct: false, feedback: "❌ \"b\" sí fue reemplazada por \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Reemplazar por `\"\"` remueve todas las ocurrencias del patrón.",
  },
  {
    code: 'console.log("a,b,c".replaceAll(",", " | "));',
    question: "¿Qué devuelve `\"a,b,c\".replaceAll(\",\", \" | \")`?",
    hint: "Reemplaza cada coma por \" | \".",
    options: [
      { text: '"a | b | c"', correct: true, feedback: "✅ Reemplaza ambas comas por \" | \" → \"a | b | c\"." },
      { text: '"a | b,c"', correct: false, feedback: "❌ Reemplaza todas las comas, no solo la primera." },
      { text: '"a|b|c"', correct: false, feedback: "❌ El reemplazo incluye espacios alrededor de |." },
      { text: '"abc"', correct: false, feedback: "❌ Sustituye por \" | \", no elimina." },
    ],
    explanation: "Todas las comas son sustituidas por `\" | \"`.",
  },
  {
    code: 'console.log("..".replaceAll(".", "!"));',
    question: "⚠️ Caso trampa: en `\"..\".replaceAll(\".\", \"!\")`, el patrón es el string `\".\"` (no una regex). ¿Qué devuelve?",
    hint: "Al ser un string literal \".\", coincide literalmente con el carácter punto, no con cualquier carácter como en regex.",
    options: [
      { text: '"!!"', correct: true, feedback: "✅ Como \".\" es string literal, reemplaza cada punto por \"!\" → \"!!\"." },
      { text: "TypeError", correct: false, feedback: "❌ Es un argumento de tipo string válido." },
      { text: '"!."', correct: false, feedback: "❌ Reemplaza ambos puntos." },
      { text: '".."', correct: false, feedback: "❌ Reemplaza los dos puntos por \"!\"." },
    ],
    explanation: "Cuando `pattern` es un string, se busca literalmente (sin semántica de comodín de regex).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.replaceAll(): reemplazo global, flag g en regex, inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que replaceAll() cambia todas las ocurrencias y exige flag g si usás RegExp." };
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

function StringReplaceAllChallenge() {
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
  replaceAll: {
    emoji: "🔁",
    title: "replaceAll()",
    desc: "sustituye todas las coincidencias",
    color: "#38bdf8",
    code: 'console.log("a-b-c".replaceAll("-", "_")); // "a_b_c"',
    role: "Centro de esta página: devuelve un nuevo string reemplazando todas las apariciones de pattern por replacement (si pattern es RegExp, requiere flag g).",
    extremo: "SUSTITUCIÓN GLOBAL",
    accion: "REEMPLAZA TODAS",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  replace: {
    emoji: "🔄",
    title: "replace()",
    desc: "sustituye 1.ª coincidencia (o todas con /g)",
    color: "#4ade80",
    code: 'console.log("a-b-c".replace("-", "_")); // "a_b-c"',
    role: "Sustitución selectiva por defecto: con patrón string cambia solo la primera ocurrencia, mientras replaceAll() sustituye todas.",
    extremo: "SUSTITUCIÓN DE TEXTO",
    accion: "REEMPLAZA 1.ª (STRING)",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  match: {
    emoji: "🎯",
    title: "match()",
    desc: "extrae coincidencias con regex",
    color: "#fbbf24",
    code: 'console.log("10-20".match(/\\d+/g)); // ["10", "20"]',
    role: "Consulta vs transformación: match() devuelve las coincidencias encontradas sin modificar ni sustituir el texto.",
    extremo: "EXTRACCIÓN POR PATRÓN",
    accion: "DEVUELVE COINCIDENCIAS",
    retorno: "Array | null",
    muta: "NO",
    costo: "O(n)",
  },
  indexOf: {
    emoji: "🧭",
    title: "indexOf()",
    desc: "devuelve índice de la 1.ª aparición",
    color: "#c084fc",
    code: 'console.log("a-b-c".indexOf("-")); // 1',
    role: "Búsqueda de posición: indexOf() informa dónde aparece la subcadena (o -1), mientras replaceAll() genera un nuevo string sustituyéndola.",
    extremo: "BÚSQUEDA DE ÍNDICE",
    accion: "DEVUELVE POSICIÓN",
    retorno: "number",
    muta: "NO",
    costo: "O(n * m)",
  },
};

function StringReplaceAllConceptMap() {
  const [selected, setSelected] = useState("replaceAll");

  const positions = {
    replaceAll: { x: 330, y: 170 },
    replace: { x: 40, y: 20 },
    match: { x: 620, y: 20 },
    indexOf: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "replaceAllConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-rp", target: "replace", sh: "l", th: "b", label: "todas vs primera con string", color: "#4ade80", animated: true },
    { id: "e-mt", target: "match", sh: "r", th: "b", label: "sustituir todas vs extraer", color: "#fbbf24" },
    { id: "e-io", target: "indexOf", sh: "b", th: "t", label: "reemplazar vs buscar índice", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "replaceAll",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "replaceAll" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-replaceall") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-replaceall", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.replaceAll() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringReplaceAllPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔁</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.replaceAll()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.replaceAll()</code> es un método de cadenas de texto que devuelve un nuevo <code>String</code> con <strong>todas</strong> las coincidencias de un <code>pattern</code> (que puede ser un <code>String</code> o una <code>RegExp</code> con el flag global <code>g</code>) sustituidas por un <code>replacement</code> (un <code>String</code> o una función), sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una operación de sustitución global e inmutable: localiza cada aparición de un patrón dentro del string y construye uno nuevo con todas esas ocurrencias reemplazadas, dejando intacta la cadena original.
        </p>
        <CodeBlock code={'const ruta = "a/b/c";\nconsole.log(ruta.replaceAll("/", "-")); // "a-b-c"\nconsole.log(ruta); // "a/b/c"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Sustituir todas las repeticiones de una subcadena o separador sin tener que escribir una expresión regular con escape manual.</li>
          <li>Limpiar o normalizar múltiples ocurrencias de un carácter o palabra a lo largo de un texto.</li>
          <li>Transformar todas las coincidencias de una expresión regular global usando un string o una función callback.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>replaceAll(pattern, replacement)</code> busca todas las coincidencias de <code>pattern</code> en la cadena y las reemplaza por <code>replacement</code>. Si <code>pattern</code> es una <code>RegExp</code>, debe incluir el flag global <code>g</code>; de lo contrario se lanza un <code>TypeError</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>pattern</code>: subcadena o expresión regular (<code>RegExp</code>) con el flag <code>g</code>.</li>
              <li><code>replacement</code>: nuevo <code>String</code> o función que devuelve el texto de reemplazo para cada coincidencia.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena con todas las coincidencias sustituidas; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas con varias repeticiones, sin coincidencias o con patrón vacío para ver cómo se sustituyen todas las apariciones.
        </p>
        <StringReplaceAllSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringReplaceAllExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringReplaceAllMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Reemplazar todas las ocurrencias de una subcadena</h4>
            <CodeBlock code={'console.log("1,000,000".replaceAll(",", "")); // "1000000"'} />
          </div>
          <div className="example-item">
            <h4>2. Reemplazar todas las coincidencias con RegExp global (/g)</h4>
            <CodeBlock code={'console.log("hola  mundo  js".replaceAll(/\\s+/g, " ")); // "hola mundo js"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: RegExp sin flag g en replaceAll()</h4>
            <CodeBlock code={'// "abc".replaceAll(/b/, "X"); → TypeError: String.prototype.replaceAll called with a non-global RegExp argument'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar una RegExp sin el flag global g</strong>
              Si <code>pattern</code> es una expresión regular sin <code>g</code>, <code>replaceAll()</code> lanza un <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar guardar el string retornado</strong>
              Como los strings son inmutables, debés asignar o usar el valor retornado por <code>replaceAll()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar un string literal como comodín de regex</strong>
              Pasar <code>"."</code> como string busca el carácter punto literalmente, no cualquier carácter.
            </div>
          </div>
        </div>

        <StringReplaceAllChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Limpieza masiva de separadores o formatos:</strong> quitar comas, guiones o espacios repetidos a lo largo de un texto.</li>
          <li><Briefcase size={14} /> <strong>Sustitución de marcadores repetidos:</strong> actualizar todas las apariciones de una etiqueta o token dentro de un string.</li>
          <li><Briefcase size={14} /> <strong>Transformaciones globales con función:</strong> formatear cada coincidencia encontrada por una expresión regular global.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringReplaceAllConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>replaceAll()</code> es como <strong>buscar y reemplazar todas las palabras marcadas en una copia de un documento de una sola pasada</strong>, dejando intacto el documento original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/replaceAll" target="_blank" rel="noreferrer">
              String.prototype.replaceAll()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/replace" target="_blank" rel="noreferrer">
              String.prototype.replace()
            </a>
          </li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}