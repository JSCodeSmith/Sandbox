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
import "./StringReplacePage.css";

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
function ReplaceFlowNode({ data }) {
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

function ReplaceConceptNode({ data }) {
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

const nodeTypes = { replaceFlow: ReplaceFlowNode, replaceConcept: ReplaceConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeReplace(rawStr, rawPattern, rawReplacement) {
  const base = String(rawStr);
  const pattern = String(rawPattern);
  const replacement = String(rawReplacement);

  let matchStart = -1;
  let matchEnd = -1;
  let result = base;

  if (pattern.length === 0) {
    matchStart = 0;
    matchEnd = 0;
    result = replacement + base;
  } else {
    const idx = base.indexOf(pattern);
    if (idx !== -1) {
      matchStart = idx;
      matchEnd = idx + pattern.length;
      result = base.slice(0, matchStart) + replacement + base.slice(matchEnd);
    }
  }

  const found = matchStart !== -1;
  const cells = [];

  if (!found) {
    for (let i = 0; i < base.length; i++) {
      cells.push({ ch: base[i], replaced: false });
    }
  } else {
    for (let i = 0; i < matchStart; i++) {
      cells.push({ ch: base[i], replaced: false });
    }
    for (let i = 0; i < replacement.length; i++) {
      cells.push({ ch: replacement[i], replaced: true, badge: i === 0 ? "nuevo" : undefined });
    }
    for (let i = matchEnd; i < base.length; i++) {
      cells.push({ ch: base[i], replaced: false });
    }
  }

  return {
    base,
    pattern,
    replacement,
    found,
    matchStart,
    result,
    cells,
    reason: found
      ? `Primera coincidencia de "${pattern}" en índice ${matchStart} reemplazada por "${replacement}"; el resto queda igual.`
      : `No se encontró "${pattern}" en "${base}": se devuelve el string original sin cambios.`,
  };
}

function StringReplaceSimulator() {
  const [baseInput, setBaseInput] = useState("hola mundo hola");
  const [patternInput, setPatternInput] = useState("hola");
  const [replacementInput, setReplacementInput] = useState("chau");

  const evalState = computeReplace(baseInput, patternInput, replacementInput);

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
            className={`fe-pill-btn ${baseInput === "hola mundo hola" && patternInput === "hola" && replacementInput === "chau" ? "active" : ""}`}
            onClick={() => applyPreset("hola mundo hola", "hola", "chau")}
          >
            Solo 1.ª coincidencia
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "1,000.50" && patternInput === "," && replacementInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("1,000.50", ",", "")}
          >
            Quitar coma ","
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "folio-2026" && patternInput === "XYZ" && replacementInput === "000" ? "active" : ""}`}
            onClick={() => applyPreset("folio-2026", "XYZ", "000")}
          >
            Sin coincidencia
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "JS" && patternInput === "" && replacementInput === "[inicio]-" ? "active" : ""}`}
            onClick={() => applyPreset("JS", "", "[inicio]-")}
          >
            Patrón vacío ""
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original: <code>"{evalState.base}"</code> · Patrón: <code>"{evalState.pattern}"</code> → Reemplazo: <code>"{evalState.replacement}"</code>
          </div>

          <div className="srp-chars-row">
            {evalState.cells.length > 0 ? (
              evalState.cells.map((cell, idx) => (
                <div
                  key={idx}
                  className={`srp-char-cell ${cell.replaced ? "replaced" : ""}`}
                >
                  {cell.badge && <span className="fe-step-badge">{cell.badge}</span>}
                  <span className="srp-char-idx">{idx}</span>
                  <span className="srp-char-val">{cell.ch === " " ? "␣" : cell.ch}</span>
                </div>
              ))
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="srp-controls-bar">
            <label className="muted" htmlFor="srp-base"><code>str</code>:</label>
            <input
              id="srp-base"
              type="text"
              className="srp-text-input"
              value={baseInput}
              onChange={(e) => setBaseInput(e.target.value)}
            />
            <label className="muted" htmlFor="srp-pat"><code>pattern</code>:</label>
            <input
              id="srp-pat"
              type="text"
              className="srp-text-input"
              style={{ maxWidth: 115 }}
              value={patternInput}
              onChange={(e) => setPatternInput(e.target.value)}
            />
            <label className="muted" htmlFor="srp-rep"><code>replacement</code>:</label>
            <input
              id="srp-rep"
              type="text"
              className="srp-text-input"
              style={{ maxWidth: 125 }}
              value={replacementInput}
              onChange={(e) => setReplacementInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.found ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por replace()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.result.length > 22 ? 16 : undefined }}>
            "{evalState.result}"
          </div>
          <div className="pop-return-type">
            Retorna un nuevo <code>string</code>; el string original no se muta.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("hola mundo hola", "hola", "chau")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">índice coincidencia</span>
          <motion.span key={String(evalState.matchStart)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.matchStart}
          </motion.span>
          <span className="state-desc">Posición de la primera ocurrencia.</span>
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
          <span className="state-label">coincidencia</span>
          <span className={`state-value state-badge ${evalState.found ? "srp-hit" : "srp-miss"}`}>
            {evalState.found ? "🟢 REEMPLAZADA" : "⚪ SIN CAMBIO"}
          </span>
          <span className="state-desc">{evalState.found ? "Reemplaza solo la 1.ª." : "Retorna string igual."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · buscar primera coincidencia", line: "// Busca pattern (string o regex) dentro de la cadena original" },
  { tag: "paso 2 · determinar reemplazo", line: "// Usa el string de reemplazo o ejecuta la función callback si se pasó una" },
  { tag: "paso 3 · sustituir ocurrencia", line: "// Reemplaza solo la 1.ª coincidencia (salvo regex con flag global /g)" },
  { tag: "paso 4 · retornar nuevo string", line: "return nuevoString; // original permanece sin mutar" },
];

function StringReplaceExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["p1", "p2", "p3", "p4"];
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
      id: "p1", type: "replaceFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · BÚSQUEDA", title: "Localizar pattern", desc: "Busca coincidencia en el string", color: "#38bdf8", state: stateOf("p1") },
    },
    {
      id: "p2", type: "replaceFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALOR DE REEMPLAZO", title: "Resolver replacement", desc: "String o retorno de función", color: "#fbbf24", state: stateOf("p2") },
    },
    {
      id: "p3", type: "replaceFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SUSTITUCIÓN", title: "Aplicar reemplazo", desc: "1.ª ocurrencia (o todas con /g)", color: "#4ade80", state: stateOf("p3") },
    },
    {
      id: "p4", type: "replaceFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return replacedStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("p4") },
    },
  ];

  const edges = [
    ["p1", "p2", "coincidencia"],
    ["p2", "p3", "texto sustituto"],
    ["p3", "p4", "cadena armada"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.replace()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera replace()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · replace() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringReplaceMutationDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Reemplazando…" : 'Ejecutar "foo bar foo".replace("foo", "baz")'}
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
          <span className="mut-arrow-label">replace()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"baz bar foo"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "foo bar foo".replace("foo", "baz") para ver el resultado.'}
        {phase === "running" && "⚙️ Reemplazando primera coincidencia..."}
        {phase === "done" && '✅ El string original sigue siendo "foo bar foo" y replace() devolvió "baz bar foo" (solo la primera ocurrencia).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("uno dos uno".replace("uno", "1"));',
    question: "⚠️ Caso trampa: `\"uno\"` aparece dos veces. ¿Qué devuelve `replace(\"uno\", \"1\")`?",
    hint: "Cuando pattern es un string, replace() reemplaza solo la primera coincidencia.",
    options: [
      { text: '"1 dos uno"', correct: true, feedback: "✅ Reemplaza solo la primera aparición de \"uno\" → \"1 dos uno\"." },
      { text: '"1 dos 1"', correct: false, feedback: "❌ Con patrón string solo reemplaza la primera ocurrencia, no todas." },
      { text: '"uno dos 1"', correct: false, feedback: "❌ Empieza reemplazando desde la primera coincidencia." },
      { text: '"1"', correct: false, feedback: "❌ Conserva el resto del string." },
    ],
    explanation: "`replace(string, replacement)` sustituye únicamente la primera coincidencia encontrada.",
  },
  {
    code: 'console.log("hola mundo".replace("mundo", "JS"));',
    question: "¿Qué devuelve `\"hola mundo\".replace(\"mundo\", \"JS\")`?",
    hint: "Sustituye \"mundo\" por \"JS\".",
    options: [
      { text: '"hola JS"', correct: true, feedback: "✅ \"mundo\" pasa a ser \"JS\" → \"hola JS\"." },
      { text: '"JS mundo"', correct: false, feedback: "❌ Reemplaza \"mundo\", que está al final." },
      { text: '"hola mundo JS"', correct: false, feedback: "❌ Sustituye \"mundo\", no lo agrega al final." },
      { text: '"hola"', correct: false, feedback: "❌ Inserta \"JS\" en lugar de \"mundo\"." },
    ],
    explanation: "Reemplaza la subcadena coincidente por el nuevo texto.",
  },
  {
    code: 'console.log("abc".replace("z", "X"));',
    question: "¿Qué devuelve `\"abc\".replace(\"z\", \"X\")` cuando el patrón no existe en la cadena?",
    hint: "Si no hay coincidencia, devuelve una copia del string original sin cambios.",
    options: [
      { text: '"abc"', correct: true, feedback: "✅ Al no encontrar \"z\", devuelve \"abc\"." },
      { text: '"abcX"', correct: false, feedback: "❌ No concatena \"X\" si no hubo coincidencia." },
      { text: "-1", correct: false, feedback: "❌ -1 es lo que retorna indexOf(), no replace()." },
      { text: "null", correct: false, feedback: "❌ Retorna un string, no null." },
    ],
    explanation: "Si no se encuentra el patrón, `replace()` devuelve la cadena sin modificar.",
  },
  {
    code: 'let s = "gato";\ns.replace("gato", "perro");\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.replace(...)` sin reasignar `s`. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"gato"', correct: true, feedback: "✅ Los strings son inmutables: s sigue siendo \"gato\"." },
      { text: '"perro"', correct: false, feedback: "❌ s no fue reasignado con el retorno de replace()." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor original." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`replace()` devuelve un nuevo string y no altera el string original.",
  },
  {
    code: 'console.log("a-b-c".replace(/-/g, "_"));',
    question: "¿Qué devuelve `\"a-b-c\".replace(/-/g, \"_\")` usando una regex con flag global `g`?",
    hint: "La expresión regular /-/g coincide con todos los guiones \"-\".",
    options: [
      { text: '"a_b_c"', correct: true, feedback: "✅ /-/g reemplaza todos los guiones por \"_\" → \"a_b_c\"." },
      { text: '"a_b-c"', correct: false, feedback: "❌ El flag g hace que reemplace todas las coincidencias, no solo la primera." },
      { text: '"abc"', correct: false, feedback: "❌ Los reemplaza por \"_\", no por vacío." },
      { text: "TypeError", correct: false, feedback: "❌ Acepta expresiones regulares como primer argumento." },
    ],
    explanation: "Una expresión regular con flag `g` reemplaza todas las coincidencias.",
  },
  {
    code: 'console.log("Hola hola".replace("hola", "chao"));',
    question: "⚠️ Caso trampa: `\"Hola hola\"` empieza con mayúscula y sigue con minúscula. ¿Qué devuelve `replace(\"hola\", \"chao\")`?",
    hint: "La búsqueda con string es sensible a mayúsculas/minúsculas; \"hola\" coincide en la segunda palabra.",
    options: [
      { text: '"Hola chao"', correct: true, feedback: "✅ \"Hola\" no coincide con \"hola\", pero la segunda \"hola\" sí → \"Hola chao\"." },
      { text: '"chao hola"', correct: false, feedback: "❌ \"Hola\" tiene H mayúscula; \"hola\" coincide en la segunda palabra." },
      { text: '"chao chao"', correct: false, feedback: "❌ \"Hola\" no coincide con el patrón literal \"hola\"." },
      { text: '"Hola hola"', correct: false, feedback: "❌ Sí coincide con la segunda \"hola\"." },
    ],
    explanation: "El patrón de texto distingue mayúsculas y minúsculas.",
  },
  {
    code: 'console.log("10 20".replace(/\\d+/, (m) => Number(m) * 2));',
    question: "¿Qué devuelve `\"10 20\".replace(/\\d+/, (m) => Number(m) * 2)` usando función de reemplazo?",
    hint: "La primera coincidencia de \\d+ es \"10\", y el callback retorna 20 (convertido a string).",
    options: [
      { text: '"20 20"', correct: true, feedback: "✅ Reemplaza la primera coincidencia \"10\" por \"20\" → \"20 20\"." },
      { text: '"20 40"', correct: false, feedback: "❌ Sin flag g, el callback solo se ejecuta para la primera coincidencia." },
      { text: '"10 40"', correct: false, feedback: "❌ Empieza por la primera coincidencia (\"10\")." },
      { text: "NaN", correct: false, feedback: "❌ Number(\"10\") * 2 es 20." },
    ],
    explanation: "Si `replacement` es una función, su valor de retorno (convertido a string) se usa como reemplazo.",
  },
  {
    code: 'console.log("abc".replace("", "-"));',
    question: "⚠️ Caso trampa: el patrón es un string vacío `\"\"`. ¿Qué devuelve `\"abc\".replace(\"\", \"-\")`?",
    hint: "Un patrón vacío coincide al inicio de la cadena (índice 0) y coloca \"-\" delante.",
    options: [
      { text: '"-abc"', correct: true, feedback: "✅ Inserta \"-\" al comienzo → \"-abc\"." },
      { text: '"-a-b-c-"', correct: false, feedback: "❌ Con string vacío solo inserta en la primera posición coincidente (al inicio)." },
      { text: '"abc-"', correct: false, feedback: "❌ La coincidencia vacía ocurre al principio, no al final." },
      { text: '"abc"', correct: false, feedback: "❌ Reemplaza la coincidencia inicial con \"-\"." },
    ],
    explanation: "Con un patrón `\"\"`, `replace()` inserta el reemplazo al comienzo del string.",
  },
  {
    code: 'console.log("xy".replace("x", ""));',
    question: "¿Qué devuelve `\"xy\".replace(\"x\", \"\")` al reemplazar por una cadena vacía?",
    hint: "Reemplazar \"x\" por \"\" equivale a eliminar esa ocurrencia.",
    options: [
      { text: '"y"', correct: true, feedback: "✅ Sustituye \"x\" por \"\" → \"y\"." },
      { text: '""', correct: false, feedback: "❌ Solo quita \"x\"; \"y\" permanece." },
      { text: '"xy"', correct: false, feedback: "❌ \"x\" sí fue reemplazada por \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Usar `\"\"` como reemplazo quita la primera coincidencia del patrón.",
  },
  {
    code: 'console.log("precio: $5".replace("$5", "$10"));',
    question: "¿Qué devuelve `\"precio: $5\".replace(\"$5\", \"$10\")`?",
    hint: "Reemplaza el texto literal \"$5\" por \"$10\".",
    options: [
      { text: '"precio: $10"', correct: true, feedback: "✅ Sustituye \"$5\" por \"$10\" → \"precio: $10\"." },
      { text: '"precio: $510"', correct: false, feedback: "❌ Reemplaza \"$5\", no lo concatena." },
      { text: '"precio: $15"', correct: false, feedback: "❌ No suma números; reemplaza el texto \"$5\" por \"$10\"." },
      { text: '"precio: $5"', correct: false, feedback: "❌ \"precio: $5\" sí contiene \"$5\"." },
    ],
    explanation: "Reemplaza la subcadena literal coincidente por el string indicado.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.replace(): primera coincidencia, inmutabilidad, regex /g, callbacks y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que con patrón string replace() cambia solo la primera ocurrencia y retorna un nuevo string." };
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

function StringReplaceChallenge() {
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
  replace: {
    emoji: "🔄",
    title: "replace()",
    desc: "sustituye coincidencias en un nuevo string",
    color: "#4ade80",
    code: 'console.log("hola mundo".replace("mundo", "JS")); // "hola JS"',
    role: "Centro de esta página: busca un patrón (string o regex) y devuelve un nuevo string reemplazando la primera coincidencia (o todas si la regex tiene flag g).",
    extremo: "SUSTITUCIÓN DE TEXTO",
    accion: "REEMPLAZA COINCIDENCIA",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  indexOf: {
    emoji: "🧭",
    title: "indexOf()",
    desc: "devuelve índice de la 1.ª aparición",
    color: "#38bdf8",
    code: 'console.log("hola mundo".indexOf("mundo")); // 5',
    role: "Localización numérica: indexOf() devuelve dónde empieza la subcadena (o -1), mientras replace() construye un nuevo string sustituyendo el fragmento.",
    extremo: "BÚSQUEDA DE ÍNDICE",
    accion: "DEVUELVE POSICIÓN",
    retorno: "number",
    muta: "NO",
    costo: "O(n * m)",
  },
  match: {
    emoji: "🎯",
    title: "match()",
    desc: "extrae coincidencias con regex",
    color: "#fbbf24",
    code: 'console.log("order-42".match(/\\d+/)[0]); // "42"',
    role: "Extracción sin sustituir: match() devuelve coincidencias encontradas por una expresión regular, mientras replace() transforma el texto coincidente.",
    extremo: "EXTRACCIÓN POR PATRÓN",
    accion: "DEVUELVE COINCIDENCIAS",
    retorno: "Array | null",
    muta: "NO",
    costo: "O(n)",
  },
  slice: {
    emoji: "🔪",
    title: "slice()",
    desc: "extrae una porción por índices",
    color: "#c084fc",
    code: 'console.log("hola mundo".slice(0, 4)); // "hola"',
    role: "Corte posicional vs patrón: slice() corta usando índices de inicio y fin, mientras replace() ubica y sustituye un patrón de texto o regex.",
    extremo: "CORTE POR ÍNDICES",
    accion: "EXTRAE SUBCADENA",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
};

function StringReplaceConceptMap() {
  const [selected, setSelected] = useState("replace");

  const positions = {
    replace: { x: 330, y: 170 },
    indexOf: { x: 40, y: 20 },
    match: { x: 620, y: 20 },
    slice: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "replaceConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-io", target: "indexOf", sh: "l", th: "b", label: "sustituir vs devolver índice", color: "#38bdf8", animated: true },
    { id: "e-mt", target: "match", sh: "r", th: "b", label: "transformar vs extraer match", color: "#fbbf24" },
    { id: "e-sl", target: "slice", sh: "b", th: "t", label: "patrón vs índices de corte", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "replace",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "replace" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-replace") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-replace", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.replace() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringReplacePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔄</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.replace()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.replace()</code> es un método de cadenas de texto que devuelve un nuevo <code>String</code> con algunas o todas las coincidencias de un <code>pattern</code> (que puede ser un <code>String</code> o una <code>RegExp</code>) sustituidas por un <code>replacement</code> (un <code>String</code> o una función que genera el reemplazo), sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una operación de sustitución inmutable: busca un patrón en el string y produce uno nuevo con el fragmento coincidente cambiado, dejando intacto el string original.
        </p>
        <CodeBlock code={'const mensaje = "Hola usuario";\nconsole.log(mensaje.replace("usuario", "Josue")); // "Hola Josue"\nconsole.log(mensaje); // "Hola usuario"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Sustituir palabras, etiquetas, separadores o formatos dentro de un texto.</li>
          <li>Limpiar o transformar fragmentos específicos usando una cadena o una expresión regular.</li>
          <li>Calcular reemplazos dinámicos pasando una función como segundo argumento.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>replace(pattern, replacement)</code> busca coincidencias de <code>pattern</code> en la cadena. Si <code>pattern</code> es un string, reemplaza solo la primera ocurrencia; si es una expresión regular con el flag global <code>g</code>, reemplaza todas las coincidencias. El segundo argumento puede ser un string de reemplazo o una función callback cuyo retorno se inserta en lugar de cada coincidencia.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>pattern</code>: subcadena o expresión regular (<code>RegExp</code>) a buscar.</li>
              <li><code>replacement</code>: nuevo <code>String</code> que sustituye la coincidencia, o función que devuelve el texto de reemplazo.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena con los reemplazos aplicados; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Cambiá el string, el patrón y el reemplazo para ver qué ocurre cuando hay coincidencia, cuando no hay o cuando se repite el patrón.
        </p>
        <StringReplaceSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringReplaceExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringReplaceMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Reemplazar solo la primera coincidencia con un string</h4>
            <CodeBlock code={'console.log("ok ok".replace("ok", "listo")); // "listo ok"'} />
          </div>
          <div className="example-item">
            <h4>2. Reemplazar todas las coincidencias con regex global (/g)</h4>
            <CodeBlock code={'console.log("10-20-30".replace(/-/g, "/")); // "10/20/30"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que un string reemplace todas las ocurrencias</h4>
            <CodeBlock code={'// "a a a".replace("a", "b") → "b a a" (solo la primera; para todas usá /a/g o replaceAll)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que replace(str, nuevo) cambia todas las ocurrencias</strong>
              Cuando el primer argumento es un string, <code>replace()</code> solo sustituye la primera aparición.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar reasignar el resultado</strong>
              Como los strings son inmutables, debés guardar o usar el nuevo string retornado.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No notar la sensibilidad a mayúsculas/minúsculas</strong>
              Un patrón de texto como <code>"hola"</code> no coincide con <code>"Hola"</code> a menos que uses una regex con flag <code>i</code>.
            </div>
          </div>
        </div>

        <StringReplaceChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Normalización de formatos:</strong> cambiar separadores o limpiar caracteres no deseados en entradas de texto.</li>
          <li><Briefcase size={14} /> <strong>Plantillas y marcadores:</strong> sustituir un marcador específico por un valor calculado o dinámico.</li>
          <li><Briefcase size={14} /> <strong>Transformaciones basadas en patrones:</strong> detectar patrones con expresiones regulares y formatear su reemplazo con una función.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringReplaceConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>replace()</code> es como <strong>usar corrector blanco sobre una copia de un texto</strong> para cambiar la primera palabra marcada por otra nueva, sin tachar el original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/replace" target="_blank" rel="noreferrer">
              String.prototype.replace()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/match" target="_blank" rel="noreferrer">
              String.prototype.match()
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