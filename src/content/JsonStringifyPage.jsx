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
import "./JsonStringifyPage.css";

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
function StringifyFlowNode({ data }) {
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

function StringifyConceptNode({ data }) {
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

const nodeTypes = { stringifyFlow: StringifyFlowNode, stringifyConcept: StringifyConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "usuario",
    label: "{ nombre, activo }",
    preview: '{ nombre: "Josué", activo: true, rol: "dev" }',
    value: { nombre: "Josué", activo: true, rol: "dev" },
    note: "Objeto serializado con comillas dobles en claves y strings.",
  },
  {
    id: "omitidos",
    label: "con undefined/fn",
    preview: '{ a: 1, b: undefined, fn: () => {} }',
    value: { a: 1, b: undefined, fn: () => {} },
    note: "Las propiedades con valor undefined o funciones dentro de un objeto se omiten.",
  },
  {
    id: "array",
    label: "[1, true, null]",
    preview: "[1, true, null, undefined]",
    value: [1, true, null, undefined],
    note: "En arrays, undefined se serializa como null para mantener la posición de índices.",
  },
  {
    id: "soloFn",
    label: "() => {}",
    preview: "() => {}",
    value: () => {},
    note: "Si el valor raíz es una función (o undefined/Symbol), JSON.stringify() devuelve undefined (no un string).",
  },
  {
    id: "primitivos",
    label: '"hola"',
    preview: '"hola"',
    value: "hola",
    note: "Un string primitivo queda envuelto en comillas dobles dentro del JSON resultante.",
  },
];

function JsonStringifySimulator() {
  const [presetId, setPresetId] = useState("usuario");
  const [space, setSpace] = useState(2);

  const currentPreset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
  const serialized = JSON.stringify(currentPreset.value, null, space);
  const isUndefinedReturn = serialized === undefined;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`fe-pill-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => setPresetId(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>JSON.stringify(valor, null, {space})</code>
          </div>

          <div className="js-eval-card">
            <div className="js-value-display">
              <span className="js-value-raw">{currentPreset.preview}</span>
              <span className="js-value-type">entrada JS · space = {space}</span>
            </div>
            <div className={`state-value state-badge ${isUndefinedReturn ? "js-undef" : "js-ok"}`}>
              {isUndefinedReturn ? "undefined" : 'string JSON'}
            </div>
          </div>

          <div className="js-checks-row">
            <div className="js-check-pill info">
              <span className="js-check-label">1. Comillas</span>
              <span className="js-check-val">Dobles ("...")</span>
            </div>
            <div className="js-check-pill warn">
              <span className="js-check-label">2. undefined / fn</span>
              <span className="js-check-val">Omitidos o null</span>
            </div>
            <div className={`js-check-pill ${isUndefinedReturn ? "warn" : "pass"}`}>
              <span className="js-check-label">3. Retorno</span>
              <span className="js-check-val">{isUndefinedReturn ? "undefined" : "string"}</span>
            </div>
          </div>

          <div className="js-controls-bar">
            <label className="muted" htmlFor="js-space"><code>space</code> (espacios):</label>
            <select
              id="js-space"
              className="js-space-select"
              value={space}
              onChange={(e) => setSpace(Number(e.target.value))}
            >
              <option value={0}>0 (compacto)</option>
              <option value={2}>2 espacios</option>
              <option value={4}>4 espacios</option>
            </select>
          </div>

          <div className="fe-args-line">{currentPreset.note}</div>
        </div>

        <div className={`pop-return ${!isUndefinedReturn ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de JSON.stringify()</div>
          <pre className="js-out-code">
            {isUndefinedReturn ? "undefined" : serialized}
          </pre>
          <div className="pop-return-type">
            Tipo de retorno: <code>{isUndefinedReturn ? "undefined" : "string"}</code> · Nunca muta el objeto original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => { setPresetId("usuario"); setSpace(2); }}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">tipo retorno</span>
          <motion.span
            key={String(isUndefinedReturn)}
            className={`state-value ${isUndefinedReturn ? "js-undef" : "js-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 16 }}
          >
            {isUndefinedReturn ? "undefined" : "string"}
          </motion.span>
          <span className="state-desc">Cadena JSON válida o undefined.</span>
        </div>
        <div className="state-card">
          <span className="state-label">indentación</span>
          <span className="state-value">{space}</span>
          <span className="state-desc">Espacios por nivel (0 a 10).</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta entrada</span>
          <span className="state-value" style={{ fontSize: 16 }}>NO</span>
          <span className="state-desc">Solo lee y serializa.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">3</span>
          <span className="state-desc">value, replacer, space.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · evaluar valor y método toJSON()", line: "// si el objeto define toJSON(), usa su valor devuelto" },
  { tag: "paso 2 · aplicar replacer (función o array)", line: "// filtra o transforma propiedades si se pasó replacer" },
  { tag: "paso 3 · omitir funciones, undefined y símbolos", line: "// en objetos se omiten; en arrays pasan a null" },
  { tag: "paso 4 · formatear con space y retornar string", line: "return jsonString; // o undefined si el valor raíz no es serializable" },
];

function JsonStringifyExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "s4"];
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
      id: "s1", type: "stringifyFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSPECCIONAR", title: "Leer valor y toJSON()", desc: "Invoca toJSON() si el objeto lo implementa (ej. Date)", color: "#38bdf8", state: stateOf("s1") },
    },
    {
      id: "s2", type: "stringifyFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · FILTRAR / MAPEAR", title: "Aplicar replacer", desc: "Selecciona claves o transforma valores si existe replacer", color: "#c084fc", state: stateOf("s2") },
    },
    {
      id: "s3", type: "stringifyFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · LIMPIEZA JSON", title: "Filtrar tipos no JSON", desc: "Omite funciones/undefined en objetos; lanza error en ciclos", color: "#fbbf24", state: stateOf("s3") },
    },
    {
      id: "s4", type: "stringifyFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return string JSON", desc: "Devuelve texto JSON formateado con space", color: "#4ade80", state: stateOf("s4") },
    },
  ];

  const edges = [
    ["s1", "s2", "valor normalizado"],
    ["s2", "s3", "claves procesadas"],
    ["s3", "s4", "cadena JSON"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#38bdf8" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de JSON.stringify()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el pipeline de serialización."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · serializa a string JSON sin mutar la entrada"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SERIALIZACIÓN (OBJETO -> STRING)
   ══════════════════════════════════════════════ */
function JsonStringifyDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Serializando…" : "Evaluar JSON.stringify({ id: 1, ok: true })"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧩 OBJETO EN MEMORIA</span>
            <span className="mut-side-title">estructura JS</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 14 }}>{"{ id: 1, ok: true }"}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">stringify()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📜 STRING JSON" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">texto serializado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? '\'{"id":1,"ok":true}\'' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Evaluar JSON.stringify({ id: 1, ok: true }) para ver cómo se convierte a texto JSON."}
        {phase === "running" && "⚙️ Convirtiendo claves y valores a formato JSON con comillas dobles…"}
        {phase === "done" && '✅ Devuelve \'{"id":1,"ok":true}\' como string, listo para enviar por red o guardar en almacenamiento.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log(JSON.stringify({ x: 10 }));',
    question: "¿Qué devuelve `JSON.stringify({ x: 10 })`?",
    hint: "En JSON las claves y strings van entre comillas dobles.",
    options: [
      { text: '\'{"x":10}\'', correct: true, feedback: '✅ Devuelve la cadena JSON \'{"x":10}\' con comillas dobles.' },
      { text: "{ x: 10 }", correct: false, feedback: "❌ Devuelve un string JSON, no un objeto literal." },
      { text: "undefined", correct: false, feedback: "❌ Los objetos con números son serializables." },
      { text: "SyntaxError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "`JSON.stringify()` produce una cadena JSON con comillas dobles en las claves.",
  },
  {
    code: 'console.log(JSON.stringify({ a: 1, b: undefined }));',
    question: "⚠️ Caso trampa: ¿qué devuelve `JSON.stringify({ a: 1, b: undefined })`?",
    hint: "Las propiedades cuyo valor es undefined se omiten dentro de objetos planos.",
    options: [
      { text: '\'{"a":1}\'', correct: true, feedback: '✅ La propiedad b con valor undefined se omite → \'{"a":1}\'.' },
      { text: '\'{"a":1,"b":null}\'', correct: false, feedback: "❌ En objetos se omite; en arrays se convierte a null." },
      { text: "undefined", correct: false, feedback: "❌ Solo la propiedad b es undefined; el objeto sí se serializa." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "En objetos, las propiedades con valores `undefined`, funciones o `Symbol` se omiten al serializar.",
  },
  {
    code: 'console.log(JSON.stringify([1, undefined, 2]));',
    question: "⚠️ Caso trampa: ¿qué devuelve `JSON.stringify([1, undefined, 2])`?",
    hint: "Dentro de un array, undefined se transforma en null para conservar el índice.",
    options: [
      { text: '"[1,null,2]"', correct: true, feedback: '✅ En arrays, undefined se serializa como null → "[1,null,2]".' },
      { text: '"[1,2]"', correct: false, feedback: "❌ A diferencia de los objetos, en arrays no se elimina el hueco." },
      { text: "undefined", correct: false, feedback: "❌ El array sí se serializa como string." },
      { text: '"[1,undefined,2]"', correct: false, feedback: "❌ undefined no es un valor válido en JSON." },
    ],
    explanation: "Dentro de un array, `undefined`, funciones y símbolos se convierten en `null`.",
  },
  {
    code: "console.log(JSON.stringify(() => {}));",
    question: "⚠️ Caso trampa: ¿qué devuelve `JSON.stringify(() => {})`?",
    hint: "Una función no es un tipo de dato válido en JSON.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Cuando el valor raíz es una función, JSON.stringify() retorna undefined." },
      { text: '"() => {}"', correct: false, feedback: "❌ No convierte funciones a string." },
      { text: '"{}"', correct: false, feedback: "❌ Una función no se serializa como objeto vacío." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError; devuelve undefined." },
    ],
    explanation: "Si pasás directamente una función, `undefined` o un `Symbol` como argumento principal, devuelve `undefined`.",
  },
  {
    code: "console.log(JSON.stringify([1, 2], null, 2));",
    question: "¿Qué hace el tercer argumento `2` en `JSON.stringify([1, 2], null, 2)`?",
    hint: "El tercer parámetro (space) controla la indentación con espacios.",
    options: [
      { text: "Formatea el string con saltos de línea e indentación de 2 espacios", correct: true, feedback: "✅ El parámetro space agrega saltos de línea e indentación legible." },
      { text: "Multiplica cada elemento por 2", correct: false, feedback: "❌ No modifica los valores numéricos." },
      { text: "Limita el array a 2 elementos", correct: false, feedback: "❌ No recorta elementos del array." },
      { text: "Convierte los números a base 2", correct: false, feedback: "❌ No cambia la base numérica." },
    ],
    explanation: "`space` define cuántos espacios (o qué cadena separadora) usar para indentar el JSON resultante.",
  },
  {
    code: 'console.log(JSON.stringify({ name: "Ana", age: 20 }, ["name"]));',
    question: "¿Qué devuelve `JSON.stringify({ name: \"Ana\", age: 20 }, [\"name\"])`?",
    hint: "Un array como replacer actúa como lista blanca de claves permitidas.",
    options: [
      { text: '\'{"name":"Ana"}\'', correct: true, feedback: '✅ Solo incluye las propiedades listadas en el array replacer ("name").' },
      { text: '\'{"name":"Ana","age":20}\'', correct: false, feedback: "❌ Filtra las claves según el array replacer." },
      { text: '\'{"age":20}\'', correct: false, feedback: "❌ Conserva 'name' y excluye 'age'." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el JSON filtrado." },
    ],
    explanation: "Cuando `replacer` es un array de strings, solo se serializan las propiedades cuyo nombre figure en ese array.",
  },
  {
    code: "const obj = {}; obj.self = obj;\nconsole.log(JSON.stringify(obj));",
    question: "⚠️ Caso trampa: ¿qué ocurre al ejecutar `JSON.stringify()` sobre un objeto con referencia circular?",
    hint: "Un ciclo infinito de referencias no puede representarse en JSON estándar.",
    options: [
      { text: "Lanza TypeError (circular structure)", correct: true, feedback: "✅ Las estructuras circulares lanzan TypeError." },
      { text: '\'{"self":{}}\'', correct: false, feedback: "❌ No corta ciclos automáticamente; lanza TypeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza una excepción TypeError." },
      { text: '"{}"', correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Si un objeto se referencia a sí mismo directa o indirectamente, `JSON.stringify()` lanza `TypeError`.",
  },
  {
    code: "console.log(typeof JSON.stringify(123));",
    question: "¿Qué devuelve `typeof JSON.stringify(123)`?",
    hint: "JSON.stringify() siempre produce una cadena de texto cuando es serializable.",
    options: [
      { text: '"string"', correct: true, feedback: '✅ JSON.stringify(123) retorna "123", cuyo typeof es "string".' },
      { text: '"number"', correct: false, feedback: "❌ El resultado ya es una cadena de texto." },
      { text: '"object"', correct: false, feedback: "❌ No devuelve un objeto." },
      { text: '"undefined"', correct: false, feedback: "❌ 123 es serializable y devuelve un string." },
    ],
    explanation: "`JSON.stringify(123)` devuelve `\"123\"`, de tipo `string`.",
  },
  {
    code: "console.log(JSON.stringify(true));",
    question: "¿Qué devuelve `JSON.stringify(true)`?",
    hint: "Los booleanos son primitivos válidos en JSON.",
    options: [
      { text: '"true"', correct: true, feedback: '✅ Devuelve la cadena "true".' },
      { text: "true", correct: false, feedback: "❌ Retorna un string 'true'." },
      { text: "1", correct: false, feedback: "❌ En JSON true se serializa como 'true'." },
      { text: "undefined", correct: false, feedback: "❌ Los booleanos son válidos en JSON." },
    ],
    explanation: "`JSON.stringify(true)` retorna el string `\"true\"`.",
  },
  {
    code: "console.log(JSON.stringify(null));",
    question: "¿Qué devuelve `JSON.stringify(null)`?",
    hint: "null es un valor válido y estándar en JSON.",
    options: [
      { text: '"null"', correct: true, feedback: '✅ Devuelve la cadena "null".' },
      { text: "null", correct: false, feedback: "❌ Retorna un string con el texto 'null'." },
      { text: "undefined", correct: false, feedback: "❌ null sí tiene representación directa en JSON." },
      { text: '"{}"', correct: false, feedback: "❌ Devuelve 'null'." },
    ],
    explanation: "`JSON.stringify(null)` devuelve la cadena `\"null\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás JSON.stringify(): retorno string, undefined/funciones, replacer, space y referencias circulares." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: serializa a string JSON y omite valores no JSON en objetos." };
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

function JsonStringifyChallenge() {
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
  stringify: {
    emoji: "📤",
    title: "JSON.stringify()",
    desc: "serializa un valor de JS a una cadena JSON",
    color: "#4ade80",
    code: 'const txt = JSON.stringify({ ok: true }); // \'{"ok":true}\'',
    role: "Centro de esta página: convierte objetos, arrays o primitivos de JavaScript en texto JSON.",
    extremo: "SERIALIZACIÓN",
    accion: "CONVIERTE A STRING JSON",
    retorno: "string o undefined",
    muta: "NO",
    costo: "O(n propiedades)",
  },
  parse: {
    emoji: "📥",
    title: "JSON.parse()",
    desc: "convierte una cadena JSON en un valor de JS",
    color: "#38bdf8",
    code: 'const obj = JSON.parse(\'{"ok":true}\'); // { ok: true }',
    role: "Operación inversa de JSON.stringify(): lee texto en formato JSON y reconstruye el objeto/valor en JavaScript.",
    extremo: "DESERIALIZACIÓN",
    accion: "PARSEA TEXTO JSON",
    retorno: "valor JS",
    muta: "NO",
    costo: "O(n caracteres)",
  },
  replacer: {
    emoji: "🎛️",
    title: "replacer",
    desc: "filtra claves (array) o transforma valores (función)",
    color: "#c084fc",
    code: 'JSON.stringify({ a: 1, b: 2 }, ["a"]); // \'{"a":1}\'',
    role: "Segundo argumento opcional de JSON.stringify() para controlar qué propiedades se incluyen o cómo se transforman.",
    extremo: "CONTROL DE CAMPOS",
    accion: "FILTRA O TRANSFORMA",
    retorno: "según función o array",
    muta: "NO",
    costo: "O(n)",
  },
  space: {
    emoji: "📐",
    title: "space",
    desc: "define indentación para hacer el JSON legible",
    color: "#fbbf24",
    code: 'JSON.stringify({ a: 1 }, null, 2);',
    role: "Tercer argumento opcional: agrega saltos de línea y espacios (o un prefijo de texto) para depuración o archivos legibles.",
    extremo: "FORMATO VISUAL",
    accion: "INDENTA SALIDA",
    retorno: "string formateado",
    muta: "NO",
    costo: "O(n)",
  },
};

function JsonStringifyConceptMap() {
  const [selected, setSelected] = useState("stringify");

  const positions = {
    stringify: { x: 330, y: 170 },
    parse: { x: 40, y: 20 },
    replacer: { x: 620, y: 20 },
    space: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "stringifyConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-parse", target: "parse", sh: "l", th: "b", label: "operación inversa", color: "#38bdf8", animated: true },
    { id: "e-rep", target: "replacer", sh: "r", th: "b", label: "2.º parámetro", color: "#c084fc" },
    { id: "e-sp", target: "space", sh: "b", th: "t", label: "3.º parámetro", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "stringify",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "stringify" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:json-stringify") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:json-stringify", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre JSON.stringify() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function JsonStringifyPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📤</div>
        <div>
          <span className="push-hero-badge">📄 JSON</span>
          <h1 className="push-hero-title">JSON.stringify()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>JSON.stringify()</code> es un método estático del objeto <code>JSON</code> que convierte un valor de JavaScript (objeto, arreglo o primitivo) en una <strong>cadena de texto en formato JSON</strong>, con opciones para filtrar/transformar valores (<code>replacer</code>) y dar formato legible con espacios (<code>space</code>).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el mecanismo estándar de serialización en JavaScript para transformar estructuras de datos en memoria en texto plano compatible con intercambio de información, APIs HTTP y almacenamiento. No modifica el valor original.
        </p>
        <CodeBlock code={'const orden = { id: 101, total: 49.5, pagado: true };\nconst textoJSON = JSON.stringify(orden);\nconsole.log(typeof textoJSON, textoJSON);\n// "string" \'{"id":101,"total":49.5,"pagado":true}\''} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Enviar datos estructurados en el cuerpo (<code>body</code>) de peticiones <code>fetch</code> o APIs REST.</li>
          <li>Guardar configuraciones, carritos o estados en <code>localStorage</code> o archivos de texto.</li>
          <li>Imprimir objetos de forma legible en consola o logs usando el parámetro <code>space</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recorre el valor de entrada, respeta el método <code>toJSON()</code> si existe, aplica <code>replacer</code> (si se indica), omite funciones/<code>undefined</code>/símbolos en objetos (o los convierte a <code>null</code> en arrays) y arma una cadena JSON con el espaciado indicado por <code>space</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value, replacer, space</code></p>
            <p className="param-note">
              <code>value</code>: valor a serializar. <code>replacer</code> (opcional): función o array de claves. <code>space</code> (opcional): espacios o prefijo para indentar.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String | undefined</code></p>
            <p className="param-note">
              Una cadena en formato JSON, o <code>undefined</code> si el valor raíz es una función, <code>undefined</code> o un <code>Symbol</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los distintos presets y cambiá la indentación (<code>space</code>) para ver cómo se serializa cada caso.
        </p>
        <JsonStringifySimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <JsonStringifyExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de serialización a string JSON</h3>
        <JsonStringifyDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Serialización compacta y con indentación (space)</h4>
            <CodeBlock code={'const item = { codigo: "A1", stock: 12 };\nJSON.stringify(item);          // \'{"codigo":"A1","stock":12}\'\nJSON.stringify(item, null, 2); // con 2 espacios y saltos de línea'} />
          </div>
          <div className="example-item">
            <h4>2. Filtrar claves con un array replacer</h4>
            <CodeBlock code={'const usuario = { id: 7, nombre: "Daya", passwordHash: "xyz" };\nJSON.stringify(usuario, ["id", "nombre"]);\n// \'{"id":7,"nombre":"Daya"}\''} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: propiedades undefined o referencias circulares</h4>
            <CodeBlock code={'JSON.stringify({ a: 1, extra: undefined }); // \'{"a":1}\'\n// Las referencias circulares (obj.self = obj) lanzan TypeError'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que conserva métodos o funciones</strong>
              Las funciones dentro de un objeto se omiten al serializar; JSON solo representa datos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No prever TypeError en ciclos de referencias</strong>
              Si un objeto apunta a sí mismo directa o indirectamente, <code>JSON.stringify()</code> lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el string JSON con el objeto original</strong>
              El resultado es una cadena de texto; para volver a acceder a sus propiedades como objeto usá <code>JSON.parse()</code>.
            </div>
          </div>
        </div>

        <JsonStringifyChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Envío de payloads a APIs:</strong> serializar objetos de pedidos, ventas o formularios en solicitudes HTTP.</li>
          <li><Briefcase size={14} /> <strong>Persistencia local en navegador:</strong> guardar y restaurar estados con <code>localStorage.setItem</code> y <code>JSON.parse</code>.</li>
          <li><Briefcase size={14} /> <strong>Depuración y registros:</strong> inspeccionar estructuras complejas con <code>JSON.stringify(data, null, 2)</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <JsonStringifyConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>JSON.stringify()</code> es como <strong>empacar un mueble armado en una caja plana con instrucciones</strong>: el mueble en memoria sigue intacto, pero se convierte en un paquete de texto estandarizado fácil de transportar por correo y volver a armar en el destino con <code>JSON.parse()</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify" target="_blank" rel="noreferrer">
              JSON.stringify()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse" target="_blank" rel="noreferrer">
              JSON.parse()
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