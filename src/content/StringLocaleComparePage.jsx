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
import "./StringLocaleComparePage.css";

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
function LocaleCompareFlowNode({ data }) {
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

function LocaleCompareConceptNode({ data }) {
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

const nodeTypes = { localeCompareFlow: LocaleCompareFlowNode, localeCompareConcept: LocaleCompareConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeLocaleCompare(refStr, cmpStr, locale, mode) {
  const options = {};
  if (mode === "base") options.sensitivity = "base";
  if (mode === "numeric") options.numeric = true;

  let rawResult = 0;
  let error = null;

  try {
    const locArg = locale === "default" ? undefined : locale;
    const optArg = Object.keys(options).length > 0 ? options : undefined;
    rawResult = optArg
      ? String(refStr).localeCompare(String(cmpStr), locArg, optArg)
      : locArg
        ? String(refStr).localeCompare(String(cmpStr), locArg)
        : String(refStr).localeCompare(String(cmpStr));
  } catch (err) {
    error = err.message;
  }

  const sign = error ? "error" : rawResult < 0 ? "neg" : rawResult > 0 ? "pos" : "zero";
  const relationText = error
    ? `Error: ${error}`
    : rawResult < 0
      ? `"${refStr}" va ANTES que "${cmpStr}" (valor negativo: ${rawResult})`
      : rawResult > 0
        ? `"${refStr}" va DESPUÉS de "${cmpStr}" (valor positivo: ${rawResult})`
        : `"${refStr}" y "${cmpStr}" son EQUIVALENTES en este criterio (0)`;

  return { rawResult, error, sign, relationText, options };
}

function StringLocaleCompareSimulator() {
  const [refStr, setRefStr] = useState("a");
  const [cmpStr, setCmpStr] = useState("b");
  const [locale, setLocale] = useState("es");
  const [mode, setMode] = useState("standard");

  const evalState = computeLocaleCompare(refStr, cmpStr, locale, mode);

  const applyPreset = (r, c, loc, m) => {
    setRefStr(r);
    setCmpStr(c);
    setLocale(loc);
    setMode(m);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${refStr === "a" && cmpStr === "b" && mode === "standard" ? "active" : ""}`}
            onClick={() => applyPreset("a", "b", "es", "standard")}
          >
            "a" vs "b" (negativo)
          </button>
          <button
            className={`fe-pill-btn ${refStr === "ä" && cmpStr === "z" && locale === "sv" ? "active" : ""}`}
            onClick={() => applyPreset("ä", "z", "sv", "standard")}
          >
            "ä" vs "z" en "sv" (positivo)
          </button>
          <button
            className={`fe-pill-btn ${refStr === "á" && cmpStr === "a" && mode === "base" ? "active" : ""}`}
            onClick={() => applyPreset("á", "a", "es", "base")}
          >
            "á" vs "a" sensitivity:"base" (0)
          </button>
          <button
            className={`fe-pill-btn ${refStr === "2" && cmpStr === "10" && mode === "numeric" ? "active" : ""}`}
            onClick={() => applyPreset("2", "10", "es", "numeric")}
          >
            "2" vs "10" numeric:true (negativo)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Locale: <code>{locale === "default" ? "predeterminado" : `"${locale}"`}</code> · Retorno: <code>{evalState.error ? "RangeError" : evalState.rawResult}</code>
          </div>

          <div className="lc-pair-row">
            <div className="lc-string-card highlight">
              <span className="lc-card-role">referenceStr (this)</span>
              <span className="lc-card-val">"{refStr}"</span>
            </div>
            <div className="lc-string-card">
              <span className="lc-card-role">compareString (arg 1)</span>
              <span className="lc-card-val">"{cmpStr}"</span>
            </div>
          </div>

          <div className="lc-controls-bar">
            <label className="muted" htmlFor="lc-ref"><code>referenceStr</code>:</label>
            <input
              id="lc-ref"
              type="text"
              className="lc-text-input"
              value={refStr}
              onChange={(e) => setRefStr(e.target.value)}
            />
            <label className="muted" htmlFor="lc-cmp"><code>compareString</code>:</label>
            <input
              id="lc-cmp"
              type="text"
              className="lc-text-input"
              value={cmpStr}
              onChange={(e) => setCmpStr(e.target.value)}
            />
            <label className="muted" htmlFor="lc-loc"><code>locales</code>:</label>
            <select
              id="lc-loc"
              className="sim-select"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
            >
              <option value="default">Por defecto (undefined)</option>
              <option value="es">"es"</option>
              <option value="en">"en"</option>
              <option value="de">"de"</option>
              <option value="sv">"sv"</option>
            </select>
            <label className="muted" htmlFor="lc-mode"><code>options</code>:</label>
            <select
              id="lc-mode"
              className="sim-select"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="standard">Estándar</option>
              <option value="base">{`{ sensitivity: "base" }`}</option>
              <option value="numeric">{`{ numeric: true }`}</option>
            </select>
          </div>

          <div className="fe-args-line">{evalState.relationText}</div>
        </div>

        <div className={`pop-return ${!evalState.error && evalState.rawResult !== 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Número retornado por localeCompare()</div>
          <div className="pop-return-value">
            {evalState.error ? "RangeError" : evalState.rawResult}
          </div>
          <div className="pop-return-type">
            Negativo = va antes · Positivo = va después · 0 = equivalentes (no dependas del número exacto, sino de su signo).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("a", "b", "es", "standard")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <motion.span key={String(evalState.rawResult)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.error ? "ERR" : evalState.rawResult}
          </motion.span>
          <span className="state-desc">Número de ordenación.</span>
        </div>
        <div className="state-card">
          <span className="state-label">locale</span>
          <span className="state-value">{locale === "default" ? "AUTO" : locale.toUpperCase()}</span>
          <span className="state-desc">Regla de idioma.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Solo compara strings.</span>
        </div>
        <div className="state-card">
          <span className="state-label">relación</span>
          <span
            className={`state-value state-badge ${
              evalState.sign === "neg" ? "lc-neg" : evalState.sign === "pos" ? "lc-pos" : "lc-zero"
            }`}
          >
            {evalState.sign === "neg" ? "⬅️ ANTES (< 0)" : evalState.sign === "pos" ? "➡️ DESPUÉS (> 0)" : "= EQUIVALENTE"}
          </span>
          <span className="state-desc">Posición relativa.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer cadena de referencia y objetivo", line: "// Compara referenceStr (this) frente a compareString" },
  { tag: "paso 2 · aplicar locales y options", line: "// Considera convenciones de idioma (locales) y opciones como sensitivity o numeric" },
  { tag: "paso 3 · determinar orden relativo", line: "// Antes → negativo (< 0), Después → positivo (> 0), Equivalente → 0" },
  { tag: "paso 4 · retornar número", line: "return comparisonNumber; // útil directo para Array.prototype.sort()" },
];

function StringLocaleCompareExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["lc1", "lc2", "lc3", "lc4"];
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
      id: "lc1", type: "localeCompareFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LEER CADENAS", title: "this vs compareString", desc: "Convierte compareString a string", color: "#38bdf8", state: stateOf("lc1") },
    },
    {
      id: "lc2", type: "localeCompareFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · APLICAR REGLAS", title: "locales y options", desc: "Idioma, sensibilidad, números", color: "#fb7185", state: stateOf("lc2") },
    },
    {
      id: "lc3", type: "localeCompareFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EVALUAR ORDEN", title: "< 0, > 0 o 0", desc: "Antes, después o equivalente", color: "#fbbf24", state: stateOf("lc3") },
    },
    {
      id: "lc4", type: "localeCompareFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO NÚMERO", title: "return number", desc: "Listo para .sort((a, b) => ...)", color: "#4ade80", state: stateOf("lc4") },
    },
  ];

  const edges = [
    ["lc1", "lc2", "cadenas a cotejar"],
    ["lc2", "lc3", "criterio cultural"],
    ["lc3", "lc4", "resultado numérico"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#fb7185" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.localeCompare()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera localeCompare()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · localeCompare() devuelve un número según el orden de configuración regional"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringLocaleCompareMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const expr = '"a".localeCompare("b")';
  const done = phase === "done";

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1000));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  const val = "a".localeCompare("b");

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Comparando…" : `Ejecutar ${expr}`}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 CADENAS INTACTAS</span>
            <span className="mut-side-title">comparación de lectura</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{expr}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">localeCompare()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔢 NÚMERO (< 0)" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">valor retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? String(val) : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && `⏸️ Presioná ▶ Ejecutar ${expr} para ver el resultado numérico.`}
        {phase === "running" && "⚙️ Comparando posición de ordenación..."}
        {phase === "done" && `✅ "a" va antes que "b", retornando el número negativo ${val} sin mutar ningún string.`}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("a".localeCompare("b") < 0);',
    question: "¿Qué evalúa `\"a\".localeCompare(\"b\") < 0`?",
    hint: "\"a\" aparece antes que \"b\", por lo que localeCompare() retorna un número negativo.",
    options: [
      { text: "true", correct: true, feedback: "✅ Como \"a\" va antes que \"b\", el retorno es negativo (< 0) → true." },
      { text: "false", correct: false, feedback: "❌ \"a\" va antes que \"b\", no después." },
      { text: "NaN", correct: false, feedback: "❌ < 0 evalúa a un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Evalúa a true." },
    ],
    explanation: "`\"a\".localeCompare(\"b\")` devuelve un número negativo, por lo que `< 0` es `true`.",
  },
  {
    code: 'console.log("a".localeCompare("a"));',
    question: "¿Qué devuelve `\"a\".localeCompare(\"a\")` al comparar dos cadenas equivalentes?",
    hint: "Cuando son equivalentes en el criterio de ordenación, devuelve 0.",
    options: [
      { text: "0", correct: true, feedback: "✅ Cadenas equivalentes devuelven 0." },
      { text: "true", correct: false, feedback: "❌ Devuelve el número 0, no el booleano true." },
      { text: "-1", correct: false, feedback: "❌ Ninguna va antes; son equivalentes (0)." },
      { text: "1", correct: false, feedback: "❌ Devuelven 0." },
    ],
    explanation: "`\"a\".localeCompare(\"a\")` devuelve `0`.",
  },
  {
    code: 'console.log("c".localeCompare("a") > 0);',
    question: "¿Qué evalúa `\"c\".localeCompare(\"a\") > 0`?",
    hint: "\"c\" aparece después que \"a\", por lo que devuelve un número positivo.",
    options: [
      { text: "true", correct: true, feedback: "✅ \"c\" va después que \"a\", por lo que el retorno es positivo (> 0) → true." },
      { text: "false", correct: false, feedback: "❌ \"c\" viene después de \"a\"." },
      { text: "0", correct: false, feedback: "❌ \"c\" y \"a\" no son equivalentes." },
      { text: "undefined", correct: false, feedback: "❌ Evalúa a true." },
    ],
    explanation: "`\"c\".localeCompare(\"a\")` devuelve un valor positivo, haciendo `> 0` verdadero (`true`).",
  },
  {
    code: 'console.log(typeof "a".localeCompare("b"));',
    question: "¿Qué tipo devuelve `typeof \"a\".localeCompare(\"b\")`?",
    hint: "Retorna un número (negativo, 0 o positivo).",
    options: [
      { text: '"number"', correct: true, feedback: "✅ El valor retornado es de tipo \"number\"." },
      { text: '"boolean"', correct: false, feedback: "❌ No devuelve un booleano; devuelve un número." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un número." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un número." },
    ],
    explanation: "`String.prototype.localeCompare()` siempre retorna un `number`.",
  },
  {
    code: 'console.log(["c", "a", "b"].sort((x, y) => x.localeCompare(y)));',
    question: "¿Qué devuelve `[\"c\", \"a\", \"b\"].sort((x, y) => x.localeCompare(y))`?",
    hint: "sort() usa el signo del número retornado por el comparador para ordenar.",
    options: [
      { text: '["a", "b", "c"]', correct: true, feedback: "✅ Ordena alfabéticamente el array como [\"a\", \"b\", \"c\"]." },
      { text: '["c", "b", "a"]', correct: false, feedback: "❌ El comparador x.localeCompare(y) ordena ascendente." },
      { text: "-1", correct: false, feedback: "❌ Array.prototype.sort() devuelve el array ordenado." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el array ordenado." },
    ],
    explanation: "Pasar `(x, y) => x.localeCompare(y)` a `.sort()` ordena el array en orden ascendente: `[\"a\", \"b\", \"c\"]`.",
  },
  {
    code: 'console.log("2".localeCompare("10", undefined, { numeric: true }) < 0);',
    question: "⚠️ Caso trampa: con `{ numeric: true }`, ¿cómo se compara `\"2\"` frente a `\"10\"`?",
    hint: "Con numeric: true, el número 2 va antes que 10 (a diferencia de la comparación puramente lexicográfica de strings).",
    options: [
      { text: "true", correct: true, feedback: "✅ Con numeric: true, 2 va antes que 10 → valor negativo (< 0) → true." },
      { text: "false", correct: false, feedback: "❌ Sin numeric: true \"2\" iría después de \"10\", pero con numeric: true 2 < 10." },
      { text: "NaN", correct: false, feedback: "❌ < 0 evalúa a un booleano." },
      { text: "RangeError", correct: false, feedback: "❌ numeric: true es una opción válida." },
    ],
    explanation: "La opción `{ numeric: true }` compara valores numéricos dentro de las cadenas, por lo que `\"2\"` va antes que `\"10\"` (`true`).",
  },
  {
    code: 'console.log("á".localeCompare("a", "es", { sensitivity: "base" }));',
    question: "¿Qué devuelve `\"á\".localeCompare(\"a\", \"es\", { sensitivity: \"base\" })`?",
    hint: "Con sensitivity: 'base', las letras base iguales (ignorando acentos/diacríticos y mayúsculas) son equivalentes → 0.",
    options: [
      { text: "0", correct: true, feedback: "✅ Con sensitivity: \"base\" se consideran equivalentes (0)." },
      { text: "1", correct: false, feedback: "❌ Con sensitivity: \"base\" no distingue el acento aquí y devuelve 0." },
      { text: "-1", correct: false, feedback: "❌ Devuelve 0." },
      { text: "true", correct: false, feedback: "❌ Devuelve el número 0." },
    ],
    explanation: "Con `{ sensitivity: \"base\" }`, `\"á\"` y `\"a\"` son equivalentes y retornan `0`.",
  },
  {
    code: 'console.log("ä".localeCompare("z", "sv") > 0);',
    question: "⚠️ Caso trampa: en sueco (`\"sv\"`), `\"ä\"` se ordena al final del alfabeto, después de `\"z\"`. ¿Qué evalúa `\"ä\".localeCompare(\"z\", \"sv\") > 0`?",
    hint: "En sueco, 'ä' va después de 'z', devolviendo un número positivo (> 0).",
    options: [
      { text: "true", correct: true, feedback: "✅ En sueco (\"sv\"), \"ä\" va después de \"z\" → valor positivo (> 0) → true." },
      { text: "false", correct: false, feedback: "❌ En sueco \"ä\" está después de \"z\", no antes." },
      { text: "0", correct: false, feedback: "❌ No son equivalentes en \"sv\"." },
      { text: "undefined", correct: false, feedback: "❌ Evalúa a true." },
    ],
    explanation: "Las reglas de ordenación dependen del `locales` indicado; en sueco (`\"sv\"`), `\"ä\"` va después de `\"z\"` (`true`).",
  },
  {
    code: 'console.log("a".localeCompare("a", "i"));',
    question: "⚠️ Caso trampa: se pasa una etiqueta de idioma inválida (`\"i\"`). ¿Qué ocurre?",
    hint: "Una etiqueta de locale ilegal lanza RangeError.",
    options: [
      { text: "RangeError", correct: true, feedback: "✅ Una etiqueta de idioma inválida lanza RangeError." },
      { text: "0", correct: false, feedback: "❌ Lanza RangeError ante etiquetas de idioma no válidas." },
      { text: "undefined", correct: false, feedback: "❌ Lanza una excepción RangeError." },
      { text: "false", correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "Pasar una etiqueta de `locales` inválida provoca una excepción `RangeError`.",
  },
  {
    code: 'console.log("a".localeCompare("a") === 0);',
    question: "¿Por qué se recomienda evaluar el signo (`< 0`, `> 0`, `=== 0`) en vez de asumir siempre `-1` o `1`?",
    hint: "La especificación exige número negativo, positivo o 0, pero el valor exacto (como -1 o -2) puede variar entre implementaciones.",
    options: [
      { text: "Porque la magnitud exacta del número puede variar según implementación/navegador", correct: true, feedback: "✅ Solo se garantiza el signo (negativo, positivo o 0), no el entero exacto." },
      { text: "Porque siempre devuelve un booleano en navegadores modernos", correct: false, feedback: "❌ Siempre devuelve un número." },
      { text: "Porque muta la primera cadena si son iguales", correct: false, feedback: "❌ Nunca muta cadenas." },
      { text: "Porque 0 indica un error de comparación", correct: false, feedback: "❌ 0 indica que son equivalentes." },
    ],
    explanation: "El estándar garantiza un número negativo, positivo o `0`, pero no fija un valor exacto como `-1` o `1`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.localeCompare(): signos, locales, options (numeric, sensitivity), .sort() y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que localeCompare() devuelve un número negativo, positivo o 0 según el orden relativo de las cadenas." };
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

function StringLocaleCompareChallenge() {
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
  localeCompare: {
    emoji: "⚖️",
    title: "localeCompare()",
    desc: "compara dos cadenas devolviendo negativo, positivo o 0 según orden regional",
    color: "#fb7185",
    code: 'console.log("a".localeCompare("b")); // negativo (< 0)\nconsole.log(["c", "a", "b"].sort((x, y) => x.localeCompare(y)));',
    role: "Centro de esta página: devuelve un número negativo si la cadena de referencia va antes que compareString, positivo si va después, o 0 si son equivalentes, respetando locales y opciones.",
    extremo: "ORDENACIÓN REGIONAL",
    accion: "COMPARA ORDEN DE CADENAS",
    retorno: "number (< 0, > 0 o 0)",
    muta: "NO",
    costo: "O(n)",
  },
  normalize: {
    emoji: "✨",
    title: "normalize()",
    desc: "unifica representaciones Unicode equivalentes (NFC, NFD, NFKC, NFKD)",
    color: "#c084fc",
    code: 'console.log("e\\u0301".normalize("NFC") === "\\u00E9"); // true',
    role: "Forma Unicode: normalize() transforma representaciones equivalentes a una forma canónica o de compatibilidad, mientras localeCompare() evalúa orden según reglas de idioma.",
    extremo: "NORMALIZACIÓN UNICODE",
    accion: "COMPONE / DESCOMPONE",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  toLocaleLowerCase: {
    emoji: "🔡",
    title: "toLocaleLowerCase()",
    desc: "convierte a minúsculas según las reglas de configuración regional",
    color: "#38bdf8",
    code: 'console.log("HOLA".toLocaleLowerCase("es")); // "hola"',
    role: "Conversión sensible a locale: toLocaleLowerCase() adapta el cambio de caja a convenciones culturales, similar en espíritu a localeCompare() para ordenación.",
    extremo: "CAJA SEGÚN LOCALE",
    accion: "MINÚSCULAS REGIONALES",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "lee el punto de código Unicode en una posición del string",
    color: "#fbbf24",
    code: 'console.log("a".codePointAt(0)); // 97',
    role: "Valor numérico Unicode: codePointAt() entrega el code point en una posición, a diferencia de localeCompare() que compara orden cultural entre cadenas.",
    extremo: "LECTURA DE CODE POINT",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO",
    costo: "O(1)",
  },
};

function StringLocaleCompareConceptMap() {
  const [selected, setSelected] = useState("localeCompare");

  const positions = {
    localeCompare: { x: 330, y: 170 },
    normalize: { x: 40, y: 20 },
    toLocaleLowerCase: { x: 620, y: 20 },
    codePointAt: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "localeCompareConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-norm", target: "normalize", sh: "l", th: "b", label: "orden regional vs forma Unicode", color: "#c084fc", animated: true },
    { id: "e-tllc", target: "toLocaleLowerCase", sh: "r", th: "b", label: "ordenar vs caja según locale", color: "#38bdf8" },
    { id: "e-cpa", target: "codePointAt", sh: "b", th: "t", label: "orden cultural vs code point", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "localeCompare",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "localeCompare" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-localecompare") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-localecompare", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.localeCompare() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringLocaleComparePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⚖️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.localeCompare()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.localeCompare()</code> es un método de cadenas de texto que devuelve un número que indica si la cadena de referencia aparece antes, después o es equivalente a otra cadena en orden de clasificación, según las convenciones de configuración regional.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de comparación orientado al ordenamiento alfabético o cultural: devuelve un valor negativo si la cadena de referencia va antes, un valor positivo si va después, o <code>0</code> si son equivalentes, permitiendo personalizar idioma (<code>locales</code>) y criterios como sensibilidad o orden numérico (<code>options</code>).
        </p>
        <CodeBlock code={'console.log("a".localeCompare("b") < 0); // true\nconsole.log("a".localeCompare("a") === 0); // true'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Ordenar arrays de texto con <code>Array.prototype.sort()</code> respetando reglas de idioma o tildes.</li>
          <li>Comparar cadenas ignorando acentos/mayúsculas usando opciones como <code>sensitivity</code>.</li>
          <li>Ordenar cadenas que contienen números en orden natural mediante <code>numeric: true</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>str.localeCompare(compareString, locales, options)</code> compara <code>str</code> frente a <code>compareString</code> (convertido a string) aplicando las reglas de <code>locales</code> y <code>options</code>. Retorna un número negativo si <code>str</code> va antes, positivo si va después, o <code>0</code> si son equivalentes; no muta ninguna cadena.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>compareString</code>: cadena con la que se compara la cadena de referencia.</li>
              <li><code>locales</code> (opcional): etiqueta o lista de etiquetas de idioma BCP 47.</li>
              <li><code>options</code> (opcional): objeto de configuración (como <code>sensitivity</code> o <code>numeric</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Number</code> (negativo, positivo o <code>0</code>)</p>
            <p className="param-note">
              Negativo si va antes, positivo si va después y <code>0</code> si son equivalentes; el valor exacto puede variar según implementación.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de comparación regional + Simulador de estado</h3>
        <p className="muted">
          Probá comparar dos cadenas cambiando <code>locales</code> (<code>"es"</code>, <code>"sv"</code>, <code>"de"</code>, <code>"en"</code>) y <code>options</code> (<code>sensitivity: "base"</code> o <code>numeric: true</code>).
        </p>
        <StringLocaleCompareSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringLocaleCompareExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringLocaleCompareMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Ordenar un array con localeCompare()</h4>
            <CodeBlock code={'console.log(["c", "a", "b"].sort((x, y) => x.localeCompare(y))); // ["a", "b", "c"]'} />
          </div>
          <div className="example-item">
            <h4>2. Ordenamiento numérico en strings</h4>
            <CodeBlock code={'console.log("2".localeCompare("10", undefined, { numeric: true }) < 0); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: depender de un número exacto (-1 o 1) en vez del signo</h4>
            <CodeBlock code={'// Evaluá siempre < 0, > 0 o === 0 en lugar de asumir -1 o 1 exactos'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que siempre devuelve -1 o 1 exactos</strong>
              La especificación exige un número negativo o positivo (y <code>0</code> si son equivalentes), pero la magnitud exacta puede variar entre entornos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Omitir locales cuando el orden depende del idioma</strong>
              El orden de letras acentuadas o especiales puede cambiar según el idioma configurado.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar {`{ numeric: true }`} al ordenar números como texto</strong>
              Sin <code>numeric: true</code>, cadenas numéricas se comparan de forma lexicográfica en lugar de numérica.
            </div>
          </div>
        </div>

        <StringLocaleCompareChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Listados y tablas ordenables:</strong> ordenar nombres, categorías o etiquetas respetando reglas de idioma.</li>
          <li><Briefcase size={14} /> <strong>Búsquedas y filtros flexibles:</strong> comparar cadenas con opciones de sensibilidad adecuada.</li>
          <li><Briefcase size={14} /> <strong>Códigos o etiquetas con números:</strong> ordenar valores textuales numéricos con <code>numeric: true</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringLocaleCompareConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>localeCompare()</code> es como <strong>consultar la regla alfabética de un idioma concreto para decidir si una palabra va antes, después o empatada con otra</strong>, entregando un número que resume esa posición.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare" target="_blank" rel="noreferrer">
              String.prototype.localeCompare()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize" target="_blank" rel="noreferrer">
              String.prototype.normalize()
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