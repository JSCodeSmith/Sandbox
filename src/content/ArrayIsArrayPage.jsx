import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, ShieldCheck, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayIsArrayPage.css";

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

/* ══════════════════════════════════════════════
   React Flow — nodos personalizados
   ══════════════════════════════════════════════ */
function IsArrayFlowNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && (
        <motion.div
          className="vflow-pulse"
          animate={{ opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      )}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function IsArrayConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer" }}>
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
      {data.isSelected && <div className="concept-selected-badge">👆 seleccionado</div>}
    </div>
  );
}

const nodeTypes = { isarrFlow: IsArrayFlowNode, isarrConcept: IsArrayConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const CANDIDATES = [
  { id: "arrNum", expr: "[10, 20, 30]", label: "[10, 20, 30]", value: [10, 20, 30], typeofStr: "object", isArr: true, note: "Arreglo literal" },
  { id: "arrEmpty", expr: "[]", label: "[]", value: [], typeofStr: "object", isArr: true, note: "Arreglo vacío sigue siendo Array" },
  { id: "newArr", expr: "new Array(3)", label: "new Array(3)", value: [undefined, undefined, undefined], typeofStr: "object", isArr: true, note: "Instancia creada con constructor Array" },
  { id: "arrayLike", expr: "{ 0: 'a', 1: 'b', length: 2 }", label: "{ 0:'a', length:2 }", value: { 0: "a", 1: "b", length: 2 }, typeofStr: "object", isArr: false, note: "Array-like (tiene length, pero NO es Array)" },
  { id: "plainObj", expr: "{ items: [1, 2] }", label: "{ items: [1,2] }", value: { items: [1, 2] }, typeofStr: "object", isArr: false, note: "Objeto plano (typeof === 'object', pero no es Array)" },
  { id: "strVal", expr: '"[1, 2, 3]"', label: '"[1, 2, 3]"', value: "[1, 2, 3]", typeofStr: "string", isArr: false, note: "String que parece arreglo" },
  { id: "setVal", expr: "new Set([1, 2])", label: "new Set([1, 2])", value: new Set([1, 2]), typeofStr: "object", isArr: false, note: "Set iterable, pero NO es Array" },
  { id: "nullVal", expr: "null", label: "null", value: null, typeofStr: "object", isArr: false, note: "null (typeof === 'object', pero NO es Array)" },
];

function IsArraySimulator() {
  const [selectedId, setSelectedId] = useState("arrayLike"); // arranque inmediato en caso trampa array-like
  const current = CANDIDATES.find((c) => c.id === selectedId) || CANDIDATES[0];

  const reset = () => {
    setSelectedId("arrayLike");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Candidatos */}
        <div className="isarr-presets">
          <span className="isarr-presets-label">Valor a inspeccionar:</span>
          {CANDIDATES.map((c) => (
            <button
              key={c.id}
              className={`isarr-preset-btn ${selectedId === c.id ? "active" : ""}`}
              onClick={() => setSelectedId(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Expresión */}
        <div className="isarr-expr-bar">
          <span className="isarr-expr-code">
            Array.isArray(<code>{current.expr}</code>)
          </span>
        </div>

        {/* Tarjeta visual de inspección */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Inspección de identidad de arreglo (no lee elementos ni muta el valor)
          </div>

          <div className="isarr-inspect-stage">
            <motion.div
              key={current.id}
              className={`isarr-candidate-card ${current.isArr ? "is-true" : "is-false"}`}
              initial={{ opacity: 0, scale: 0.94, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
            >
              <div className="isarr-cand-top">
                <span className="isarr-cand-expr">{current.expr}</span>
                <span className={`isarr-cand-badge ${current.isArr ? "yes" : "no"}`}>
                  {current.isArr ? "✓ ES ARRAY" : "✗ NO ES ARRAY"}
                </span>
              </div>
              <div className="isarr-cand-note">{current.note}</div>
              <div className="isarr-cand-compare">
                <span>
                  <code>typeof value</code> → <strong>&quot;{current.typeofStr}&quot;</strong>
                </span>
                <span>
                  <code>Array.isArray(value)</code> →{" "}
                  <strong className={current.isArr ? "isarr-txt-true" : "isarr-txt-false"}>
                    {String(current.isArr)}
                  </strong>
                </span>
              </div>
            </motion.div>
          </div>

          <div className="isarr-trace-line">
            {current.isArr ? (
              <>
                <code>Array.isArray({current.expr})</code> verifica la marca interna de arreglo y devuelve{" "}
                <strong className="isarr-txt-true">true</strong>.
              </>
            ) : (
              <>
                Aunque <code>typeof</code> sea <code>&quot;{current.typeofStr}&quot;</code> o tenga propiedades como{" "}
                <code>length</code>, <code>Array.isArray({current.expr})</code> devuelve{" "}
                <strong className="isarr-txt-false">false</strong>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div className={`isarr-return ${current.isArr ? "has" : "is-false"}`}>
          <div className="isarr-return-label">📤 Retorno booleano de Array.isArray()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              className="isarr-return-value"
              initial={{ opacity: 0, y: -10, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {String(current.isArr)}
            </motion.div>
          </AnimatePresence>
          <div className="isarr-return-type">
            typeof retorno → boolean · siempre retorna true o false (nunca lanza error)
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button
            className="sim-btn-primary"
            onClick={() => {
              const idx = CANDIDATES.findIndex((c) => c.id === selectedId);
              const next = CANDIDATES[(idx + 1) % CANDIDATES.length];
              setSelectedId(next.id);
            }}
          >
            <ShieldCheck size={14} /> Probar siguiente valor
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">typeof del valor</span>
          <span className="state-value accent" style={{ fontSize: 15 }}>
            &quot;{current.typeofStr}&quot;
          </span>
          <span className="state-desc">
            <code>typeof</code> da <code>&quot;object&quot;</code> para arrays, <code>null</code> y objetos.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span
            key={String(current.isArr)}
            className="state-value"
            initial={{ scale: 1.35, color: current.isArr ? "#4ade80" : "#f87171" }}
            animate={{ scale: 1, color: current.isArr ? "#4ade80" : "#f87171" }}
            transition={{ duration: 0.35 }}
          >
            {String(current.isArr)}
          </motion.span>
          <span className="state-desc">
            Retorno estrictamente <code>boolean</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">invocación</span>
          <span className="state-value" style={{ fontSize: 13.5, color: "#4a9eff" }}>
            Array.isArray(...)
          </span>
          <span className="state-desc">
            Método estático del constructor <code>Array</code>, no de <code>Array.prototype</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge isarr-st-${current.isArr ? "yes" : "no"}`}>
            {current.isArr ? "🟢 ES ARRAY (TRUE)" : "🔴 NO ES ARRAY (FALSE)"}
          </span>
          <span className="state-desc">
            {current.isArr
              ? "Confirmado como arreglo real."
              : "No es un arreglo real (retorna false)."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + DETECCIÓN
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · recibir", line: "Array.isArray(value) // método estático en Array (no en Array.prototype)" },
  { tag: "paso 2 · comprobar", line: "// comprueba si `value` es un Array real (incluso entre realms/iframes)" },
  { tag: "paso 3 · decidir", line: "if (esArrayReal) return true; else return false;" },
  { tag: "paso 4 · doble salida", line: "// salida A: value intacto | salida B: boolean (true / false)" },
];

function IsArrayExecutionFlow() {
  const [branch, setBranch] = useState("yes"); // yes | no
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isYes = branch === "yes";
  const path = isYes ? ["s1", "s2_yes", "outs"] : ["s1", "s2_no", "outs"];
  const lastStep = path.length - 1;
  const lineMap = [0, 1, 2, 3];

  const reset = () => {
    setStep(-1);
    setRunning(false);
  };

  const changeBranch = (b) => {
    setBranch(b);
    reset();
  };

  const run = () => {
    setStep(0);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 1000);
    return () => clearTimeout(t);
  }, [step, running, lastStep]);

  const keyOf = (id) => (id === "outOrig" || id === "outBool" ? "outs" : id);
  const stateOf = (id) => {
    const idx = path.indexOf(keyOf(id));
    if (idx === -1) return "idle skipped";
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "s1",
      type: "isarrFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · ENTRADA",
        title: isYes ? "Array.isArray([1, 2])" : "Array.isArray({ len: 2 })",
        desc: "no muta el argumento",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2_yes",
      type: "isarrFlow",
      position: { x: 15, y: 150 },
      data: {
        tag: "2A · ARRAY REAL",
        title: "Es instancia Array",
        desc: "válido en cualquier realm",
        color: "#4ade80",
        state: stateOf("s2_yes"),
      },
    },
    {
      id: "s2_no",
      type: "isarrFlow",
      position: { x: 315, y: 150 },
      data: {
        tag: "2B · NO ES ARRAY",
        title: "Objeto / primitivo / null",
        desc: "no es un Array real",
        color: "#f87171",
        state: stateOf("s2_no"),
      },
    },
    {
      id: "outOrig",
      type: "isarrFlow",
      position: { x: 45, y: 315 },
      data: {
        tag: "SALIDA A · VALOR",
        title: isYes ? "[1, 2] intacto" : "{ len: 2 } intacto",
        desc: "sin alteración",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outBool",
      type: "isarrFlow",
      position: { x: 310, y: 315 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isYes ? "return true" : "return false",
        desc: "booleano directo",
        color: isYes ? "#4ade80" : "#f87171",
        state: stateOf("outBool"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2_yes", "sí"],
    ["s1", "s2_no", "no"],
    ["s2_yes", "outOrig", ""],
    ["s2_yes", "outBool", ""],
    ["s2_no", "outOrig", ""],
    ["s2_no", "outBool", ""],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
    const onPath = idx !== -1 && path.includes(keyOf(s));
    const act = onPath && step === idx;
    const done = onPath && step > idx;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label: label || undefined,
      animated: act,
      style: {
        stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a",
        strokeWidth: act ? 2 : 1.4,
        opacity: onPath ? 1 : 0.22,
      },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const activeLine = step >= 0 ? lineMap[step] : -1;
  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <div className="isarr-toggle">
          <button className={isYes ? "on" : ""} onClick={() => changeBranch("yes")} disabled={running}>
            Caso true: Array.isArray([1, 2])
          </button>
          <button className={!isYes ? "on" : ""} onClick={() => changeBranch("no")} disabled={running}>
            Caso false: Array.isArray(&#123; len: 2 &#125;)
          </button>
        </div>
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Comprobando…" : "Ejecutar"}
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
            colorMode="dark"
            nodesDraggable={false}
            nodesConnectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="exec-code-panel">
          <div className="exec-code-header">🖥️ Flujo de detección de Array.isArray()</div>
          {SEQ_CODE.map((l, i) => (
            <div
              key={i}
              className={`exec-line ${activeLine === i ? "active" : ""} ${activeLine > i ? "done" : ""}`}
            >
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code">{l.line}</span>
            </div>
          ))}

          {/* Tabla rápida de detección */}
          <div className="isarr-check-strip">
            <div className="isarr-check-title">🛡️ Comparación rápida con typeof</div>
            <div className="isarr-check-rows">
              <div className="isarr-check-row">
                <code>[1, 2]</code>
                <span>typeof: &quot;object&quot;</span>
                <strong className="isarr-txt-true">isArray: true</strong>
              </div>
              <div className="isarr-check-row">
                <code>&#123; 0: &apos;a&apos;, length: 1 &#125;</code>
                <span>typeof: &quot;object&quot;</span>
                <strong className="isarr-txt-false">isArray: false</strong>
              </div>
              <div className="isarr-check-row">
                <code>null</code>
                <span>typeof: &quot;object&quot;</span>
                <strong className="isarr-txt-false">isArray: false</strong>
              </div>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && isYes && "✅ Doble salida: valor intacto + retorno = true"}
            {finished && !isYes && "✅ Doble salida: valor intacto + retorno = false"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS CON PISTA (Casos trampa)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const similarArreglo = { 0: "x", 1: "y", length: 2 };\nconsole.log(Array.isArray(similarArreglo));`,
    question: "⚠️ Caso trampa: ¿qué devuelve `Array.isArray(similarArreglo)`?",
    hint: "Tener índices numéricos y propiedad `length` (array-like) no convierte un objeto en un Array real.",
    options: [
      { text: "false", correct: true, feedback: "✅ Es un objeto array-like, no una instancia de Array; devuelve `false`." },
      { text: "true", correct: false, feedback: "❌ Tener `length` no hace que un objeto plano sea un arreglo." },
      { text: "2", correct: false, feedback: "❌ Array.isArray() devuelve un booleano, no la propiedad length." },
      { text: "undefined", correct: false, feedback: "❌ Siempre devuelve true o false." },
    ],
    explanation: "Los objetos array-like (como `{ length: 2 }`) no son arreglos reales y `Array.isArray()` retorna `false`.",
  },
  {
    code: `console.log(typeof [1, 2, 3], Array.isArray([1, 2, 3]));`,
    question: "¿Qué imprime `typeof [1, 2, 3]` frente a `Array.isArray([1, 2, 3])`?",
    hint: "`typeof` sobre un arreglo devuelve `\"object\"`; `Array.isArray()` confirma que es un arreglo.",
    options: [
      { text: '"object"   ·   true', correct: true, feedback: '✅ `typeof` devuelve "object" y `Array.isArray()` devuelve `true`.' },
      { text: '"array"   ·   true', correct: false, feedback: "❌ En JavaScript `typeof []` no devuelve 'array', sino 'object'." },
      { text: '"object"   ·   false', correct: false, feedback: "❌ `[1, 2, 3]` sí es un arreglo." },
      { text: '"array"   ·   false', correct: false, feedback: "❌ Ninguno de los dos valores coincide." },
    ],
    explanation: "`typeof` no distingue arreglos de otros objetos (`\"object\"`); por eso se usa `Array.isArray()`.",
  },
  {
    code: `console.log(Array.isArray([]));`,
    question: "¿Qué devuelve `Array.isArray([])` sobre un arreglo vacío?",
    hint: "Que tenga 0 elementos no cambia su tipo como arreglo.",
    options: [
      { text: "true", correct: true, feedback: "✅ `[]` es un arreglo vacío, por lo que `Array.isArray([])` retorna `true`." },
      { text: "false", correct: false, feedback: "❌ Un arreglo vacío sigue siendo un arreglo." },
      { text: "0", correct: false, feedback: "❌ No devuelve su longitud." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "`Array.isArray([])` devuelve `true` aunque el arreglo no tenga elementos.",
  },
  {
    code: `console.log(Array.isArray(null), Array.isArray(undefined));`,
    question: "¿Qué devuelven `Array.isArray(null)` y `Array.isArray(undefined)`?",
    hint: "Ni `null` ni `undefined` son arreglos (y `Array.isArray()` no lanza error con ellos).",
    options: [
      { text: "false   ·   false", correct: true, feedback: "✅ Ambos devuelven `false` de forma segura." },
      { text: "false   ·   TypeError", correct: false, feedback: "❌ `Array.isArray(undefined)` no arroja TypeError; retorna `false`." },
      { text: "true   ·   false", correct: false, feedback: "❌ `null` no es un arreglo." },
      { text: "undefined   ·   undefined", correct: false, feedback: "❌ Siempre retorna booleanos." },
    ],
    explanation: "`Array.isArray()` acepta cualquier valor y devuelve `false` para `null`, `undefined`, primitivos y objetos no-array.",
  },
  {
    code: `console.log(Array.isArray("[1, 2, 3]"));`,
    question: "⚠️ Caso trampa: ¿qué devuelve `Array.isArray(\"[1, 2, 3]\")`?",
    hint: "Está entre comillas: es un `string`, no un arreglo.",
    options: [
      { text: "false", correct: true, feedback: '✅ `"[1, 2, 3]"` es una cadena de texto (`string`), no un arreglo.' },
      { text: "true", correct: false, feedback: "❌ Que el texto parezca un arreglo no lo convierte en un Array." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ No parsea JSON ni devuelve el arreglo." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un booleano, no el nombre del tipo." },
    ],
    explanation: "Un string que contiene corchetes sigue siendo un `string`, por lo que `Array.isArray()` devuelve `false`.",
  },
  {
    code: `console.log(Array.isArray(new Array(4)));`,
    question: "¿Qué devuelve `Array.isArray(new Array(4))`?",
    hint: "Fue creado con el constructor `Array`.",
    options: [
      { text: "true", correct: true, feedback: "✅ `new Array(4)` crea un arreglo de longitud 4; `Array.isArray()` retorna `true`." },
      { text: "false", correct: false, feedback: "❌ Sí es un arreglo real." },
      { text: "4", correct: false, feedback: "❌ Retorna `true`, no la longitud." },
      { text: "undefined", correct: false, feedback: "❌ Retorna `true`." },
    ],
    explanation: "Tanto literales `[]` como `new Array(...)` o `Array.of(...)` son reconocidos como `true` por `Array.isArray()`.",
  },
  {
    code: `const arr = [1, 2];\nconsole.log(typeof arr.isArray);`,
    question: "⚠️ Caso trampa: ¿qué imprime `typeof [1, 2].isArray`?",
    hint: "`isArray` es un método estático de `Array`, no de `Array.prototype`.",
    options: [
      { text: '"undefined"', correct: true, feedback: '✅ `[1, 2].isArray` es `undefined`; se invoca como `Array.isArray(arr)`, no `arr.isArray()`.' },
      { text: '"function"', correct: false, feedback: "❌ No existe en las instancias de arreglo (`Array.prototype`)." },
      { text: '"boolean"', correct: false, feedback: "❌ `isArray` no es una propiedad booleana de la instancia." },
      { text: '"object"', correct: false, feedback: "❌ No es un objeto." },
    ],
    explanation: "`isArray()` pertenece al constructor `Array` (`Array.isArray(x)`), no a los arreglos individuales.",
  },
  {
    code: `console.log(Array.isArray(new Set([1, 2, 3])));`,
    question: "¿Qué devuelve `Array.isArray(new Set([1, 2, 3]))`?",
    hint: "Un `Set` es iterable, pero es una colección distinta de `Array`.",
    options: [
      { text: "false", correct: true, feedback: "✅ `Set` no es un arreglo; `Array.isArray()` devuelve `false`." },
      { text: "true", correct: false, feedback: "❌ `new Set(...)` es una instancia de Set, no de Array." },
      { text: "3", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; retorna `false`." },
    ],
    explanation: "Ser iterable (como `Set`, `Map` o `string`) no significa ser un `Array`.",
  },
  {
    code: `function demo() {\n  return Array.isArray(arguments);\n}\nconsole.log(demo(1, 2));`,
    question: "¿Qué devuelve `Array.isArray(arguments)` dentro de una función tradicional?",
    hint: "`arguments` es un objeto array-like, no un arreglo real.",
    options: [
      { text: "false", correct: true, feedback: "✅ `arguments` es array-like pero no es un Array; `Array.isArray(arguments)` devuelve `false`." },
      { text: "true", correct: false, feedback: "❌ `arguments` no hereda de `Array.prototype` ni es un Array real." },
      { text: "2", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Retorna `false`." },
    ],
    explanation: "`arguments` es array-like, por lo que `Array.isArray(arguments)` retorna `false` (a diferencia de un parámetro rest `...args`).",
  },
  {
    code: `function restDemo(...args) {\n  return Array.isArray(args);\n}\nconsole.log(restDemo(1, 2));`,
    question: "¿Qué devuelve `Array.isArray(args)` cuando `args` es un parámetro rest (`...args`)?",
    hint: "A diferencia de `arguments`, un parámetro rest es una instancia real de `Array`.",
    options: [
      { text: "true", correct: true, feedback: "✅ `...args` es un arreglo real, por lo que `Array.isArray(args)` devuelve `true`." },
      { text: "false", correct: false, feedback: "❌ Los parámetros rest sí son arreglos reales." },
      { text: "[1, 2]", correct: false, feedback: "❌ `Array.isArray()` devuelve el booleano `true`." },
      { text: "undefined", correct: false, feedback: "❌ Retorna `true`." },
    ],
    explanation: "Los parámetros rest (`...args`) crean un `Array` genuino, por lo que `Array.isArray(args)` es `true`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.isArray() al 100%: array-likes, realms, typeof y llamadas estáticas." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la diferencia entre arrays reales, array-likes y typeof, y reintentá." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Probá el simulador y volvé a intentarlo." };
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
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            background: percentage >= 60 ? "#4ade80" : percentage >= 40 ? "#fbbf24" : "#f87171",
          }}
        />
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
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! No hay errores que repasar. 🎯</div>
      )}

      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function IsArrayChallenge() {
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
    if (current === CHALLENGES.length - 1) {
      setFinished(true);
      return;
    }
    setCurrent((c) => c + 1);
    setSelected(null);
    setAnswered(false);
    setShowHint(false);
  };

  const restart = () => {
    setCurrent(0);
    setSelected(null);
    setAnswered(false);
    setAnswers({});
    setShowHint(false);
    setFinished(false);
  };

  if (finished) return <GameOverScreen answers={answers} onRestart={restart} />;

  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <div className="challenge">
      <div className="challenge-header">
        <span className="challenge-counter">Reto {current + 1} / {CHALLENGES.length}</span>
        <div className="challenge-progress">
          {Object.keys(answers).length > 0 && (
            <span className="challenge-score">✓ {correctCount} / {Object.keys(answers).length}</span>
          )}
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
            <motion.div
              className="hint-box"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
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
  isArray: {
    emoji: "🛡️",
    title: "Array.isArray()",
    desc: "comprueba de forma fiable si es Array",
    code: `Array.isArray([1, 2, 3]);           // true\nArray.isArray({ length: 3 });      // false\nArray.isArray(null);               // false`,
    role: "Núcleo de esta página: método estático de Array que determina de forma segura si un valor es un arreglo real, devolviendo true o false.",
    ubicacion: "Estático (Array.*)",
    retorno: "boolean",
    iframes: "Seguro entre realms",
    muta: "NO",
  },
  typeofOp: {
    emoji: "🏷️",
    title: "typeof value",
    desc: "operador genérico de tipo primitivo/objeto",
    code: `typeof [1, 2]; // "object"\ntypeof null;   // "object"\ntypeof "abc";  // "string"`,
    role: "Operador de tipo: devuelve 'object' tanto para arreglos como para null y objetos planos, por lo que no basta para validar un arreglo.",
    ubicacion: "Operador unario",
    retorno: "string de tipo",
    iframes: "No distingue Array",
    muta: "NO",
  },
  instanceofOp: {
    emoji: "🔗",
    title: "x instanceof Array",
    desc: "comprueba prototipo en el realm actual",
    code: `[1, 2] instanceof Array; // true\n// puede fallar si viene de otro iframe/realm`,
    role: "Cadena de prototipos: evalúa si Array.prototype aparece en la cadena de prototipos, pero puede fallar entre distintos realms/iframes; Array.isArray() es más seguro.",
    ubicacion: "Operador binario",
    retorno: "boolean",
    iframes: "Sensible a realms",
    muta: "NO",
  },
  arrayFrom: {
    emoji: "🏭",
    title: "Array.from()",
    desc: "convierte array-like o iterable en Array",
    code: `const like = { 0: "a", 1: "b", length: 2 };\nArray.isArray(like);             // false\nArray.isArray(Array.from(like)); // true`,
    role: "Conversión a arreglo: Array.from() crea un Array real a partir de un objeto array-like o iterable; Array.isArray() verifica si ya lo es.",
    ubicacion: "Estático (Array.*)",
    retorno: "Array nuevo",
    iframes: "Crea Array local",
    muta: "NO (crea nuevo)",
  },
  arrayLike: {
    emoji: "📦",
    title: "Array-like / Set",
    desc: "tienen length o son iterables, no Array",
    code: `const set = new Set([1, 2]);\nArray.isArray(set); // false\nArray.isArray({ length: 1 }); // false`,
    role: "Falsos positivos habituales: objetos con length o colecciones como Set no son instancias de Array; Array.isArray() los rechaza con false.",
    ubicacion: "Otros tipos / objetos",
    retorno: "No aplica",
    iframes: "—",
    muta: "—",
  },
};

function IsArrayConceptMap() {
  const [selected, setSelected] = useState("isArray");

  const base = [
    { id: "isArray", position: { x: 330, y: 185 } },
    { id: "typeofOp", position: { x: 30, y: 20 } },
    { id: "instanceofOp", position: { x: 620, y: 20 } },
    { id: "arrayFrom", position: { x: 30, y: 350 } },
    { id: "arrayLike", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "isarrConcept",
    data: {
      emoji: CONCEPTS[n.id].emoji,
      title: CONCEPTS[n.id].title,
      desc: CONCEPTS[n.id].desc,
      isSelected: n.id === selected,
    },
  }));

  const lbl = (color) => ({
    labelStyle: { fill: color, fontSize: 11 },
    labelBgStyle: { fill: "#191919" },
  });

  const edges = [
    {
      id: "e-isarr-typeof",
      source: "isArray",
      sourceHandle: "l",
      target: "typeofOp",
      targetHandle: "b",
      label: "precisión vs. 'object'",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-isarr-inst",
      source: "isArray",
      sourceHandle: "r",
      target: "instanceofOp",
      targetHandle: "b",
      label: "fiable vs. instanceof",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-isarr-from",
      source: "isArray",
      sourceHandle: "l",
      target: "arrayFrom",
      targetHandle: "t",
      label: "valida vs. convierte",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-isarr-like",
      source: "isArray",
      sourceHandle: "r",
      target: "arrayLike",
      targetHandle: "t",
      label: "filtra falsos arreglos",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="isarr-concept">
      <div className="isarr-concept-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          colorMode="dark"
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_, node) => setSelected(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div className="isarr-detail">
        <div className="isarr-detail-header">
          <span className="isarr-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="isarr-detail-title">{info.title}</h3>
            <p className="isarr-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="isarr-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="isarr-meta-grid">
          {[
            ["Tipo / API", info.ubicacion],
            ["Retorno", info.retorno],
            ["Realms", info.iframes],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="isarr-meta-item">
              <span className="isarr-meta-label">{k}</span>
              <span className="isarr-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="isarr-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-isarray") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-isarray", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.isArray() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayIsArrayPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🛡️</div>
        <div>
          <span className="push-hero-badge">📄 Array (método estático)</span>
          <h1 className="push-hero-title">Array.isArray()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.isArray()</code> es un <strong>método estático</strong> de <code>Array</code> que determina si el
          valor pasado es un arreglo real (<code>Array</code>), devolviendo <code>true</code> si lo es o{" "}
          <code>false</code> en caso contrario.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Incorporado en ES5 (ECMAScript 5), es la forma estándar y confiable de comprobar si un valor es un arreglo
          en JavaScript. A diferencia de <code>typeof</code> (que devuelve <code>&quot;object&quot;</code> para
          arreglos, objetos y <code>null</code>) o de <code>instanceof Array</code> (que puede fallar si el arreglo
          proviene de otro <em>realm</em> como un <code>iframe</code>), <code>Array.isArray()</code> identifica
          arreglos de manera precisa y sin mutar el valor.
        </p>
        <CodeBlock
          code={`Array.isArray([1, 2, 3]);          // true\nArray.isArray({ length: 3 });     // false (array-like, no Array)\nArray.isArray("texto");             // false\nArray.isArray(null);              // false`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Validar entradas de funciones, respuestas JSON o datos externos antes de llamar a métodos de arreglo como <code>map()</code> o <code>filter()</code>.</li>
          <li>Distinguir un arreglo real de un objeto plano, un <code>Set</code>, un string o un objeto <em>array-like</em> con propiedad <code>length</code>.</li>
          <li>Evitar errores en tiempo de ejecución cuando una variable puede ser un arreglo o un único valor/objeto.</li>
          <li>Comprobar arreglos de forma segura incluso entre distintos contextos o <em>iframes</em>.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Se invoca directamente sobre el constructor <code>Array.isArray(value)</code> (no sobre una instancia como{" "}
          <code>arr.isArray()</code>). Evalúa si <code>value</code> es un arreglo real y retorna un{" "}
          <code>boolean</code> (<code>true</code> o <code>false</code>) sin modificar el argumento ni lanzar errores
          cuando se le pasa <code>null</code>, <code>undefined</code> o tipos primitivos.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="isarr-param-list">
              <li>
                <code>value</code> <strong>(obligatorio)</strong>: cualquier valor que se desea comprobar para saber si
                es un <code>Array</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>boolean</code> (<code>true</code> | <code>false</code>)</p>
            <p className="param-note">
              <code>true</code> si <code>value</code> es un <code>Array</code>; en caso contrario (incluyendo{" "}
              <code>null</code>, <code>undefined</code>, objetos <em>array-like</em>, <code>Set</code> o primitivos),{" "}
              <code>false</code>.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="isarr-subblock">
          <h3 className="isarr-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Seleccioná distintos candidatos (arreglos literales, <code>new Array</code>, objetos{" "}
            <em>array-like</em>, <code>Set</code>, strings o <code>null</code>) para comparar{" "}
            <code>typeof</code> frente al retorno booleano real de <code>Array.isArray()</code>.
          </p>
          <IsArraySimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de detección */}
        <div className="isarr-subblock">
          <h3 className="isarr-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de detección</h3>
          <p className="muted">
            Observá cómo <code>Array.isArray()</code> recibe el valor sin mutarlo, evalúa si es un arreglo real y
            entrega la <strong>doble salida</strong>: argumento intacto y retorno booleano.
          </p>
          <IsArrayExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Arreglos literales y creados con Array</h4>
            <CodeBlock code={`Array.isArray([1, 2, 3]);    // true\nArray.isArray([]);           // true\nArray.isArray(new Array(2)); // true`} />
          </div>
          <div className="example-item">
            <h4>2. Objetos array-like y objetos planos → false</h4>
            <CodeBlock code={`Array.isArray({ 0: "a", length: 1 }); // false\nArray.isArray({ a: 1 });              // false`} />
          </div>
          <div className="example-item">
            <h4>3. Primitivos, null y undefined → false</h4>
            <CodeBlock code={`Array.isArray("[1, 2]");  // false\nArray.isArray(42);        // false\nArray.isArray(null);      // false\nArray.isArray(undefined); // false`} />
          </div>
          <div className="example-item">
            <h4>4. Guardia segura antes de usar métodos de array</h4>
            <CodeBlock code={`function totalElementos(dato) {\n  return Array.isArray(dato) ? dato.length : 0;\n}`} />
          </div>
          <div className="example-item">
            <h4>5. Parámetro rest vs. arguments</h4>
            <CodeBlock code={`function conRest(...args) { return Array.isArray(args); } ...`} />

          </div>
          <div className="example-item">
            <h4>6. Diferencia con typeof</h4>
            <CodeBlock code={`const lista = ["JS", "SQL"];\ntypeof lista;         // "object"\nArray.isArray(lista); // true`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que un objeto con length es un Array</strong>
              Los objetos <em>array-like</em> (como <code>&#123; 0: &quot;a&quot;, length: 1 &#125;</code> o{" "}
              <code>arguments</code>) no son arreglos reales; <code>Array.isArray()</code> retorna{" "}
              <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confiar en typeof para detectar arreglos</strong>
              <code>typeof []</code> devuelve <code>&quot;object&quot;</code>, igual que <code>null</code> o{" "}
              <code>&#123;&#125;</code>. Usá <code>Array.isArray()</code> para comprobar si es arreglo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo como método de instancia (arr.isArray())</strong>
              <code>isArray()</code> es un <strong>método estático</strong> de <code>Array</code>, no de{" "}
              <code>Array.prototype</code>; siempre se escribe <code>Array.isArray(valor)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que un string como &quot;[1, 2]&quot; es un Array</strong>
              Una cadena de texto que contiene corchetes sigue siendo un <code>string</code>, por lo que{" "}
              <code>Array.isArray()</code> devuelve <code>false</code>.
            </div>
          </div>
        </div>

        <IsArrayChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Validación de payloads o APIs:</strong> comprobar que un campo esperado
            como arreglo realmente llegue como <code>Array</code> antes de iterarlo.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Normalización de argumentos flexibles:</strong> aceptar un único valor o un
            arreglo de valores y convertir solo lo necesario.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Manejo de colecciones DOM / array-like:</strong> saber cuándo un objeto
            necesita <code>Array.from()</code> antes de usar métodos propios de <code>Array</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Renderizado condicional en UI:</strong> verificar que una lista exista y
            sea un arreglo antes de mapear componentes.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>Array.isArray()</code> con <code>typeof</code>, <code>instanceof Array</code>,{" "}
          <code>Array.from()</code> y los objetos <em>array-like</em> o <code>Set</code>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para inspeccionar su ficha.
        </p>

        <IsArrayConceptMap />

        <div className="map-notes">
          <p>
            <strong>Operador typeof:</strong> devuelve <code>&quot;object&quot;</code> para arreglos y otros objetos;{" "}
            <code>Array.isArray()</code> confirma específicamente si es un arreglo.
          </p>
          <p>
            <strong>Operador instanceof Array:</strong> depende de la cadena de prototipos del <em>realm</em> actual;{" "}
            <code>Array.isArray()</code> funciona de forma fiable incluso entre distintos <em>realms</em> o{" "}
            <em>iframes</em>.
          </p>
          <p>
            <strong>Array.from():</strong> construye un nuevo <code>Array</code> a partir de un iterable o{" "}
            <em>array-like</em>; <code>Array.isArray()</code> verifica si un valor ya es un arreglo.
          </p>
          <p>
            <strong>Array-like y Set:</strong> pueden tener <code>length</code> o ser iterables sin ser arreglos;{" "}
            <code>Array.isArray()</code> devuelve <code>false</code> para ellos.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <ShieldCheck size={20} className="analogy-icon" />
          <p>
            <code>Array.isArray()</code> es como <strong>revisar el documento oficial de identidad del contenedor</strong>{" "}
            en vez de juzgarlo por su apariencia: aunque una caja tenga etiquetas numeradas o parezca una lista,
            solo recibe el sello <code>true</code> si es un auténtico <code>Array</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray"
              target="_blank"
              rel="noreferrer"
            >
              Array.isArray()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript — Array.isArray (ES5)
          </li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}