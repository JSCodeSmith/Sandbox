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
import "./StringNormalizePage.css";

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
function NormalizeFlowNode({ data }) {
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

function NormalizeConceptNode({ data }) {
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

const nodeTypes = { normalizeFlow: NormalizeFlowNode, normalizeConcept: NormalizeConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function decodeEscapes(raw) {
  return String(raw ?? "").replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );
}

function computeNormalize(rawStr, form) {
  const str = decodeEscapes(rawStr);
  const chosenForm = form || "NFC";
  let result = "";
  let error = null;

  try {
    result = form === undefined ? str.normalize() : str.normalize(chosenForm);
  } catch (err) {
    error = err.message;
  }

  const cps = !error
    ? [...result].map((ch) => `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`)
    : [];

  return { str, chosenForm, result, error, cps };
}

function StringNormalizeSimulator() {
  const [rawInput, setRawInput] = useState("e\\u0301");
  const [form, setForm] = useState("NFC");

  const evalState = computeNormalize(rawInput, form);

  const applyPreset = (val, nextForm = "NFC") => {
    setRawInput(val);
    setForm(nextForm);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${rawInput === "e\\u0301" && form === "NFC" ? "active" : ""}`}
            onClick={() => applyPreset("e\\u0301", "NFC")}
          >
            "e\u0301" → NFC ("é")
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "\\u00E9" && form === "NFD" ? "active" : ""}`}
            onClick={() => applyPreset("\\u00E9", "NFD")}
          >
            "\u00E9" → NFD (e + \u0301)
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "\\uFB01" && form === "NFKC" ? "active" : ""}`}
            onClick={() => applyPreset("\\uFB01", "NFKC")}
          >
            Ligadura "ﬁ" → NFKC ("fi")
          </button>
          <button
            className={`fe-pill-btn ${form === "INVALID" ? "active" : ""}`}
            onClick={() => applyPreset("hola", "INVALID")}
          >
            Forma inválida → RangeError
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Forma: <code>{evalState.chosenForm}</code> · Code points resultantes: <code>{evalState.cps.length}</code>
          </div>

          <div className="norm-units-row">
            {evalState.error ? (
              <span className="muted">RangeError: forma de normalización no soportada.</span>
            ) : [...evalState.result].length > 0 ? (
              [...evalState.result].map((ch, idx) => {
                const cpHex = `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
                return (
                  <div key={idx} className="norm-unit-cell active">
                    <span className="fe-step-badge">{cpHex}</span>
                    <span className="norm-unit-idx">c{idx}</span>
                    <span className="norm-unit-val">{ch === " " ? "␣" : ch}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="norm-controls-bar">
            <label className="muted" htmlFor="norm-str"><code>str</code>:</label>
            <input
              id="norm-str"
              type="text"
              className="norm-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />
            <label className="muted" htmlFor="norm-form"><code>form</code>:</label>
            <select
              id="norm-form"
              className="sim-select"
              value={form}
              onChange={(e) => setForm(e.target.value)}
            >
              <option value="NFC">"NFC" (por defecto)</option>
              <option value="NFD">"NFD"</option>
              <option value="NFKC">"NFKC"</option>
              <option value="NFKD">"NFKD"</option>
              <option value="INVALID">"INVALID" (RangeError)</option>
            </select>
          </div>

          <div className="fe-args-line">
            {evalState.error
              ? `RangeError: ${evalState.error}`
              : `Normalizado con "${evalState.chosenForm}" → "${evalState.result}" (${evalState.cps.join(", ") || "vacío"}). No muta el string original.`}
          </div>
        </div>

        <div className={`pop-return ${!evalState.error && evalState.result.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 String normalizado retornado por normalize()</div>
          <div className="pop-return-value">
            {evalState.error ? "RangeError" : `"${evalState.result}"`}
          </div>
          <div className="pop-return-type">
            {evalState.error
              ? 'Lanza RangeError si "form" no es una forma Unicode válida ("NFC", "NFD", "NFKC", "NFKD").'
              : "Retorna una nueva cadena normalizada según el estándar Unicode sin mutar la original."}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("e\\u0301", "NFC")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">forma</span>
          <motion.span key={evalState.chosenForm} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.chosenForm}
          </motion.span>
          <span className="state-desc">Forma Unicode aplicada.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{evalState.error ? "—" : evalState.result.length}</span>
          <span className="state-desc">Unidades del resultado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Retorna nuevo string.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.error ? "norm-err" : "norm-ok"}`}>
            {evalState.error ? "⚠️ RANGE ERROR" : "✨ NORMALIZED"}
          </span>
          <span className="state-desc">{evalState.error ? "Forma inválida." : "Unicode normalizado."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer forma (form)", line: '// Toma "form" ("NFC" por defecto, o "NFD", "NFKC", "NFKD")' },
  { tag: "paso 2 · validar forma", line: "// Si form no es una forma Unicode válida, lanza RangeError" },
  { tag: "paso 3 · aplicar normalización", line: "// Compone o descompone caracteres según equivalencia canónica o de compatibilidad" },
  { tag: "paso 4 · retornar nuevo string", line: "return normalizedStr; // string original permanece intacto" },
];

function StringNormalizeExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["nm1", "nm2", "nm3", "nm4"];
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
      id: "nm1", type: "normalizeFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LEER PARÁMETRO", title: "form (default 'NFC')", desc: "NFC, NFD, NFKC o NFKD", color: "#38bdf8", state: stateOf("nm1") },
    },
    {
      id: "nm2", type: "normalizeFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDAR FORMA", title: "Verificar nombre Unicode", desc: "Inválido → RangeError", color: "#fbbf24", state: stateOf("nm2") },
    },
    {
      id: "nm3", type: "normalizeFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · TRANSFORMAR", title: "Componer / descomponer", desc: "Aplica reglas Unicode", color: "#c084fc", state: stateOf("nm3") },
    },
    {
      id: "nm4", type: "normalizeFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO STRING", title: "return normalizedStr", desc: "Nuevo string inmutable", color: "#4ade80", state: stateOf("nm4") },
    },
  ];

  const edges = [
    ["nm1", "nm2", "forma elegida"],
    ["nm2", "nm3", "forma válida"],
    ["nm3", "nm4", "cadena normalizada"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#c084fc" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.normalize()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera normalize()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · normalize() retorna un nuevo string normalizado"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringNormalizeMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "e\\u0301";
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
          <Play size={14} /> {phase === "running" ? "Normalizando…" : 'Ejecutar ("e\\u0301").normalize("NFC")'}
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
          <span className="mut-arrow-label">normalize("NFC")</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"é"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar ("e\\u0301").normalize("NFC") para ver la normalización.'}
        {phase === "running" && "⚙️ Componiendo caracteres según forma NFC..."}
        {phase === "done" && '✅ El string original sigue intacto y normalize("NFC") devolvió "é".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("e\\u0301".normalize("NFC") === "\\u00E9");',
    question: "¿Qué evalúa `\"e\\u0301\".normalize(\"NFC\") === \"\\u00E9\"`?",
    hint: "NFC compone 'e' + tilde combinada '\\u0301' en el carácter precompuesto '\\u00E9' ('é').",
    options: [
      { text: "true", correct: true, feedback: "✅ Ambas representaciones equivalen a \"é\" tras normalizar a NFC." },
      { text: "false", correct: false, feedback: "❌ En NFC se unifican en \"é\" (\\u00E9)." },
      { text: "RangeError", correct: false, feedback: "❌ \"NFC\" es una forma de normalización válida." },
      { text: "undefined", correct: false, feedback: "❌ === devuelve un booleano." },
    ],
    explanation: "`\"e\\u0301\".normalize(\"NFC\")` produce `\"é\"` (`\\u00E9`), por lo que la igualdad estricta es `true`.",
  },
  {
    code: 'console.log("e\\u0301".normalize().length);',
    question: "⚠️ Caso trampa: `normalize()` sin argumentos usa `\"NFC\"` por defecto. ¿Cuál es la longitud de `\"e\\u0301\".normalize()`?",
    hint: "En NFC, 'e' + '\\u0301' se compone en un solo carácter ('é') de longitud 1.",
    options: [
      { text: "1", correct: true, feedback: "✅ Por defecto usa \"NFC\" y compone \"e\\u0301\" en \"é\" (longitud 1)." },
      { text: "2", correct: false, feedback: "❌ \"e\\u0301\" tiene longitud 2 antes de normalizar, pero \"é\" en NFC tiene longitud 1." },
      { text: "0", correct: false, feedback: "❌ Tiene 1 carácter." },
      { text: "3", correct: false, feedback: "❌ Tiene longitud 1." },
    ],
    explanation: "`normalize()` sin argumentos equivale a `normalize(\"NFC\")`, componiendo `\"e\\u0301\"` en `\"é\"` de longitud `1`.",
  },
  {
    code: 'console.log("\\u00E9".normalize("NFD").length);',
    question: "¿Cuál es la longitud de `\"\\u00E9\".normalize(\"NFD\")`?",
    hint: "NFD descompone 'é' en dos unidades: 'e' seguida del acento combinante '\\u0301'.",
    options: [
      { text: "2", correct: true, feedback: "✅ En NFD se separa en 2 unidades: \"e\" y \"\\u0301\"." },
      { text: "1", correct: false, feedback: "❌ NFD descompone en 2 unidades de código." },
      { text: "3", correct: false, feedback: "❌ Son 2 unidades." },
      { text: "0", correct: false, feedback: "❌ Tiene 2 unidades." },
    ],
    explanation: "La descomposición canónica `NFD` separa `\"é\"` en `\"e\"` + `\"\\u0301\"`, resultando en longitud `2`.",
  },
  {
    code: 'console.log("hola".normalize("INVALID"));',
    question: "⚠️ Caso trampa: se pasa una forma desconocida (`\"INVALID\"`). ¿Qué ocurre?",
    hint: "Solo se aceptan \"NFC\", \"NFD\", \"NFKC\" y \"NFKD\"; cualquier otra lanza RangeError.",
    options: [
      { text: "RangeError", correct: true, feedback: "✅ Una forma de normalización no soportada lanza RangeError." },
      { text: '"hola"', correct: false, feedback: "❌ No ignora la forma inválida; lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza una excepción RangeError." },
      { text: '""', correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "`String.prototype.normalize()` lanza `RangeError` si `form` no es una forma de normalización válida.",
  },
  {
    code: 'let s = "e\\u0301";\ns.normalize("NFC");\nconsole.log(s.length);',
    question: "¿Qué imprime `console.log(s.length)` tras llamar a `s.normalize(\"NFC\")` sin reasignar?",
    hint: "Los strings en JavaScript son inmutables; s conserva su valor original.",
    options: [
      { text: "2", correct: true, feedback: "✅ s no muta y sigue teniendo longitud 2 (\"e\" y \"\\u0301\")." },
      { text: "1", correct: false, feedback: "❌ normalize() devuelve un nuevo string; no muta s." },
      { text: "0", correct: false, feedback: "❌ s conserva sus 2 unidades." },
      { text: "undefined", correct: false, feedback: "❌ s.length es un número (2)." },
    ],
    explanation: "`normalize()` no muta el string original; `s` sigue teniendo longitud `2`.",
  },
  {
    code: 'console.log(typeof "abc".normalize());',
    question: "¿Qué tipo devuelve `typeof \"abc\".normalize()`?",
    hint: "Siempre retorna un string.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado siempre es de tipo \"string\"." },
      { text: '"boolean"', correct: false, feedback: "❌ No devuelve un booleano; devuelve un string." },
      { text: '"object"', correct: false, feedback: "❌ Es primitivo tipo string." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`String.prototype.normalize()` retorna un `string`.",
  },
  {
    code: 'console.log("\\uFB01".normalize("NFKC") === "fi");',
    question: "¿Qué evalúa `\"\\uFB01\".normalize(\"NFKC\") === \"fi\"`?",
    hint: "NFKC aplica normalización de compatibilidad, convirtiendo la ligadura tipográfica 'ﬁ' (\\uFB01) en \"fi\".",
    options: [
      { text: "true", correct: true, feedback: "✅ NFKC descompone por compatibilidad la ligadura \"ﬁ\" en \"fi\" → true." },
      { text: "false", correct: false, feedback: "❌ NFKC sí unifica caracteres de compatibilidad como \"ﬁ\" a \"fi\"." },
      { text: "RangeError", correct: false, feedback: "❌ \"NFKC\" es una forma válida." },
      { text: "NaN", correct: false, feedback: "❌ === devuelve un booleano." },
    ],
    explanation: "La forma de compatibilidad `NFKC` convierte la ligadura `\\uFB01` (`\"ﬁ\"`) en `\"fi\"`, haciendo que la comparación sea `true`.",
  },
  {
    code: 'console.log("".normalize("NFD"));',
    question: "¿Qué devuelve `\"\".normalize(\"NFD\")` sobre una cadena vacía?",
    hint: "Una cadena vacía normalizada sigue siendo \"\".",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sobre \"\" devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "RangeError", correct: false, feedback: "❌ \"NFD\" es válido y sobre \"\" retorna \"\"." },
      { text: "null", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "`\"\".normalize(\"NFD\")` devuelve `\"\"`.",
  },
  {
    code: 'console.log("🚀".normalize("NFC") === "🚀");',
    question: "¿Qué evalúa `\"🚀\".normalize(\"NFC\") === \"🚀\"`?",
    hint: "\"🚀\" ya es un carácter compuesto/estable; normalizarlo a NFC conserva \"🚀\".",
    options: [
      { text: "true", correct: true, feedback: "✅ \"🚀\".normalize(\"NFC\") devuelve \"🚀\", por lo que es true." },
      { text: "false", correct: false, feedback: "❌ Son iguales." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
      { text: "undefined", correct: false, feedback: "❌ Evalúa a true." },
    ],
    explanation: "`\"🚀\".normalize(\"NFC\")` es igual a `\"🚀\"` (`true`).",
  },
  {
    code: 'console.log(["NFC", "NFD", "NFKC", "NFKD"].length);',
    question: "¿Cuántas formas de normalización Unicode estándar acepta `String.prototype.normalize()`?",
    hint: "Son 4 formas: NFC, NFD, NFKC y NFKD.",
    options: [
      { text: "4", correct: true, feedback: "✅ Son 4 formas: \"NFC\", \"NFD\", \"NFKC\" y \"NFKD\"." },
      { text: "2", correct: false, feedback: "❌ Existen 2 canónicas (NFC, NFD) y 2 de compatibilidad (NFKC, NFKD) = 4." },
      { text: "3", correct: false, feedback: "❌ Son 4 formas." },
      { text: "1", correct: false, feedback: "❌ Son 4 formas." },
    ],
    explanation: "`normalize()` acepta las 4 formas Unicode: `\"NFC\"` (por defecto), `\"NFD\"`, `\"NFKC\"` y `\"NFKD\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.normalize(): NFC, NFD, NFKC, NFKD, inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que normalize() devuelve un nuevo string normalizado según NFC (por defecto), NFD, NFKC o NFKD." };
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

function StringNormalizeChallenge() {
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
  normalize: {
    emoji: "✨",
    title: "normalize()",
    desc: "devuelve una forma normalizada Unicode del string (NFC por defecto)",
    color: "#c084fc",
    code: 'console.log("e\\u0301".normalize("NFC") === "\\u00E9"); // true',
    role: "Centro de esta página: devuelve una nueva cadena normalizada según NFC (por defecto), NFD, NFKC o NFKD, sin mutar el string original.",
    extremo: "NORMALIZACIÓN UNICODE",
    accion: "COMPONE / DESCOMPONE",
    retorno: "string (o RangeError)",
    muta: "NO (retorna nuevo string)",
    costo: "O(n)",
  },
  isWellFormed: {
    emoji: "✅",
    title: "isWellFormed()",
    desc: "verifica si el string no contiene surrogates sueltos",
    color: "#4ade80",
    code: 'console.log("Hola".isWellFormed()); // true',
    role: "Formato UTF-16: isWellFormed() comprueba si hay lone surrogates; normalize() unifica representaciones Unicode equivalentes.",
    extremo: "VALIDACIÓN UTF-16",
    accion: "DETECTA LONE SURROGATES",
    retorno: "boolean",
    muta: "NO",
    costo: "O(n)",
  },
  toWellFormed: {
    emoji: "🛠️",
    title: "toWellFormed()",
    desc: "reemplaza surrogates sueltos por U+FFFD en un nuevo string",
    color: "#38bdf8",
    code: 'console.log("ab\\uD800".toWellFormed()); // "ab"',
    role: "Saneamiento UTF-16: toWellFormed() sustituye surrogates sueltos por U+FFFD, mientras normalize() aplica equivalencias de composición/descomposición.",
    extremo: "REPARACIÓN UTF-16",
    accion: "REEMPLAZA POR U+FFFD",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "lee el punto de código Unicode en una posición del string",
    color: "#fbbf24",
    code: 'console.log("é".codePointAt(0)); // 233',
    role: "Inspección de code points: codePointAt() permite ver los puntos de código numéricos antes y después de normalizar.",
    extremo: "LECTURA DE CODE POINT",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO",
    costo: "O(1)",
  },
};

function StringNormalizeConceptMap() {
  const [selected, setSelected] = useState("normalize");

  const positions = {
    normalize: { x: 330, y: 170 },
    isWellFormed: { x: 40, y: 20 },
    toWellFormed: { x: 620, y: 20 },
    codePointAt: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "normalizeConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-iwf", target: "isWellFormed", sh: "l", th: "b", label: "equivalencia vs lone surrogates", color: "#4ade80", animated: true },
    { id: "e-twf", target: "toWellFormed", sh: "r", th: "b", label: "formas Unicode vs reemplazo U+FFFD", color: "#38bdf8" },
    { id: "e-cpa", target: "codePointAt", sh: "b", th: "t", label: "normalizar vs leer code point", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "normalize",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "normalize" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-normalize") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-normalize", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.normalize() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringNormalizePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✨</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.normalize()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.normalize()</code> es un método de cadenas de texto que devuelve la forma de normalización Unicode de la cadena según la forma especificada (<code>"NFC"</code> por defecto), sin modificar el string original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          En Unicode, un mismo carácter o texto puede representarse de distintas maneras (por ejemplo, una letra acentuada precompuesta o una letra base seguida de un acento combinante). <code>normalize()</code> unifica esa representación según las formas estándar <code>NFC</code>, <code>NFD</code>, <code>NFKC</code> o <code>NFKD</code>.
        </p>
        <CodeBlock code={'console.log("e\\u0301".normalize("NFC") === "\\u00E9"); // true\nconsole.log("\\u00E9".normalize("NFD") === "e\\u0301"); // true'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comparar o buscar cadenas con acentos o diacríticos que llegan con distintas codificaciones Unicode.</li>
          <li>Normalizar texto antes de validaciones, indexado, ordenamiento o almacenamiento consistente.</li>
          <li>Convertir formas de compatibilidad (como ligaduras o variantes tipográficas) usando <code>NFKC</code> o <code>NFKD</code> cuando corresponde.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>str.normalize(form)</code> recibe opcionalmente el parámetro <code>form</code> (por defecto <code>"NFC"</code>), que debe ser uno de <code>"NFC"</code>, <code>"NFD"</code>, <code>"NFKC"</code> o <code>"NFKD"</code>. Si <code>form</code> no es una forma de normalización válida, lanza un <code>RangeError</code>; en caso contrario, devuelve un nuevo <code>String</code> normalizado sin mutar <code>str</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>form</code> (opcional): <code>"NFC"</code> (predeterminado), <code>"NFD"</code>, <code>"NFKC"</code> o <code>"NFKD"</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (o lanza <code>RangeError</code>)</p>
            <p className="param-note">
              Devuelve una nueva cadena normalizada sin mutar el string original; lanza <code>RangeError</code> si <code>form</code> es inválido.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de normalización Unicode + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas como <code>e\u0301</code> o <code>\u00E9</code> con <code>NFC</code>, <code>NFD</code>, <code>NFKC</code> o <code>NFKD</code> para ver cómo cambian sus puntos de código y su longitud.
        </p>
        <StringNormalizeSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringNormalizeExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringNormalizeMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Composición canónica por defecto (NFC)</h4>
            <CodeBlock code={'console.log("e\\u0301".normalize("NFC") === "\\u00E9"); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Descomposición canónica (NFD)</h4>
            <CodeBlock code={'console.log("\\u00E9".normalize("NFD").length); // 2'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar una forma de normalización inválida</h4>
            <CodeBlock code={'// "hola".normalize("INVALID") → lanza RangeError'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Comparar strings acentuados con === sin normalizar</strong>
              Dos cadenas visualmente iguales (como <code>"e\u0301"</code> y <code>"\u00E9"</code>) pueden tener distinta secuencia de unidades si no se normalizan antes.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que normalize() no muta el string original</strong>
              Siempre devuelve una cadena nueva; si no guardás o usás el retorno, el string original no cambia.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un nombre de forma inexistente</strong>
              Cualquier valor distinto de <code>"NFC"</code>, <code>"NFD"</code>, <code>"NFKC"</code> o <code>"NFKD"</code> dispara <code>RangeError</code>.
            </div>
          </div>
        </div>

        <StringNormalizeChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Búsquedas y comparaciones de texto:</strong> unificar entradas de usuario con acentos antes de comparar o filtrar.</li>
          <li><Briefcase size={14} /> <strong>Consistencia en bases de datos y APIs:</strong> normalizar cadenas en <code>NFC</code> antes de guardarlas o enviarlas.</li>
          <li><Briefcase size={14} /> <strong>Tratamiento de caracteres especiales:</strong> aplicar <code>NFKC</code>/<code>NFKD</code> cuando se requiere equivalencia de compatibilidad.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringNormalizeConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>normalize()</code> es como <strong>poner todas las fichas de un mismo texto bajo una misma regla de armado</strong> (juntar letra y tilde en una sola ficha con <code>NFC</code> o separarlas en dos con <code>NFD</code>) para poder compararlas sin sorpresas.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize" target="_blank" rel="noreferrer">
              String.prototype.normalize()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed" target="_blank" rel="noreferrer">
              String.prototype.isWellFormed()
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