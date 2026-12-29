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
import "./StringIncludesPage.css";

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
function IncludesFlowNode({ data }) {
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

function IncludesConceptNode({ data }) {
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

const nodeTypes = { includesFlow: IncludesFlowNode, includesConcept: IncludesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "RestauranteDB_2026";

function computeIncludes(source, searchStr, posRaw) {
  const len = source.length;
  const rawPos = posRaw === "" || posRaw === undefined ? 0 : Math.trunc(Number(posRaw) || 0);
  const startPos = Math.min(Math.max(rawPos, 0), len);
  const sub = String(searchStr);

  if (sub.length === 0) {
    return {
      startPos,
      foundAt: startPos,
      result: true,
      matchedIndices: new Set(),
      reason: `searchString es "" (longitud 0): siempre devuelve true (sin exceder la longitud del string).`,
    };
  }

  const foundIndex = source.indexOf(sub, startPos);
  if (foundIndex !== -1) {
    const matched = new Set();
    for (let i = 0; i < sub.length; i++) {
      matched.add(foundIndex + i);
    }
    return {
      startPos,
      foundAt: foundIndex,
      result: true,
      matchedIndices: matched,
      reason: `"${sub}" encontrado a partir del índice ${foundIndex} (buscando desde position = ${startPos}).`,
    };
  }

  return {
    startPos,
    foundAt: -1,
    result: false,
    matchedIndices: new Set(),
    reason: `"${sub}" no aparece a partir del índice ${startPos} (sensible a mayúsculas/minúsculas).`,
  };
}

function IncludesSimulator() {
  const [searchInput, setSearchInput] = useState("2026");
  const [posInput, setPosInput] = useState("0");

  const evalState = computeIncludes(SOURCE_STR, searchInput, posInput);

  const applyPreset = (s, p) => {
    setSearchInput(s);
    setPosInput(p);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${searchInput === "2026" && posInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("2026", "0")}
          >
            includes("2026") → true
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "2026" && posInput === "15" ? "active" : ""}`}
            onClick={() => applyPreset("2026", "15")}
          >
            includes("2026", 15) → false
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "db" && posInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("db", "0")}
          >
            includes("db") → false (case)
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "" && posInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("", "0")}
          >
            includes("") → true
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · <code>position</code> efectiva: <code>{evalState.startPos}</code>
          </div>

          <div className="inc-chars-row">
            {SOURCE_STR.split("").map((ch, idx) => {
              const isMatched = evalState.matchedIndices.has(idx);
              const isBeforePos = idx < evalState.startPos;
              const isPosMarker = idx === evalState.startPos && !isMatched;
              return (
                <div
                  key={idx}
                  className={`inc-char-cell ${isMatched ? "matched" : ""} ${isBeforePos ? "before-pos" : ""} ${isPosMarker ? "pos-marker" : ""}`}
                >
                  {idx === evalState.startPos && <span className="fe-step-badge">pos={idx}</span>}
                  <span className="inc-char-idx">{idx}</span>
                  <span className="inc-char-val">{ch}</span>
                </div>
              );
            })}
          </div>

          <div className="inc-controls-bar">
            <label className="muted" htmlFor="inc-search"><code>searchString</code>:</label>
            <input
              id="inc-search"
              type="text"
              className="inc-text-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <label className="muted" htmlFor="inc-pos"><code>position</code> (opcional):</label>
            <input
              id="inc-pos"
              type="number"
              className="inc-num-input"
              value={posInput}
              onChange={(e) => setPosInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.result ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor booleano retornado por includes()</div>
          <div className="pop-return-value">{String(evalState.result)}</div>
          <div className="pop-return-type">
            Siempre retorna un <code>boolean</code> (<code>true</code> o <code>false</code>) y nunca muta el string original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("2026", "0")}>
            <RotateCcw size={14} /> Restablecer ("2026", 0)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span key={String(evalState.result)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {String(evalState.result)}
          </motion.span>
          <span className="state-desc">Booleano devuelto por la búsqueda de subcadena.</span>
        </div>
        <div className="state-card">
          <span className="state-label">position normalizada</span>
          <span className="state-value">{evalState.startPos}</span>
          <span className="state-desc">Por defecto <code>0</code>; negativos se ajustan a <code>0</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">índice de hallazgo</span>
          <span className="state-value">{evalState.foundAt >= 0 ? evalState.foundAt : "—"}</span>
          <span className="state-desc">Primera posición donde coincide (<code>includes()</code> devuelve boolean, no índice).</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.result ? "inc-true" : "inc-false"}`}>
            {evalState.result ? "🟢 ENCONTRADO" : "🔴 NO ENCONTRADO"}
          </span>
          <span className="state-desc">Sensible a mayúsculas y minúsculas.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · normalizar position", line: "const start = Math.min(Math.max(Math.trunc(Number(position) || 0), 0), str.length);" },
  { tag: "paso 2 · validar RegExp y convertir", line: "// Si searchString es RegExp → lanza TypeError\nconst sub = String(searchString);" },
  { tag: "paso 3 · buscar subcadena desde start", line: "const idx = str.indexOf(sub, start); // busca a partir del índice start" },
  { tag: "paso 4 · convertir a booleano", line: "return idx !== -1; // true si existe, false en caso contrario" },
];

function IncludesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["i1", "i2", "i3", "i4"];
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
      id: "i1", type: "includesFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · POSICIÓN INICIAL", title: "Normalizar position", desc: "Por defecto 0; negativos → 0", color: "#fbbf24", state: stateOf("i1") },
    },
    {
      id: "i2", type: "includesFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDAR ARGUMENTO", title: "Rechazar RegExp / String()", desc: "RegExp lanza TypeError", color: "#38bdf8", state: stateOf("i2") },
    },
    {
      id: "i3", type: "includesFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · BUSCAR SUBCADENA", title: "Coincidencia desde start", desc: "Sensible a mayúsculas/minúsculas", color: "#4a9eff", state: stateOf("i3") },
    },
    {
      id: "i4", type: "includesFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO BOOLEANO", title: "return true / false", desc: "Nunca modifica el string", color: "#4ade80", state: stateOf("i4") },
    },
  ];

  const edges = [
    ["i1", "i2", "start definido"],
    ["i2", "i3", "subcadena lista"],
    ["i3", "i4", "resultado hallado"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#fbbf24" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.includes()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se evalúa includes()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · includes() retorna true o false sin mutar el string"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function IncludesMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "desarrollo-web-react";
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
          <Play size={14} /> {phase === "running" ? "Buscando…" : 'Ejecutar str.includes("web")'}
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
          <span className="mut-arrow-label">includes()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✔️ BOOLEANO RETORNADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado de la búsqueda</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value">{done ? "true" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar str.includes("web") para ver la evaluación booleana.'}
        {phase === "running" && "⚙️ Buscando subcadena en el string…"}
        {phase === "done" && '✅ El string original sigue intacto y includes("web") devolvió true.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("Hola mundo".includes("mundo"));',
    question: "¿Qué devuelve `\"Hola mundo\".includes(\"mundo\")`?",
    hint: "La subcadena 'mundo' aparece dentro de 'Hola mundo'.",
    options: [
      { text: "true", correct: true, feedback: "✅ 'mundo' está contenido dentro de 'Hola mundo' → true." },
      { text: "false", correct: false, feedback: "❌ 'mundo' sí aparece en la cadena." },
      { text: "5", correct: false, feedback: "❌ includes() devuelve un booleano, no el índice (ese es indexOf())." },
      { text: '"mundo"', correct: false, feedback: "❌ Retorna true o false, no la subcadena." },
    ],
    explanation: "`String.prototype.includes()` devuelve `true` si la subcadena existe dentro del string.",
  },
  {
    code: 'console.log("JavaScript".includes("script"));',
    question: "⚠️ Caso trampa: `\"script\"` está en minúscula y la cadena tiene `\"Script\"`. ¿Qué devuelve?",
    hint: "includes() es sensible a mayúsculas y minúsculas (case-sensitive).",
    options: [
      { text: "false", correct: true, feedback: "✅ 'S' !== 's': includes() distingue mayúsculas de minúsculas." },
      { text: "true", correct: false, feedback: "❌ No ignora mayúsculas/minúsculas automáticamente." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "La búsqueda en `String.prototype.includes()` distingue entre mayúsculas y minúsculas.",
  },
  {
    code: 'console.log("abcde".includes("ab", 1));',
    question: "⚠️ Caso trampa: `position = 1` hace que la búsqueda comience en el índice 1 (`\"bcde\"`). ¿Qué devuelve?",
    hint: "A partir del índice 1 queda 'bcde', que no empieza con 'ab'.",
    options: [
      { text: "false", correct: true, feedback: "✅ Desde el índice 1 ('bcde'), 'ab' ya no aparece → false." },
      { text: "true", correct: false, feedback: "❌ 'ab' está en el índice 0, antes de position = 1." },
      { text: "0", correct: false, feedback: "❌ Retorna un booleano, no un índice." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "El segundo parámetro `position` indica desde qué índice del string comienza a buscarse `searchString`.",
  },
  {
    code: 'console.log("CIBERTEC".includes(""));',
    question: "⚠️ Caso trampa: ¿qué devuelve `\"CIBERTEC\".includes(\"\")` al buscar una cadena vacía?",
    hint: "Un string vacío siempre se considera incluido dentro de cualquier cadena.",
    options: [
      { text: "true", correct: true, feedback: "✅ Un searchString vacío siempre devuelve true (sin exceder str.length)." },
      { text: "false", correct: false, feedback: "❌ Un string vacío como searchString devuelve true." },
      { text: "TypeError", correct: false, feedback: "❌ Es un argumento válido." },
      { text: "undefined", correct: false, feedback: "❌ Retorna true." },
    ],
    explanation: "`includes(\"\")` siempre evalúa a `true`.",
  },
  {
    code: 'console.log("Hola".includes("Ho", -10));',
    question: "⚠️ Caso trampa: se pasa una `position` negativa (`-10`). ¿Desde qué índice comienza a buscar?",
    hint: "En includes(), valores negativos de position se normalizan a 0.",
    options: [
      { text: "true (position negativa se ajusta a 0)", correct: true, feedback: "✅ position < 0 se trata como 0, y 'Hola' sí incluye 'Ho' desde el índice 0 → true." },
      { text: "false", correct: false, feedback: "❌ No ignora la búsqueda; clamp-ea position a 0." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Cualquier `position` menor que `0` se normaliza a `0`.",
  },
  {
    code: 'const re = /2026/;\nconsole.log("Año 2026".includes(re));',
    question: "⚠️ Caso trampa: ¿qué ocurre si pasás una expresión regular (`RegExp`) a `String.prototype.includes()`?",
    hint: "String.prototype.includes() no acepta RegExp.",
    options: [
      { text: "Lanza TypeError: First argument to String.prototype.includes must not be a regular expression", correct: true, feedback: "✅ Exacto: String.prototype.includes() lanza TypeError si recibe una RegExp." },
      { text: "true", correct: false, feedback: "❌ No evalúa expresiones regulares." },
      { text: "false", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve '2026'", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`String.prototype.includes()` prohíbe pasar una `RegExp` y lanza `TypeError`.",
  },
  {
    code: 'console.log("abcde".includes("cd", 2));',
    question: "¿Qué devuelve `\"abcde\".includes(\"cd\", 2)`?",
    hint: "En el índice 2 está 'c' y en el índice 3 está 'd' ('cde' comienza en el índice 2).",
    options: [
      { text: "true", correct: true, feedback: "✅ Desde el índice 2 comienza 'cde', que contiene 'cd' → true." },
      { text: "false", correct: false, feedback: "❌ 'cd' aparece en los índices 2 y 3." },
      { text: "2", correct: false, feedback: "❌ Retorna un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Retorna true." },
    ],
    explanation: "Comenzando en `position = 2`, encuentra `'cd'` a partir del índice `2`.",
  },
  {
    code: 'const s = "12345";\nconsole.log(s.includes(34));',
    question: "¿Qué devuelve `\"12345\".includes(34)` cuando `searchString` es el número `34`?",
    hint: "34 se convierte a '34' y aparece dentro de '12345'.",
    options: [
      { text: "true (convierte 34 a '34')", correct: true, feedback: "✅ Convierte 34 a '34' y lo encuentra dentro de '12345' → true." },
      { text: "false", correct: false, feedback: "❌ Convierte el argumento a string y coincide." },
      { text: "TypeError", correct: false, feedback: "❌ Solo lanza TypeError con RegExp." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Los argumentos que no son `RegExp` se convierten a string mediante `String(searchString)`.",
  },
  {
    code: 'const email = "usuario@dominio.com";\nconsole.log(email.includes("@"));',
    question: "¿Cuál es una ventaja de usar `email.includes(\"@\")` frente a `email.indexOf(\"@\") !== -1`?",
    hint: "Pensá en legibilidad y expresión directa de un booleano.",
    options: [
      { text: "Es más legible y devuelve directamente un booleano sin comparar con -1", correct: true, feedback: "✅ Expresa directamente la pregunta booleana de forma clara." },
      { text: "Permite usar expresiones regulares", correct: false, feedback: "❌ String.prototype.includes() no acepta RegExp." },
      { text: "Muta el string para marcar la coincidencia", correct: false, feedback: "❌ Los strings son inmutables y includes() no muta nada." },
      { text: "Ignora mayúsculas y minúsculas automáticamente", correct: false, feedback: "❌ Es sensible a mayúsculas/minúsculas igual que indexOf()." },
    ],
    explanation: "`includes()` evita comparaciones como `indexOf(...) !== -1` y mejora la legibilidad.",
  },
  {
    code: 'console.log("Hola".includes("Hola", 10));',
    question: "¿Qué devuelve `\"Hola\".includes(\"Hola\", 10)` si `position` es mayor que `str.length`?",
    hint: "position se acota a str.length (4), donde ya no hay espacio para 'Hola'.",
    options: [
      { text: "false", correct: true, feedback: "✅ Si position >= str.length y searchString no es vacío, retorna false." },
      { text: "true", correct: false, feedback: "❌ A partir del índice 4 no aparece 'Hola'." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Si `position` supera la longitud del string, no encuentra la subcadena y devuelve `false` (salvo que `searchString` sea `\"\"`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.includes(): búsqueda de subcadenas, position, negativos, case-sensitivity y RegExp TypeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo actúa position y por qué distingue mayúsculas de minúsculas." };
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

function IncludesChallenge() {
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
  includes: {
    emoji: "🔍",
    title: "includes()",
    desc: "busca subcadena desde position",
    color: "#fbbf24",
    code: 'console.log("pedido-confirmado".includes("confirmado")); // true',
    role: "Centro de esta página: determina si una cadena contiene los caracteres de searchString a partir de position (por defecto 0), devolviendo true o false.",
    extremo: "SUBCADENA EN STRING",
    accion: "BUSCA COINCIDENCIA",
    retorno: "boolean",
    muta: "NO (strings inmutables)",
    costo: "O(n * m)",
  },
  startsWith: {
    emoji: "🚩",
    title: "startsWith()",
    desc: "comprueba prefijo desde position",
    color: "#38bdf8",
    code: 'console.log("https://app.dev".startsWith("https://")); // true',
    role: "Búsqueda al inicio: comprueba si el string comienza con la subcadena en la posición indicada.",
    extremo: "PREFIJO DE STRING",
    accion: "VERIFICA INICIO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(m)",
  },
  endsWith: {
    emoji: "🏁",
    title: "endsWith()",
    desc: "comprueba sufijo hasta endPosition",
    color: "#4ade80",
    code: 'console.log("export.csv".endsWith(".csv")); // true',
    role: "Búsqueda al final: comprueba si el string termina con la subcadena hasta endPosition.",
    extremo: "SUFIJO DE STRING",
    accion: "VERIFICA FINAL",
    retorno: "boolean",
    muta: "NO",
    costo: "O(m)",
  },
  indexOf: {
    emoji: "📍",
    title: "indexOf()",
    desc: "retorna primer índice o -1",
    color: "#c084fc",
    code: 'console.log("hola-mundo".indexOf("mundo")); // 5',
    role: "Búsqueda con posición: devuelve el índice de la primera ocurrencia o -1 si no se encuentra.",
    extremo: "ÍNDICE EN STRING",
    accion: "LOCALIZA POSICIÓN",
    retorno: "number (>= 0 o -1)",
    muta: "NO",
    costo: "O(n * m)",
  },
};

function IncludesConceptMap() {
  const [selected, setSelected] = useState("includes");

  const positions = {
    includes: { x: 330, y: 170 },
    startsWith: { x: 40, y: 20 },
    endsWith: { x: 620, y: 20 },
    indexOf: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "includesConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sw", target: "startsWith", sh: "l", th: "b", label: "cualquier lugar vs inicio", color: "#38bdf8", animated: true },
    { id: "e-ew", target: "endsWith", sh: "r", th: "b", label: "cualquier lugar vs final", color: "#4ade80" },
    { id: "e-idx", target: "indexOf", sh: "b", th: "t", label: "boolean vs índice (-1)", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "includes",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "includes" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-includes") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-includes", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.includes() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringIncludesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔍</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.includes()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.includes()</code> es un método de cadenas de texto que determina si una subcadena (<code>searchString</code>) se encuentra dentro de otro <code>String</code>, comenzando la búsqueda en un índice opcional (<code>position</code>), devolviendo <code>true</code> o <code>false</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una comprobación booleana de contenencia: verifica si los caracteres de <code>searchString</code> aparecen en algún punto de la cadena a partir de <code>position</code>, distinguiendo entre mayúsculas y minúsculas.
        </p>
        <CodeBlock code={'const descripcion = "Teclado mecánico inalámbrico";\nconsole.log(descripcion.includes("mecánico")); // true\nconsole.log(descripcion.includes("MECÁNICO")); // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar de forma directa y legible si un texto, URL, correo o etiqueta contiene una palabra o fragmento.</li>
          <li>Filtrar búsquedas o registros por coincidencia de subcadena sin depender de <code>indexOf(x) !== -1</code>.</li>
          <li>Restringir la búsqueda a partir de un índice específico mediante el parámetro <code>position</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>includes()</code> normaliza <code>position</code> (por defecto <code>0</code>; si es negativo se ajusta a <code>0</code> y si supera <code>str.length</code> se acota a <code>str.length</code>). Si <code>searchString</code> es una expresión regular, lanza <code>TypeError</code>; en caso contrario se convierte a string y se busca desde <code>position</code>. Si existe, retorna <code>true</code>; si no, <code>false</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>searchString</code>: subcadena a buscar dentro del string (no puede ser una <code>RegExp</code>).</li>
              <li><code>position</code> <em>(opcional)</em>: índice desde donde se inicia la búsqueda. Por defecto <code>0</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code> (<code>true</code> o <code>false</code>)</p>
            <p className="param-note">
              Devuelve <code>true</code> si se encuentra la subcadena desde <code>position</code>; de lo contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Modificá <code>searchString</code> o <code>position</code> o probá los presets para ver dónde se busca y qué booleano retorna.
        </p>
        <IncludesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <IncludesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <IncludesMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Buscar una subcadena dentro de un texto</h4>
            <CodeBlock code={'const log = "[INFO] Conexión establecida con el servidor";\nconsole.log(log.includes("Conexión")); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Iniciar la búsqueda desde un índice position</h4>
            <CodeBlock code={'const clave = "abc_def_abc";\nconsole.log(clave.includes("abc", 4)); // true (aparece en el índice 8)'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar una RegExp o ignorar case-sensitivity</h4>
            <CodeBlock code={'// "Hola".includes(/ola/); → TypeError\nconsole.log("Hola".toLowerCase().includes("ola")); // true'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar una expresión regular (RegExp) como searchString</strong>
              <code>String.prototype.includes()</code> no acepta expresiones regulares y lanza <code>TypeError</code> si recibe una.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que distingue mayúsculas y minúsculas</strong>
              <code>"JavaScript".includes("java")</code> devuelve <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar el índice en vez de un booleano</strong>
              <code>includes()</code> devuelve <code>true</code> o <code>false</code>; si necesitás el índice numérico, usá <code>indexOf()</code>.
            </div>
          </div>
        </div>

        <IncludesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Filtros de búsqueda en listados:</strong> verificar si un título, código o descripción contiene el término ingresado por el usuario.</li>
          <li><Briefcase size={14} /> <strong>Validaciones rápidas de formato o contenido:</strong> comprobar presencia de caracteres o segmentos clave en cadenas de texto.</li>
          <li><Briefcase size={14} /> <strong>Búsquedas a partir de un offset:</strong> localizar apariciones posteriores a un índice dado usando <code>position</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <IncludesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>includes()</code> es como <strong>buscar una palabra dentro de un párrafo con Ctrl+F</strong>: no te dice en qué renglón está, solo te confirma si aparece o no.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/includes" target="_blank" rel="noreferrer">
              String.prototype.includes()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>String.prototype.includes ( searchString [ , position ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}