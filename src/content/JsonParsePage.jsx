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
import "./JsonParsePage.css";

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
function ParseFlowNode({ data }) {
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

function ParseConceptNode({ data }) {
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

const nodeTypes = { parseFlow: ParseFlowNode, parseConcept: ParseConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: '{"ok":true,"n":5}', raw: '{"ok":true,"n":5}' },
  { label: "[10,20,30]", raw: "[10,20,30]" },
  { label: '"texto"', raw: '"texto"' },
  { label: "{a:1}", raw: "{a:1}" },
  { label: "[1,2,]", raw: "[1,2,]" },
  { label: "undefined", raw: "undefined" },
];

function evaluateJsonParse(rawText) {
  try {
    const parsed = JSON.parse(rawText);
    const kind = Array.isArray(parsed)
      ? "array"
      : parsed === null
        ? "null"
        : typeof parsed;
    return {
      ok: true,
      kind,
      output: JSON.stringify(parsed, null, 2),
      reason: `JSON válido: reconstruyó un valor de tipo "${kind}" en memoria.`,
    };
  } catch (err) {
    return {
      ok: false,
      kind: "SyntaxError",
      output: `SyntaxError: ${err.message}`,
      reason: "La cadena no cumple la sintaxis estricta de JSON (comillas dobles, sin comas finales ni undefined).",
    };
  }
}

function JsonParseSimulator() {
  const [rawText, setRawText] = useState('{"ok":true,"n":5}');
  const state = evaluateJsonParse(rawText);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className={`fe-pill-btn ${rawText === p.raw ? "active" : ""}`}
              onClick={() => setRawText(p.raw)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>JSON.parse(texto)</code>
          </div>

          <div className="jp-eval-card">
            <div className="jp-value-display">
              <span className="jp-value-raw">{rawText || "(vacío)"}</span>
              <span className="jp-value-type">entrada como string</span>
            </div>
            <div className={`state-value state-badge ${state.ok ? "jp-ok" : "jp-err"}`}>
              {state.ok ? `✅ ${state.kind}` : "💥 SyntaxError"}
            </div>
          </div>

          <div className="jp-checks-row">
            <div className="jp-check-pill info">
              <span className="jp-check-label">1. Gramática</span>
              <span className="jp-check-val">JSON estricta</span>
            </div>
            <div className={`jp-check-pill ${state.ok ? "pass" : "fail"}`}>
              <span className="jp-check-label">2. Resultado</span>
              <span className="jp-check-val">{state.ok ? "Válido" : "Lanza error"}</span>
            </div>
            <div className="jp-check-pill info">
              <span className="jp-check-label">3. Tipo JS</span>
              <span className="jp-check-val">{state.kind}</span>
            </div>
          </div>

          <div className="jp-controls-bar">
            <label className="muted" htmlFor="jp-input"><code>text</code>:</label>
            <input
              id="jp-input"
              type="text"
              className="jp-text-input"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder='Ej: {"nombre":"Ana"} o [1,2,3]'
            />
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${state.ok ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado del parseo</div>
          <pre className={`jp-out-code ${!state.ok ? "err" : ""}`}>
            {state.output}
          </pre>
          <div className="pop-return-type">
            {state.ok
              ? `Estructura reconstruida en JavaScript (${state.kind}).`
              : "Envolvé JSON.parse() en un bloque try / catch cuando leas datos externos."}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setRawText('{"ok":true,"n":5}')}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(state.ok)}
            className={`state-value ${state.ok ? "jp-ok" : "jp-err"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 15 }}
          >
            {state.ok ? "OK" : "Error"}
          </motion.span>
          <span className="state-desc">Parseo exitoso o SyntaxError.</span>
        </div>
        <div className="state-card">
          <span className="state-label">tipo JS</span>
          <span className="state-value" style={{ fontSize: 15 }}>{state.kind}</span>
          <span className="state-desc">Objeto, array o primitivo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta entrada</span>
          <span className="state-value" style={{ fontSize: 16 }}>NO</span>
          <span className="state-desc">El string original no cambia.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">2</span>
          <span className="state-desc">text y reviver (opcional).</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir argumento a string", line: "const str = String(text); // si no es string, lo convierte" },
  { tag: "paso 2 · validar gramática JSON estricta", line: "// exige comillas dobles en claves/strings y sin comas finales" },
  { tag: "paso 3 · construir estructura JS y aplicar reviver", line: "// si se pasa reviver(key, value), transforma valores de abajo arriba" },
  { tag: "paso 4 · retornar valor JS o lanzar SyntaxError", line: "return parsedValue; // o throw new SyntaxError(...)" },
];

function JsonParseExecutionFlow() {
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
      id: "p1", type: "parseFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TEXTO", title: "Tomar cadena JSON", desc: "Convierte text a string si hace falta", color: "#38bdf8", state: stateOf("p1") },
    },
    {
      id: "p2", type: "parseFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SINTAXIS", title: "Analizar gramática JSON", desc: "Lanza SyntaxError si el JSON es inválido", color: "#fbbf24", state: stateOf("p2") },
    },
    {
      id: "p3", type: "parseFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · REVIVER", title: "Construir y aplicar reviver", desc: "Transforma propiedades si existe reviver", color: "#c084fc", state: stateOf("p3") },
    },
    {
      id: "p4", type: "parseFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return valor JS", desc: "Devuelve objeto, array, número, booleano o null", color: "#4ade80", state: stateOf("p4") },
    },
  ];

  const edges = [
    ["p1", "p2", "cadena a analizar"],
    ["p2", "p3", "tokens válidos"],
    ["p3", "p4", "valor reconstruido"],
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
          <div className="exec-code-header">🖥️ Lógica interna de JSON.parse()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo parsea una cadena JSON."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · reconstruye la estructura en JavaScript"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE PARSEO (STRING -> OBJETO)
   ══════════════════════════════════════════════ */
function JsonParseDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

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
          <Play size={14} /> {phase === "running" ? "Parseando…" : 'Evaluar JSON.parse(\'{"rol":"admin"}\')'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📜 CADENA JSON</span>
            <span className="mut-side-title">typeof === "string"</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 14 }}>
                {`'\\'{"rol":"admin"}\\''`}
            </span>

            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">parse()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧩 OBJETO JS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">typeof === "object"</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#38bdf8" : undefined }}>
              {done ? '{ rol: "admin" }' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Evaluar JSON.parse(\'{"rol":"admin"}\') para ver la reconstrucción del objeto.'}
        {phase === "running" && "⚙️ Validando sintaxis JSON y creando el objeto en memoria…"}
        {phase === "done" && '✅ Devuelve { rol: "admin" } como objeto real de JavaScript con acceso directo a .rol.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const data = JSON.parse(\'{"nombre":"Lucas","activo":true}\');\nconsole.log(data.nombre);',
    question: "¿Qué imprime `data.nombre`?",
    hint: "JSON.parse() convierte el string JSON en un objeto y podés acceder a sus propiedades.",
    options: [
      { text: '"Lucas"', correct: true, feedback: '✅ data es el objeto { nombre: "Lucas", activo: true }, por lo que data.nombre es "Lucas".' },
      { text: "undefined", correct: false, feedback: "❌ JSON.parse() sí construye el objeto con la propiedad nombre." },
      { text: "SyntaxError", correct: false, feedback: "❌ El JSON tiene comillas dobles válidas." },
      { text: '"nombre"', correct: false, feedback: "❌ Devuelve el valor asociado a la clave 'nombre'." },
    ],
    explanation: "`JSON.parse()` transforma una cadena JSON válida en su valor/objeto equivalente en JavaScript.",
  },
  {
    code: "console.log(JSON.parse('{ clave: 1 }'));",
    question: "⚠️ Caso trampa: ¿qué pasa al ejecutar `JSON.parse('{ clave: 1 }')`?",
    hint: "En JSON estándar, las claves de objeto deben ir entre comillas dobles.",
    options: [
      { text: "SyntaxError", correct: true, feedback: "✅ En JSON las claves sin comillas dobles no son válidas y lanzan SyntaxError." },
      { text: "{ clave: 1 }", correct: false, feedback: "❌ JSON.parse() es estricto y no acepta claves sin comillas dobles." },
      { text: "undefined", correct: false, feedback: "❌ Lanza una excepción SyntaxError." },
      { text: "null", correct: false, feedback: "❌ Lanza SyntaxError." },
    ],
    explanation: "La sintaxis de JSON requiere comillas dobles (`\"clave\"`) en los nombres de propiedad.",
  },
  {
    code: "console.log(JSON.parse('[1, 2, 3,]'));",
    question: "⚠️ Caso trampa: ¿qué ocurre con una coma final en `JSON.parse('[1, 2, 3,]')`?",
    hint: "JSON no permite comas finales (trailing commas) en arreglos ni objetos.",
    options: [
      { text: "SyntaxError", correct: true, feedback: "✅ Las comas finales no son válidas en JSON y lanzan SyntaxError." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ A diferencia de un literal JS, JSON no admite coma al final." },
      { text: "[1, 2, 3, null]", correct: false, feedback: "❌ Lanza SyntaxError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza SyntaxError." },
    ],
    explanation: "JSON no admite comas colgantes (`trailing commas`); incluirlas provoca `SyntaxError`.",
  },
  {
    code: "console.log(JSON.parse('123'));",
    question: "¿Qué devuelve `JSON.parse('123')`?",
    hint: "JSON.parse() no solo parsea objetos y arrays; también parsea primitivos JSON válidos.",
    options: [
      { text: "123 (tipo number)", correct: true, feedback: "✅ Convierte la cadena '123' en el número 123." },
      { text: '"123" (tipo string)', correct: false, feedback: "❌ Devuelve el número 123, no un string." },
      { text: "SyntaxError", correct: false, feedback: "❌ Un número en base 10 es un valor JSON válido." },
      { text: "null", correct: false, feedback: "❌ Devuelve 123." },
    ],
    explanation: "`JSON.parse('123')` devuelve el valor numérico `123`.",
  },
  {
    code: "console.log(JSON.parse('null'));",
    question: "¿Qué devuelve `JSON.parse('null')`?",
    hint: "null es un primitivo válido en JSON.",
    options: [
      { text: "null", correct: true, feedback: "✅ Parsea 'null' como el valor null de JavaScript." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve null, no undefined." },
      { text: '"null"', correct: false, feedback: "❌ Devuelve el valor null, no un string." },
      { text: "SyntaxError", correct: false, feedback: "❌ 'null' es JSON válido." },
    ],
    explanation: "`JSON.parse('null')` devuelve `null`.",
  },
  {
    code: "console.log(JSON.parse('undefined'));",
    question: "⚠️ Caso trampa: ¿qué ocurre con `JSON.parse('undefined')`?",
    hint: "undefined no existe como valor literal válido en el estándar JSON.",
    options: [
      { text: "SyntaxError", correct: true, feedback: "✅ 'undefined' no es un valor JSON válido y lanza SyntaxError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza SyntaxError." },
      { text: "null", correct: false, feedback: "❌ No convierte la palabra 'undefined' a null." },
      { text: '"{}"', correct: false, feedback: "❌ Lanza SyntaxError." },
    ],
    explanation: "`undefined` no forma parte de la gramática JSON; pasarlo como texto lanza `SyntaxError`.",
  },
  {
    code: 'console.log(JSON.parse(\'{"a":1}\', (k, v) => k === "a" ? v * 10 : v));',
    question: "¿Qué devuelve esta llamada usando la función `reviver`?",
    hint: "reviver permite transformar valores durante el parseo.",
    options: [
      { text: "{ a: 10 }", correct: true, feedback: "✅ El reviver multiplica el valor de la clave 'a' por 10 → { a: 10 }." },
      { text: "{ a: 1 }", correct: false, feedback: "❌ El reviver transformó 'a' a 10." },
      { text: "10", correct: false, feedback: "❌ Devuelve el objeto { a: 10 }." },
      { text: "SyntaxError", correct: false, feedback: "❌ Tanto el JSON como el reviver son válidos." },
    ],
    explanation: "El segundo argumento `reviver` recibe `(key, value)` y permite modificar el valor devuelto para cada propiedad.",
  },
  {
    code: "console.log(Array.isArray(JSON.parse('[true, false]')));",
    question: "¿Qué devuelve `Array.isArray(JSON.parse('[true, false]'))`?",
    hint: "Un arreglo JSON se reconstruye como un Array real de JavaScript.",
    options: [
      { text: "true", correct: true, feedback: "✅ JSON.parse() crea un Array real, por lo que Array.isArray() devuelve true." },
      { text: "false", correct: false, feedback: "❌ Sí es un arreglo real de JavaScript." },
      { text: "SyntaxError", correct: false, feedback: "❌ '[true, false]' es JSON válido." },
      { text: "undefined", correct: false, feedback: "❌ Array.isArray() devuelve un booleano." },
    ],
    explanation: "Los arreglos JSON (`[...]`) se reconstruyen como instancias de `Array`.",
  },
  {
    code: 'console.log(JSON.parse("{\'x\':1}"));',
    question: "⚠️ Caso trampa: ¿qué pasa si se usan comillas simples en JSON?",
    hint: "JSON requiere comillas dobles para delimitadores de texto.",
    options: [
      { text: "SyntaxError", correct: true, feedback: "✅ Las comillas simples no son válidas en JSON y lanzan SyntaxError." },
      { text: "{ x: 1 }", correct: false, feedback: "❌ JSON.parse() exige comillas dobles." },
      { text: "null", correct: false, feedback: "❌ Lanza SyntaxError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza SyntaxError." },
    ],
    explanation: "En JSON las cadenas y nombres de clave deben ir entre comillas dobles (`\"`).",
  },
  {
    code: "try { JSON.parse('mal'); } catch (e) { console.log(e.name); }",
    question: "¿Qué nombre de error se captura en `e.name` al parsear `'mal'`?",
    hint: "Es el error estándar de sintaxis en JavaScript.",
    options: [
      { text: '"SyntaxError"', correct: true, feedback: '✅ Al fallar el análisis sintáctico del JSON, e.name es "SyntaxError".' },
      { text: '"TypeError"', correct: false, feedback: "❌ El error de formato JSON es SyntaxError." },
      { text: '"RangeError"', correct: false, feedback: "❌ No es un error de rango." },
      { text: '"ReferenceError"', correct: false, feedback: "❌ No es un error de referencia." },
    ],
    explanation: "Capturar `SyntaxError` con `try / catch` es la práctica segura al parsear datos externos.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás JSON.parse(): sintaxis estricta, reviver, primitivos y manejo de SyntaxError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá las reglas estrictas de formato JSON." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets válidos e inválidos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: JSON exige comillas dobles, sin comas finales y lanza SyntaxError si falla." };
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

function JsonParseChallenge() {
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
  parse: {
    emoji: "📥",
    title: "JSON.parse()",
    desc: "analiza una cadena JSON y devuelve un valor JS",
    color: "#38bdf8",
    code: 'const cfg = JSON.parse(\'{"tema":"oscuro"}\');\n// { tema: "oscuro" }',
    role: "Centro de esta página: convierte texto en formato JSON en un objeto, arreglo o primitivo de JavaScript.",
    extremo: "DESERIALIZACIÓN",
    accion: "PARSEA TEXTO JSON",
    retorno: "valor JS o SyntaxError",
    muta: "NO",
    costo: "O(n caracteres)",
  },
  stringify: {
    emoji: "📤",
    title: "JSON.stringify()",
    desc: "convierte un valor de JS en una cadena JSON",
    color: "#4ade80",
    code: 'const txt = JSON.stringify({ tema: "oscuro" });\n// \'{"tema":"oscuro"}\'',
    role: "Operación inversa de JSON.parse(): serializa estructuras de JavaScript a cadena JSON.",
    extremo: "SERIALIZACIÓN",
    accion: "CONVIERTE A STRING JSON",
    retorno: "string o undefined",
    muta: "NO",
    costo: "O(n propiedades)",
  },
  reviver: {
    emoji: "🔄",
    title: "reviver",
    desc: "función opcional para transformar valores al parsear",
    color: "#c084fc",
    code: 'JSON.parse(\'{"fecha":"2026-12-30"}\', (k, v) =>\n  k === "fecha" ? new Date(v) : v\n);',
    role: "Segundo parámetro opcional: se invoca para cada clave/valor y permite reconstruir tipos como Date.",
    extremo: "TRANSFORMACIÓN AL PARSEAR",
    accion: "REVIVE VALORES",
    retorno: "valor transformado",
    muta: "NO",
    costo: "O(n)",
  },
  tryCatch: {
    emoji: "🛡️",
    title: "try / catch",
    desc: "captura SyntaxError ante cadenas JSON inválidas",
    color: "#fbbf24",
    code: 'let data = null;\ntry { data = JSON.parse(raw); } catch (e) { /* manejar */ }',
    role: "Indispensable al leer entradas externas, respuestas malformadas o almacenamiento corrupto.",
    extremo: "MANEJO DE ERRORES",
    accion: "CAPTURA SYNTAXERROR",
    retorno: "control de flujo seguro",
    muta: "NO",
    costo: "O(1) sin error",
  },
};

function JsonParseConceptMap() {
  const [selected, setSelected] = useState("parse");

  const positions = {
    parse: { x: 330, y: 170 },
    stringify: { x: 40, y: 20 },
    reviver: { x: 620, y: 20 },
    tryCatch: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "parseConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-str", target: "stringify", sh: "l", th: "b", label: "operación inversa", color: "#4ade80", animated: true },
    { id: "e-rev", target: "reviver", sh: "r", th: "b", label: "2.º parámetro", color: "#c084fc" },
    { id: "e-tc", target: "tryCatch", sh: "b", th: "t", label: "protección ante error", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "parse",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "parse" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:json-parse") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:json-parse", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre JSON.parse() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function JsonParsePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📥</div>
        <div>
          <span className="push-hero-badge">📄 JSON</span>
          <h1 className="push-hero-title">JSON.parse()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>JSON.parse()</code> es un método estático del objeto <code>JSON</code> que analiza una cadena con formato JSON y construye el valor o estructura de JavaScript (objeto, arreglo, número, booleano, cadena o <code>null</code>) que describe, admitiendo opcionalmente una función <code>reviver</code> para transformar los valores resultantes.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el analizador inverso a <code>JSON.stringify()</code>: toma texto estructurado en JSON y lo convierte en datos manipulables en JavaScript. Si la cadena no cumple las reglas estrictas de JSON, lanza un <code>SyntaxError</code>.
        </p>
        <CodeBlock code={'const jsonStr = \'{"producto":"Teclado","precio":35.5}\';\nconst obj = JSON.parse(jsonStr);\nconsole.log(obj.producto, obj.precio); // "Teclado" 35.5'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Leer y transformar respuestas JSON provenientes de APIs HTTP o servidores.</li>
          <li>Recuperar objetos o arreglos guardados como texto en <code>localStorage</code> o archivos.</li>
          <li>Reconstruir estructuras de datos o convertir campos específicos usando <code>reviver</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Valida la cadena <code>text</code> según la gramática JSON (comillas dobles, sin comas finales, tipos JSON válidos), crea la estructura en memoria y, si se proporciona <code>reviver</code>, aplica la función para cada par clave-valor antes de retornar el resultado.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>text, reviver</code></p>
            <p className="param-note">
              <code>text</code>: cadena con formato JSON a analizar. <code>reviver</code> (opcional): función <code>(key, value) =&gt; newValue</code> para transformar valores.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object | Array | Primitivo</code></p>
            <p className="param-note">
              El valor reconstruido en JavaScript; lanza <code>SyntaxError</code> si <code>text</code> no es JSON válido.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o escribí una cadena JSON para ver qué estructura devuelve o qué <code>SyntaxError</code> ocurre si el formato es inválido.
        </p>
        <JsonParseSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <JsonParseExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de parseo de string JSON a objeto JS</h3>
        <JsonParseDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Parsear un objeto y un arreglo JSON</h4>
            <CodeBlock code={'const usuario = JSON.parse(\'{"id":1,"activo":true}\');\nconst notas = JSON.parse(\'[15, 18, 20]\');'} />
          </div>
          <div className="example-item">
            <h4>2. Uso de reviver para transformar un campo</h4>
            <CodeBlock code={'const raw = \'{"cantidad":"4","precio":"12.5"}\';\nconst item = JSON.parse(raw, (k, v) =>\n  k === "cantidad" || k === "precio" ? Number(v) : v\n);'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: parsear sin try / catch</h4>
            <CodeBlock code={'function parseSeguro(str) {\n  try {\n    return JSON.parse(str);\n  } catch {\n    return null;\n  }\n}'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir sintaxis de objeto JS con JSON</strong>
              En JSON las claves van con comillas dobles (<code>"clave"</code>) y no se admiten comillas simples ni comas finales.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No proteger con try / catch datos externos</strong>
              Si el texto viene de una API, archivo o usuario y tiene un error de formato, <code>JSON.parse()</code> lanzará <code>SyntaxError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que Date o funciones se restauren solas</strong>
              JSON no tiene tipo <code>Date</code> ni funciones; las fechas suelen llegar como strings y podés convertirlas con <code>reviver</code>.
            </div>
          </div>
        </div>

        <JsonParseChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Consumo de APIs y respuestas HTTP:</strong> convertir el cuerpo JSON recibido en objetos y arreglos de trabajo.</li>
          <li><Briefcase size={14} /> <strong>Hidratación de estado local:</strong> recuperar datos persistidos en <code>localStorage</code> al iniciar la aplicación.</li>
          <li><Briefcase size={14} /> <strong>Normalización de campos al leer:</strong> usar <code>reviver</code> para convertir fechas o números serializados como texto.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <JsonParseConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>JSON.parse()</code> es como <strong>desarmar y leer una caja plana con instrucciones estandarizadas</strong>: revisa que todas las piezas y etiquetas cumplan el formato y vuelve a armar el mueble como un objeto real listo para usar en JavaScript.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse" target="_blank" rel="noreferrer">
              JSON.parse()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify" target="_blank" rel="noreferrer">
              JSON.stringify()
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