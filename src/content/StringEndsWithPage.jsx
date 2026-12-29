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
import "./StringEndsWithPage.css";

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
function EndsWithFlowNode({ data }) {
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

function EndsWithConceptNode({ data }) {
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

const nodeTypes = { endsWithFlow: EndsWithFlowNode, endsWithConcept: EndsWithConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "backup_2026.sql";

function computeEndsWith(source, searchStr, endPosRaw) {
  const len = source.length;
  const rawEnd =
    endPosRaw === "" || endPosRaw === undefined ? len : Math.trunc(Number(endPosRaw) || 0);
  const endPos = Math.min(Math.max(rawEnd, 0), len);
  const sub = String(searchStr);

  if (sub.length === 0) {
    return {
      endPos,
      startCompare: endPos,
      result: true,
      matchedIndices: new Set(),
      mismatchIndex: -1,
      reason: `searchString es "" (longitud 0): siempre devuelve true dentro del límite endPosition (${endPos}).`,
    };
  }

  const startCompare = endPos - sub.length;
  if (startCompare < 0) {
    return {
      endPos,
      startCompare,
      result: false,
      matchedIndices: new Set(),
      mismatchIndex: -1,
      reason: `El rango considerado termina en ${endPos} (${endPos} caracteres disponibles), pero "${sub}" requiere ${sub.length}.`,
    };
  }

  const matched = new Set();
  for (let i = 0; i < sub.length; i++) {
    const idx = startCompare + i;
    if (source[idx] === sub[i]) {
      matched.add(idx);
    } else {
      return {
        endPos,
        startCompare,
        result: false,
        matchedIndices: matched,
        mismatchIndex: idx,
        reason: `Diferencia en índice ${idx}: esperado "${sub[i]}", encontrado "${source[idx]}" (sensible a mayúsculas/minúsculas).`,
      };
    }
  }

  return {
    endPos,
    startCompare,
    result: true,
    matchedIndices: matched,
    mismatchIndex: -1,
    reason: `Coincidencia exacta de "${sub}" terminando en la posición ${endPos} (índices ${startCompare}..${endPos - 1}).`,
  };
}

function EndsWithSimulator() {
  const [searchInput, setSearchInput] = useState(".sql");
  const [endPosInput, setEndPosInput] = useState(String(SOURCE_STR.length));

  const evalState = computeEndsWith(SOURCE_STR, searchInput, endPosInput);

  const applyPreset = (s, e) => {
    setSearchInput(s);
    setEndPosInput(e);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${searchInput === ".sql" && endPosInput === String(SOURCE_STR.length) ? "active" : ""}`}
            onClick={() => applyPreset(".sql", String(SOURCE_STR.length))}
          >
            endsWith(".sql") → true
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "2026" && endPosInput === "11" ? "active" : ""}`}
            onClick={() => applyPreset("2026", "11")}
          >
            endsWith("2026", 11) → true
          </button>
          <button
            className={`fe-pill-btn ${searchInput === ".SQL" && endPosInput === String(SOURCE_STR.length) ? "active" : ""}`}
            onClick={() => applyPreset(".SQL", String(SOURCE_STR.length))}
          >
            endsWith(".SQL") → false (case)
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "" && endPosInput === String(SOURCE_STR.length) ? "active" : ""}`}
            onClick={() => applyPreset("", String(SOURCE_STR.length))}
          >
            endsWith("") → true
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · <code>endPosition</code> efectiva: <code>{evalState.endPos}</code>
          </div>

          <div className="ew-chars-row">
            {SOURCE_STR.split("").map((ch, idx) => {
              const isMatched = evalState.matchedIndices.has(idx);
              const isMismatch = evalState.mismatchIndex === idx;
              const isExcluded = idx >= evalState.endPos;
              const isBoundary = idx === evalState.endPos - 1 && evalState.endPos > 0;
              return (
                <div
                  key={idx}
                  className={`ew-char-cell ${isMatched ? "matched" : ""} ${isMismatch ? "mismatch" : ""} ${isExcluded ? "excluded" : ""}`}
                >
                  {isBoundary && <span className="fe-step-badge">fin={evalState.endPos}</span>}
                  <span className="ew-char-idx">{idx}</span>
                  <span className="ew-char-val">{ch}</span>
                </div>
              );
            })}
          </div>

          <div className="ew-controls-bar">
            <label className="muted" htmlFor="ew-search"><code>searchString</code>:</label>
            <input
              id="ew-search"
              type="text"
              className="ew-text-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <label className="muted" htmlFor="ew-endpos"><code>endPosition</code> (opcional):</label>
            <input
              id="ew-endpos"
              type="number"
              className="ew-num-input"
              value={endPosInput}
              onChange={(e) => setEndPosInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.result ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor booleano retornado por endsWith()</div>
          <div className="pop-return-value">{String(evalState.result)}</div>
          <div className="pop-return-type">
            Siempre retorna un <code>boolean</code> (<code>true</code> o <code>false</code>) y nunca muta el string original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset(".sql", String(SOURCE_STR.length))}>
            <RotateCcw size={14} /> Restablecer (".sql")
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
          <span className="state-desc">Booleano devuelto por la comprobación de sufijo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">endPosition normalizada</span>
          <span className="state-value">{evalState.endPos}</span>
          <span className="state-desc">Por defecto es <code>str.length</code>; negativos se ajustan a <code>0</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">largo buscado</span>
          <span className="state-value">{String(searchInput).length}</span>
          <span className="state-desc">Cantidad de caracteres que deben coincidir al final del rango.</span>
        </div>
        <div className="state-card">
          <span className="state-label">coincidencia</span>
          <span className={`state-value state-badge ${evalState.result ? "ew-true" : "ew-false"}`}>
            {evalState.result ? "🟢 COINCIDE" : "🔴 NO COINCIDE"}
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
  { tag: "paso 1 · normalizar endPosition", line: "const end = endPosition === undefined ? str.length : Math.min(Math.max(Math.trunc(Number(endPosition) || 0), 0), str.length);" },
  { tag: "paso 2 · calcular inicio del sufijo", line: "const target = String(searchString);\nconst start = end - target.length;\nif (start < 0) return false;" },
  { tag: "paso 3 · comparar caracteres del sufijo", line: "for (let i = 0; i < target.length; i++) {\n  if (str[start + i] !== target[i]) return false;\n}" },
  { tag: "paso 4 · retorno booleano", line: "return true; // coincide al final del rango (o target vacío)" },
];

function EndsWithExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ew1", "ew2", "ew3", "ew4"];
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
      id: "ew1", type: "endsWithFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LÍMITE SUPERIOR", title: "Normalizar endPosition", desc: "Por defecto str.length; negativos → 0", color: "#4ade80", state: stateOf("ew1") },
    },
    {
      id: "ew2", type: "endsWithFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VENTANA DE SUFIJO", title: "start = end - target.length", desc: "Si start < 0, retorna false", color: "#fbbf24", state: stateOf("ew2") },
    },
    {
      id: "ew3", type: "endsWithFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · COMPARACIÓN EXACTA", title: "str[start + i] === target[i]", desc: "Sensible a mayúsculas/minúsculas", color: "#4a9eff", state: stateOf("ew3") },
    },
    {
      id: "ew4", type: "endsWithFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO FINAL", title: "return true / false", desc: "Siempre devuelve un boolean", color: "#c084fc", state: stateOf("ew4") },
    },
  ];

  const edges = [
    ["ew1", "ew2", "end definido"],
    ["ew2", "ew3", "rango válido"],
    ["ew3", "ew4", "evaluación completa"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#c084fc" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.endsWith()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se evalúa endsWith()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · endsWith() retorna true o false sin modificar el string"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function EndsWithMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "reporte-mensual.pdf";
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
          <Play size={14} /> {phase === "running" ? "Comprobando…" : 'Ejecutar archivo.endsWith(".pdf")'}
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
          <span className="mut-arrow-label">endsWith()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✔️ BOOLEANO RETORNADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado de la consulta</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value">{done ? "true" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar archivo.endsWith(".pdf") para ver la evaluación booleana.'}
        {phase === "running" && "⚙️ Verificando sufijo final…"}
        {phase === "done" && '✅ El string original sigue intacto y endsWith(".pdf") devolvió true.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("index.html".endsWith(".html"));',
    question: "¿Qué devuelve `\"index.html\".endsWith(\".html\")`?",
    hint: "La cadena termina exactamente con '.html'.",
    options: [
      { text: "true", correct: true, feedback: "✅ 'index.html' finaliza con '.html' → true." },
      { text: "false", correct: false, feedback: "❌ '.html' es el sufijo final exacto." },
      { text: "6", correct: false, feedback: "❌ endsWith() devuelve un booleano, no un índice." },
      { text: '".html"', correct: false, feedback: "❌ Retorna true o false, no la subcadena." },
    ],
    explanation: "`endsWith()` devuelve `true` si el string termina con los caracteres de `searchString`.",
  },
  {
    code: 'console.log("foto.PNG".endsWith(".png"));',
    question: "⚠️ Caso trampa: `\"foto.PNG\"` termina en mayúsculas, pero se busca `\".png\"` en minúsculas. ¿Qué devuelve?",
    hint: "endsWith() es sensible a mayúsculas y minúsculas (case-sensitive).",
    options: [
      { text: "false", correct: true, feedback: "✅ '.PNG' !== '.png': endsWith() distingue mayúsculas de minúsculas." },
      { text: "true", correct: false, feedback: "❌ No ignora mayúsculas/minúsculas por defecto." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Para validar extensiones sin importar mayúsculas/minúsculas, podés normalizar con `.toLowerCase()`.",
  },
  {
    code: 'console.log("JavaScript".endsWith("Java", 4));',
    question: "⚠️ Caso trampa: `endPosition = 4` limita la búsqueda a los primeros 4 caracteres (`\"Java\"`). ¿Qué devuelve?",
    hint: "Considerando los primeros 4 caracteres de 'JavaScript', el texto es 'Java', que sí termina en 'Java'.",
    options: [
      { text: "true", correct: true, feedback: "✅ Hasta la longitud 4 ('Java'), termina en 'Java' → true." },
      { text: "false", correct: false, feedback: "❌ Los primeros 4 caracteres forman 'Java'." },
      { text: "4", correct: false, feedback: "❌ Retorna un booleano, no el número 4." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "El segundo parámetro `endPosition` indica hasta qué longitud del string se evalúa el final (por defecto `str.length`).",
  },
  {
    code: 'console.log("codigo".endsWith(""));',
    question: "⚠️ Caso trampa: ¿qué devuelve `\"codigo\".endsWith(\"\")` cuando `searchString` es una cadena vacía?",
    hint: "Un sufijo vacío de longitud 0 siempre coincide al final del rango.",
    options: [
      { text: "true", correct: true, feedback: "✅ Un searchString vacío siempre devuelve true." },
      { text: "false", correct: false, feedback: "❌ Un string vacío como searchString devuelve true." },
      { text: "TypeError", correct: false, feedback: "❌ Es un argumento válido." },
      { text: "undefined", correct: false, feedback: "❌ Retorna true." },
    ],
    explanation: "`endsWith(\"\")` siempre evalúa a `true` (dentro de los límites normalizados del string).",
  },
  {
    code: 'console.log("Hola".endsWith("a", -2));',
    question: "⚠️ Caso trampa: se pasa `endPosition = -2` (negativo). ¿Cómo se trata?",
    hint: "Los valores negativos de endPosition se normalizan a 0 (largo efectivo 0).",
    options: [
      { text: "false (endPosition negativa se ajusta a 0)", correct: true, feedback: "✅ Con endPosition clamp-eada a 0, el rango de longitud 0 no termina en 'a' → false." },
      { text: "true (cuenta 2 caracteres desde el final)", correct: false, feedback: "❌ endPosition no cuenta hacia atrás desde el final." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Si `endPosition` es negativa, se ajusta a `0`.",
  },
  {
    code: 'console.log("Hola".endsWith("la", 100));',
    question: "¿Qué devuelve `\"Hola\".endsWith(\"la\", 100)` si `endPosition` es mayor que `str.length`?",
    hint: "endPosition se acota a str.length (4), donde 'Hola' sí termina en 'la'.",
    options: [
      { text: "true", correct: true, feedback: "✅ endPosition se acota a 4 ('Hola') y termina en 'la' → true." },
      { text: "false", correct: false, feedback: "❌ Se normaliza a str.length (4), y 'Hola' termina en 'la'." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error por superar str.length." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Si `endPosition` supera `str.length`, se limita a `str.length`.",
  },
  {
    code: 'const re = /\\.js$/;\nconsole.log("app.js".endsWith(re));',
    question: "⚠️ Caso trampa: ¿qué ocurre si pasás una expresión regular (`RegExp`) a `endsWith()`?",
    hint: "endsWith() requiere un string, no una RegExp.",
    options: [
      { text: "Lanza TypeError: First argument to String.prototype.endsWith must not be a regular expression", correct: true, feedback: "✅ Correcto: endsWith() lanza TypeError si recibe una RegExp." },
      { text: "true", correct: false, feedback: "❌ No acepta expresiones regulares." },
      { text: "false", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve 'js'", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Pasar una `RegExp` a `endsWith()` lanza `TypeError`.",
  },
  {
    code: 'const ticket = "INV-2026";\nconsole.log(ticket.endsWith(2026));',
    question: "¿Qué devuelve `\"INV-2026\".endsWith(2026)` al pasar un número como `searchString`?",
    hint: "2026 se convierte a '2026', y el string termina con '2026'.",
    options: [
      { text: "true (convierte 2026 a '2026')", correct: true, feedback: "✅ Convierte 2026 a '2026' y 'INV-2026' termina con '2026' → true." },
      { text: "false", correct: false, feedback: "❌ Convierte el argumento a string y coincide." },
      { text: "TypeError", correct: false, feedback: "❌ Solo lanza TypeError con RegExp." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Los argumentos que no son `RegExp` se convierten a string mediante `String(searchString)`.",
  },
  {
    code: 'const archivos = ["datos.csv", "notas.txt", "ventas.csv"];\nconst csvs = archivos.filter((f) => f.endsWith(".csv"));\nconsole.log(csvs);',
    question: "¿Qué devuelve `csvs`?",
    hint: "Filtra los nombres de archivo que terminan en '.csv'.",
    options: [
      { text: '["datos.csv", "ventas.csv"]', correct: true, feedback: "✅ Filtra los elementos cuyo nombre termina con '.csv'." },
      { text: '[".csv", ".csv"]', correct: false, feedback: "❌ filter() conserva los elementos originales del arreglo que cumplen la condición." },
      { text: "[true, false, true]", correct: false, feedback: "❌ filter() devuelve los elementos, no los booleanos del predicado." },
      { text: '["notas.txt"]', correct: false, feedback: "❌ 'notas.txt' no termina en '.csv'." },
    ],
    explanation: "Combinar `filter()` con `endsWith()` es un patrón habitual para filtrar archivos o rutas por sufijo.",
  },
  {
    code: 'const s = "abcdef";\nconsole.log(s.endsWith("cd", 4));',
    question: "¿Qué devuelve `\"abcdef\".endsWith(\"cd\", 4)`?",
    hint: "Con endPosition = 4, se considera el prefijo 'abcd' (índices 0..3), que termina en 'cd'.",
    options: [
      { text: "true", correct: true, feedback: "✅ En los primeros 4 caracteres ('abcd'), los últimos dos son 'cd' → true." },
      { text: "false", correct: false, feedback: "❌ 'abcd' sí termina en 'cd'." },
      { text: "2", correct: false, feedback: "❌ Retorna un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Retorna true." },
    ],
    explanation: "Con `endPosition = 4`, se evalúa como si el string tuviera longitud 4 (`\"abcd\"`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.endsWith(): sufijos, endPosition, negativos, case-sensitivity y RegExp TypeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo funciona endPosition y por qué distingue mayúsculas de minúsculas." };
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

function EndsWithChallenge() {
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
  endsWith: {
    emoji: "🏁",
    title: "endsWith()",
    desc: "comprueba sufijo hasta endPosition",
    color: "#4ade80",
    code: 'console.log("invoice.pdf".endsWith(".pdf")); // true',
    role: "Centro de esta página: determina si una cadena termina con los caracteres de searchString hasta endPosition (por defecto str.length), devolviendo true o false.",
    extremo: "SUFIJO DE STRING",
    accion: "VERIFICA FINAL",
    retorno: "boolean",
    muta: "NO (strings inmutables)",
    costo: "O(m)",
  },
  startsWith: {
    emoji: "🚩",
    title: "startsWith()",
    desc: "comprueba prefijo desde position",
    color: "#38bdf8",
    code: 'console.log("https://api.dev".startsWith("https://")); // true',
    role: "Contraparte inicial: verifica si el string comienza con searchString a partir de position.",
    extremo: "PREFIJO DE STRING",
    accion: "VERIFICA INICIO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(m)",
  },
  includes: {
    emoji: "🔍",
    title: "includes()",
    desc: "busca subcadena en cualquier posición",
    color: "#fbbf24",
    code: 'console.log("logs-2026-q4.txt".includes("2026")); // true',
    role: "Búsqueda general: comprueba si una subcadena aparece en cualquier lugar del string.",
    extremo: "SUBCADENA EN STRING",
    accion: "BUSCA COINCIDENCIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(n * m)",
  },
  slice: {
    emoji: "✂️",
    title: "slice()",
    desc: "extrae una porción del string",
    color: "#c084fc",
    code: 'console.log("archivo.json".slice(-5)); // ".json"',
    role: "Extracción de subcadena: devuelve una nueva cadena con la porción seleccionada sin modificar el original.",
    extremo: "EXTRACCIÓN DE STRING",
    accion: "RECORTA RANGO",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
};

function EndsWithConceptMap() {
  const [selected, setSelected] = useState("endsWith");

  const positions = {
    endsWith: { x: 330, y: 170 },
    startsWith: { x: 40, y: 20 },
    includes: { x: 620, y: 20 },
    slice: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "endsWithConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sw", target: "startsWith", sh: "l", th: "b", label: "final vs inicio", color: "#38bdf8", animated: true },
    { id: "e-inc", target: "includes", sh: "r", th: "b", label: "sufijo vs cualquier posición", color: "#fbbf24" },
    { id: "e-slc", target: "slice", sh: "b", th: "t", label: "boolean vs extraer texto", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "endsWith",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "endsWith" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-endswith") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-endswith", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.endsWith() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringEndsWithPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🏁</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.endsWith()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.endsWith()</code> es un método de cadenas de texto que determina si un <code>String</code> termina con los caracteres de una cadena especificada (<code>searchString</code>), considerando opcionalmente una longitud límite (<code>endPosition</code>), devolviendo <code>true</code> o <code>false</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una comprobación booleana de sufijo: verifica si los últimos caracteres del string (o del tramo hasta <code>endPosition</code>) coinciden exactamente con <code>searchString</code>, distinguiendo entre mayúsculas y minúsculas.
        </p>
        <CodeBlock code={'const archivo = "reporte-ventas.xlsx";\nconsole.log(archivo.endsWith(".xlsx")); // true\nconsole.log(archivo.endsWith(".XLSX")); // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Validar extensiones de archivos (<code>.csv</code>, <code>.pdf</code>, <code>.json</code>, <code>.sql</code>) o sufijos de identificadores.</li>
          <li>Filtrar listas de nombres, rutas o URLs según su terminación de forma clara y directa.</li>
          <li>Comprobar si un tramo acotado por <code>endPosition</code> termina con una subcadena dada.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>endsWith()</code> toma <code>endPosition</code> (por defecto <code>str.length</code>; si es negativo se ajusta a <code>0</code> y si supera <code>str.length</code> se acota a <code>str.length</code>). Si <code>searchString</code> es una expresión regular, lanza <code>TypeError</code>; de lo contrario se convierte a string y se compara el tramo final de longitud <code>searchString.length</code> que termina en <code>endPosition</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>searchString</code>: cadena a buscar al final (no puede ser una <code>RegExp</code>).</li>
              <li><code>endPosition</code> <em>(opcional)</em>: longitud límite del string hasta donde se evalúa el sufijo. Por defecto <code>str.length</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code> (<code>true</code> o <code>false</code>)</p>
            <p className="param-note">
              Devuelve <code>true</code> si los caracteres coinciden al final del rango; de lo contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Cambiá <code>searchString</code> o <code>endPosition</code> o probá los presets para ver qué caracteres se evalúan y qué booleano retorna.
        </p>
        <EndsWithSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <EndsWithExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <EndsWithMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Validar extensión de archivo</h4>
            <CodeBlock code={'const nombre = "backup_db.sql";\nconsole.log(nombre.endsWith(".sql")); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Evaluar hasta un endPosition específico</h4>
            <CodeBlock code={'const texto = "pedido_2026_final";\nconsole.log(texto.endsWith("2026", 12)); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar una RegExp o ignorar case-sensitivity</h4>
            <CodeBlock code={'// "doc.PDF".endsWith(/\\.pdf$/); → TypeError\nconsole.log("doc.PDF".toLowerCase().endsWith(".pdf")); // true'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar una expresión regular (RegExp) como searchString</strong>
              <code>endsWith()</code> no acepta expresiones regulares y lanza <code>TypeError</code> si recibe una.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que distingue mayúsculas y minúsculas</strong>
              <code>"imagen.JPG".endsWith(".jpg")</code> devuelve <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir endPosition con un índice hacia atrás</strong>
              <code>endPosition</code> actúa como límite de longitud del string (por defecto <code>str.length</code>), no como desplazamiento negativo desde el final.
            </div>
          </div>
        </div>

        <EndsWithChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Validación de cargas y exportaciones:</strong> verificar que un archivo importado o exportado tenga la extensión esperada antes de procesarlo.</li>
          <li><Briefcase size={14} /> <strong>Filtrado de rutas y recursos:</strong> seleccionar archivos estáticos, scripts o comprobantes según su sufijo.</li>
          <li><Briefcase size={14} /> <strong>Verificación de formatos con límite:</strong> comprobar sufijos sobre segmentos acotados de una cadena mediante <code>endPosition</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <EndsWithConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>endsWith()</code> es como <strong>mirar solo la etiqueta final de un paquete o la extensión de un archivo</strong> para saber de qué tipo es sin abrir todo su contenido.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/endsWith" target="_blank" rel="noreferrer">
              String.prototype.endsWith()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>String.prototype.endsWith ( searchString [ , endPosition ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}