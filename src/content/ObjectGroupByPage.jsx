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
import "./ObjectGroupByPage.css";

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
function GroupByFlowNode({ data }) {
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

function GroupByConceptNode({ data }) {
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

const nodeTypes = { gbFlow: GroupByFlowNode, gbConcept: GroupByConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_GROUP_BY_CASES = [
  {
    id: "GROUP_BY_TYPE",
    tag: "AGRUPAR POR CLAVE",
    title: "Object.groupBy(items, (x) => x.tipo)",
    code: "const items = [\n  { nombre: 'manzana', tipo: 'fruta' },\n  { nombre: 'pan', tipo: 'panaderia' },\n  { nombre: 'pera', tipo: 'fruta' },\n];\n// { fruta: [...], panaderia: [...] }",
    run: () => {
      const items = [
        { nombre: "manzana", tipo: "fruta" },
        { nombre: "pan", tipo: "panaderia" },
        { nombre: "pera", tipo: "fruta" },
      ];
      const res = Object.groupBy(items, (x) => x.tipo);
      const summary = Object.fromEntries(
        Object.entries(res).map(([k, arr]) => [k, arr.map((e) => e.nombre)])
      );
      return {
        trap: false,
        value: JSON.stringify(summary),
        detail: `${Object.keys(res).length} grupos creados`,
      };
    },
    note: "Agrupa cada elemento del iterable en un arreglo bajo la clave devuelta por el callback, sin mutar items.",
  },
  {
    id: "NULL_PROTO_RETURN",
    tag: "PROTOTIPO NULO",
    title: "Object.getPrototypeOf(Object.groupBy(...)) === null",
    code: "const grupos = Object.groupBy([10, 20], (n) => (n >= 15 ? 'alto' : 'bajo'));\n// Object.getPrototypeOf(grupos) es null (no hereda de Object.prototype)",
    run: () => {
      const grupos = Object.groupBy([10, 20], (n) => (n >= 15 ? "alto" : "bajo"));
      const isNullProto = Object.getPrototypeOf(grupos) === null;
      return {
        trap: false,
        value: `prototipoNulo: ${String(isNullProto)} | claves: ${JSON.stringify(Object.keys(grupos))}`,
        detail: "Objeto sin Object.prototype",
      };
    },
    note: "Caso clave: el objeto devuelto por Object.groupBy() tiene prototipo nulo (null), por lo que no hereda de Object.prototype.",
  },
  {
    id: "COERCE_KEY",
    tag: "COERCIÓN DE CLAVE",
    title: "Callback devuelve número / booleano -> clave string",
    code: "const res = Object.groupBy([1, 2, 3], (n) => n % 2 === 0);\n// Claves resultantes: 'false' (para 1, 3) y 'true' (para 2)",
    run: () => {
      const res = Object.groupBy([1, 2, 3], (n) => n % 2 === 0);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: "Claves convertidas a string",
      };
    },
    note: "Si el callback devuelve un valor que no es string ni Symbol, se convierte a string para usarse como clave de propiedad.",
  },
  {
    id: "INVALID_ARGS_TRAP",
    tag: "NO ITERABLE / SIN CALLBACK",
    title: "Object.groupBy(null, fn) / Object.groupBy([1], null)",
    code: "// Si items es null/undefined/no iterable o callbackFn no es función -> TypeError\nObject.groupBy(null, (x) => x); // TypeError",
    run: () => ({
      trap: true,
      value: "TypeError (iterable o callbackFn inválido)",
      detail: "Exige iterable y función",
    }),
    note: "Caso trampa: pasar null/undefined o un callback que no sea función lanza TypeError.",
  },
];

function ObjectGroupBySimulator() {
  const [selectedId, setSelectedId] = useState("GROUP_BY_TYPE");
  const [simResult, setSimResult] = useState(() => OBJECT_GROUP_BY_CASES[0].run());

  const current = OBJECT_GROUP_BY_CASES.find((c) => c.id === selectedId) || OBJECT_GROUP_BY_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_GROUP_BY_CASES.find((c) => c.id === id) || OBJECT_GROUP_BY_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("GROUP_BY_TYPE");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_GROUP_BY_CASES.map((c) => (
            <button
              key={c.id}
              className={`fe-pill-btn ${selectedId === c.id ? "active" : ""}`}
              onClick={() => pickCase(c.id)}
            >
              {c.tag}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Elegí un escenario y evaluá <code>Object.groupBy(items, callbackFn)</code>:
          </div>

          <div className="ogb-cases-grid">
            {OBJECT_GROUP_BY_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ogb-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "grouped"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ogb-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "GRUPOS"}</span>
                  </div>
                  <div className="ogb-case-key">{c.title}</div>
                  <div className="ogb-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ogb-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.groupBy(items, callbackFn)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 13 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>Object</code> de prototipo nulo con arreglos por grupo, sin mutar <code>items</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.groupBy()
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value accent" style={{ fontSize: 10 }}>null-proto</span>
          <span className="state-desc">Objeto sin prototipo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(items, fn)</span>
          <span className="state-desc">Iterable y callback.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "ogb-trap" : "ogb-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "TypeError" : "Agrupado"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">No muta items.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · validar iterable y callbackFn", line: "const pedidos = [{ zona: 'norte', total: 30 }, { zona: 'norte', total: 45 }]; // inválidos -> TypeError" },
  { tag: "paso 2 · invocar callbackFn(element, index)", line: "// Obtiene la clave de grupo (string o Symbol; otros valores pasan a string)" },
  { tag: "paso 3 · insertar elemento en el arreglo del grupo", line: "// Crea el arreglo del grupo si aún no existe y agrega el elemento" },
  { tag: "paso 4 · retornar objeto de prototipo nulo", line: "// Devuelve un objeto con prototipo null (no hereda de Object.prototype)" },
];

function ObjectGroupByExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gb1", "gb2", "gb3", "gb4"];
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
      id: "gb1", type: "gbFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ENTRADA", title: "items, callbackFn", desc: "Verifica iterable y función; si no, lanza TypeError", color: "#38bdf8", state: stateOf("gb1") },
    },
    {
      id: "gb2", type: "gbFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CLAVE DE GRUPO", title: "callbackFn(el, i)", desc: "Retorna string o Symbol (otros valores se convierten a string)", color: "#fbbf24", state: stateOf("gb2") },
    },
    {
      id: "gb3", type: "gbFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CLASIFICAR", title: "Arreglo por grupo", desc: "Agrupa elementos bajo cada clave sin mutar items", color: "#4ade80", state: stateOf("gb3") },
    },
    {
      id: "gb4", type: "gbFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Prototipo nulo", desc: "Objeto con prototipo null y arreglos por grupo", color: "#c084fc", state: stateOf("gb4") },
    },
  ];

  const edges = [
    ["gb1", "gb2", "recorre elementos"],
    ["gb2", "gb3", "obtiene clave de grupo"],
    ["gb3", "gb4", "retorna grupos"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.groupBy()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo agrupa Object.groupBy()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.groupBy() devuelve un objeto de prototipo nulo sin mutar items"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE AGRUPACIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectGroupByDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Agrupando…" : "Simular Object.groupBy(items, fn)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ITERABLE</span>
            <span className="mut-side-title">items (intacto)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                Elementos sin mutar
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.groupBy()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧺 GRUPOS (NULL-PROTO)" : "⏳ AGRUPANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "{ g: [...] }" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.groupBy(items, fn) para ver que agrupa sin mutar items."}
        {phase === "running" && "⚙️ Evaluando callbackFn y clasificando elementos en grupos…"}
        {phase === "done" && "✅ Listo: Object.groupBy() devolvió un objeto con prototipo nulo y arreglos por grupo."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const nums = [1, 2, 3, 4];\nconst res = Object.groupBy(nums, (n) => (n % 2 === 0 ? 'par' : 'impar'));\nconsole.log(res.par, res.impar);",
    question: "¿Qué imprime `console.log(res.par, res.impar)`?",
    hint: "Los pares son [2, 4] y los impares son [1, 3].",
    options: [
      { text: "[2, 4] [1, 3]", correct: true, feedback: "✅ res.par es [2, 4] y res.impar es [1, 3]." },
      { text: "[1, 3] [2, 4]", correct: false, feedback: "❌ 2 y 4 cumplen n % 2 === 0 ('par'); 1 y 3 van a 'impar'." },
      { text: "2 2", correct: false, feedback: "❌ Cada propiedad del objeto devuelto contiene un arreglo con los elementos del grupo." },
      { text: "undefined undefined", correct: false, feedback: "❌ Tanto 'par' como 'impar' tienen elementos en nums." },
    ],
    explanation: "`Object.groupBy()` crea propiedades con arreglos de elementos para cada clave devuelta por el callback.",
  },
  {
    code: "const g = Object.groupBy(['a'], (x) => 'grupo');\nconsole.log(Object.getPrototypeOf(g));",
    question: "⚠️ Caso trampa: ¿cuál es el prototipo del objeto devuelto por `Object.groupBy()`?",
    hint: "Object.groupBy() devuelve un objeto con prototipo nulo (null).",
    options: [
      { text: "null (objeto de prototipo nulo)", correct: true, feedback: "✅ Object.groupBy() devuelve un objeto con prototipo nulo (null), sin heredar de Object.prototype." },
      { text: "Object.prototype", correct: false, feedback: "❌ No hereda de Object.prototype; su prototipo es null." },
      { text: "Array.prototype", correct: false, feedback: "❌ El retorno es un objeto de grupos (con arreglos adentro), no un Array." },
      { text: "undefined", correct: false, feedback: "❌ Object.getPrototypeOf(g) es null." },
    ],
    explanation: "El objeto retornado por `Object.groupBy()` tiene prototipo `null` para evitar colisiones con propiedades heredadas de `Object.prototype`.",
  },
  {
    code: "Object.groupBy(null, (x) => x);",
    question: "⚠️ Caso trampa: ¿qué ocurre si el primer argumento (`items`) es `null` o `undefined`?",
    hint: "Lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Si items es null, undefined o no iterable, Object.groupBy() lanza TypeError." },
      { text: "Devuelve {}", correct: false, feedback: "❌ No devuelve un objeto vacío; lanza TypeError." },
      { text: "Devuelve null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Ignora null y devuelve []", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.groupBy()` exige un iterable válido y lanza `TypeError` si `items` es `null` o `undefined`.",
  },
  {
    code: "Object.groupBy([1, 2, 3], null);",
    question: "⚠️ Caso trampa: ¿qué ocurre si `callbackFn` no es una función?",
    hint: "Lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Si callbackFn no es invocable (por ejemplo null o un número), Object.groupBy() lanza TypeError." },
      { text: "Agrupa todos los elementos bajo la clave 'undefined'", correct: false, feedback: "❌ No usa 'undefined' como clave; lanza TypeError al validar callbackFn." },
      { text: "Devuelve el mismo arreglo sin agrupar", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve {}", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.groupBy()` lanza `TypeError` si `callbackFn` no es una función.",
  },
  {
    code: "const res = Object.groupBy([10, 20], () => 42);\nconsole.log(Object.keys(res));",
    question: "¿Qué sucede cuando el callback devuelve un número como `42`?",
    hint: "Los valores distintos de string y Symbol se convierten a string para usarse como clave de propiedad.",
    options: [
      { text: 'Crea la clave string "42" con [10, 20]', correct: true, feedback: "✅ El valor devuelto por el callback se convierte a string ('42') para usarse como clave de propiedad." },
      { text: "Crea una clave numérica no enumerable", correct: false, feedback: "❌ Las claves de propiedad en el objeto se determinan convirtiendo el retorno a string (o Symbol)." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Devolver un número no lanza error; se convierte a string." },
      { text: "Omite ambos elementos", correct: false, feedback: "❌ Ambos elementos quedan agrupados bajo la clave '42'." },
    ],
    explanation: "Si `callbackFn` devuelve un valor que no es `string` ni `Symbol`, se convierte a `string` como clave de grupo.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.groupBy(items, callbackFn) el iterable items?",
    question: "¿`Object.groupBy(items, callbackFn)` modifica el arreglo o iterable `items`?",
    hint: "No, no muta items.",
    options: [
      { text: "No, no muta el iterable original", correct: true, feedback: "✅ Object.groupBy() no muta items." },
      { text: "Sí, reordena los elementos de items por grupo", correct: false, feedback: "❌ items conserva su orden y elementos originales." },
      { text: "Sí, vacía items", correct: false, feedback: "❌ No vacía items." },
      { text: "Solo muta si items es un Array", correct: false, feedback: "❌ Nunca muta items." },
    ],
    explanation: "`Object.groupBy()` no muta `items`.",
  },
  {
    code: "const g = Object.groupBy(['x'], () => 'cat');\nconsole.log(typeof g.hasOwnProperty);",
    question: "⚠️ Caso trampa: dado que `g` tiene prototipo `null`, ¿qué es `typeof g.hasOwnProperty` por defecto?",
    hint: "Al no heredar de Object.prototype, g no tiene método hasOwnProperty heredado (es 'undefined').",
    options: [
      { text: '"undefined" (no hereda Object.prototype.hasOwnProperty)', correct: true, feedback: "✅ Al tener prototipo null, g no hereda hasOwnProperty de Object.prototype (salvo que exista un grupo llamado 'hasOwnProperty')." },
      { text: '"function"', correct: false, feedback: "❌ g tiene prototipo null, por lo que no hereda métodos de Object.prototype." },
      { text: '"object"', correct: false, feedback: "❌ g no tiene una propiedad hasOwnProperty definida." },
      { text: '"boolean"', correct: false, feedback: "❌ typeof g.hasOwnProperty es 'undefined'." },
    ],
    explanation: "Como el objeto retornado por `Object.groupBy()` tiene prototipo `null`, no hereda `hasOwnProperty` ni `toString` de `Object.prototype`.",
  },
  {
    code: "// ¿Qué método estático conviene si necesitás claves que no sean strings/Symbols o un Map con métodos de Map?",
    question: "¿Qué método estático de `Object` o `Map` se suele usar cuando se quiere agrupar devolviendo un `Map`?",
    hint: "Map.groupBy().",
    options: [
      { text: "Map.groupBy()", correct: true, feedback: "✅ Map.groupBy() agrupa elementos en un Map en lugar de un objeto de prototipo nulo." },
      { text: "Object.assign()", correct: false, feedback: "❌ Object.assign() copia propiedades enumerables propias a un objeto destino." },
      { text: "Object.is()", correct: false, feedback: "❌ Object.is() compara si dos valores son el mismo valor." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve las claves propias enumerables de un objeto." },
    ],
    explanation: "`Object.groupBy()` devuelve un objeto de prototipo nulo, mientras que `Map.groupBy()` devuelve un `Map`.",
  },
  {
    code: "// ¿Qué contiene cada propiedad del objeto devuelto por Object.groupBy()?",
    question: "¿Qué valor se asocia a cada clave de grupo en el objeto devuelto por `Object.groupBy()`?",
    hint: "Un arreglo (Array) con los elementos que produjeron esa clave.",
    options: [
      { text: "Un arreglo con los elementos correspondientes a ese grupo", correct: true, feedback: "✅ Cada clave del objeto retornado apunta a un Array con los elementos que devolvieron esa clave en callbackFn." },
      { text: "El último elemento que coincidió con la clave", correct: false, feedback: "❌ Guarda todos los elementos del grupo en un arreglo, no solo el último." },
      { text: "La cantidad de elementos del grupo", correct: false, feedback: "❌ Guarda el arreglo de elementos, no su longitud." },
      { text: "Un Set de elementos", correct: false, feedback: "❌ Guarda un Array, no un Set." },
    ],
    explanation: "Cada propiedad del objeto retornado tiene asignado un `Array` con los elementos del grupo.",
  },
  {
    code: "// ¿Qué argumentos recibe callbackFn en Object.groupBy(items, callbackFn)?",
    question: "¿Qué argumentos recibe `callbackFn` en cada llamada?",
    hint: "El elemento actual (element) y su índice (index).",
    options: [
      { text: "(element, index)", correct: true, feedback: "✅ Object.groupBy() llama a callbackFn(element, index) para cada elemento del iterable." },
      { text: "(accumulator, element)", correct: false, feedback: "❌ Eso corresponde a Array.prototype.reduce()." },
      { text: "(key, value)", correct: false, feedback: "❌ callbackFn recibe el elemento actual y su índice." },
      { text: "Solo (index)", correct: false, feedback: "❌ El primer argumento es el elemento actual y el segundo es su índice." },
    ],
    explanation: "`callbackFn` se invoca con `(element, index)` para cada elemento de `items`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.groupBy(): agrupación por clave, prototipo nulo, coerción a string y casos TypeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de prototipo nulo, coerción de clave o argumentos inválidos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.groupBy(items, callbackFn) devuelve un objeto de prototipo nulo con arreglos por grupo, sin mutar items." };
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

function ObjectGroupByChallenge() {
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
  objectGroupBy: {
    emoji: "🧺",
    title: "Object.groupBy()",
    desc: "agrupa elementos de un iterable en un objeto de prototipo nulo según la clave devuelta por callbackFn",
    color: "#38bdf8",
    code: "const grupos = Object.groupBy(items, (x) => x.categoria);",
    role: "Centro de esta página: método estático de Object para agrupar elementos de un iterable en arreglos por clave.",
    extremo: "AGRUPACIÓN POR CLAVE",
    accion: "CLASIFICA ELEMENTOS",
    retorno: "Object (null-proto)",
    muta: "NO",
    costo: "O(n)",
  },
  nullProtoComp: {
    emoji: "🕳️",
    title: "Prototipo nulo (null)",
    desc: "el objeto retornado no hereda de Object.prototype, evitando colisiones con nombres de propiedades",
    color: "#4ade80",
    code: "Object.getPrototypeOf(Object.groupBy([], () => 'a')); // null",
    role: "Característica clave del retorno de Object.groupBy(): evita que claves de grupo choquen con métodos heredados.",
    extremo: "SIN PROTOTIPO",
    accion: "EVITA COLISIONES",
    retorno: "null prototype",
    muta: "NO",
    costo: "O(1)",
  },
  mapGroupByComp: {
    emoji: "🗺️",
    title: "Map.groupBy()",
    desc: "agrupa elementos devolviendo un Map en lugar de un objeto de prototipo nulo",
    color: "#fbbf24",
    code: "const mapaGrupos = Map.groupBy(items, (x) => x.grupo);",
    role: "Alternativa estática cuando se prefiere un Map o claves de cualquier tipo sin coerción a string.",
    extremo: "AGRUPACIÓN EN MAP",
    accion: "RETORNA MAP",
    retorno: "Map",
    muta: "NO",
    costo: "O(n)",
  },
  reduceComp: {
    emoji: "🔄",
    title: "Array.prototype.reduce()",
    desc: "forma manual tradicional de acumular grupos, reemplazada en muchos casos por Object.groupBy()",
    color: "#c084fc",
    code: "items.reduce((acc, el) => { /* agrupación manual */ }, {});",
    role: "Permite hacer agrupaciones personalizadas, pero Object.groupBy() expresa la intención de agrupar de forma más directa.",
    extremo: "ACUMULACIÓN MANUAL",
    accion: "REDUCE A UN VALOR",
    retorno: "acumulador",
    muta: "según callback",
    costo: "O(n)",
  },
};

function ObjectGroupByConceptMap() {
  const [selected, setSelected] = useState("objectGroupBy");

  const positions = {
    objectGroupBy: { x: 330, y: 170 },
    nullProtoComp: { x: 40, y: 20 },
    mapGroupByComp: { x: 620, y: 20 },
    reduceComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gbConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-np", target: "nullProtoComp", sh: "l", th: "b", label: "prototipo del retorno", color: "#4ade80", animated: true },
    { id: "e-mg", target: "mapGroupByComp", sh: "r", th: "b", label: "variante con Map", color: "#fbbf24" },
    { id: "e-rd", target: "reduceComp", sh: "b", th: "t", label: "alternativa manual", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectGroupBy",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectGroupBy" || selected === e.target ? 2.2 : 1.2,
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
            ["Retorno / Tipo", info.retorno],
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-group-by") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-group-by", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.groupBy() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectGroupByPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧺</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.groupBy()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.groupBy()</code> agrupa los elementos de un iterable dado según los valores de cadena devueltos por una función de devolución de llamada (<em>callback</em>) proporcionada.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que clasifica los elementos de un iterable en arreglos dentro de un objeto con prototipo nulo (<code>null</code>), usando como clave el valor (convertido a <code>string</code> si no es <code>string</code> ni <code>Symbol</code>) que devuelve <code>callbackFn</code> para cada elemento, sin mutar el iterable.
        </p>
        <CodeBlock code={"const personas = [\n  { nombre: 'Ana', rol: 'admin' },\n  { nombre: 'Luis', rol: 'user' },\n  { nombre: 'Sofía', rol: 'admin' },\n];\nconsole.log(Object.groupBy(personas, (p) => p.rol));"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Agrupar registros o elementos por categoría, estado, rol o rango sin escribir acumulación manual</li>
          <li>Separar elementos en arreglos por clave de forma legible y sin mutar el iterable de entrada</li>
          <li>Obtener un objeto de grupos sin prototipo heredado para evitar colisiones con nombres de propiedades de <code>Object.prototype</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>items</code> (un iterable; si es <code>null</code>, <code>undefined</code> o no iterable, lanza <code>TypeError</code>) y <code>callbackFn</code> (una función que recibe <code>(element, index)</code>; si no es función, lanza <code>TypeError</code>). Recorre <code>items</code> en orden, toma la clave devuelta por <code>callbackFn</code> (coercionada a <code>string</code> si no es <code>string</code> ni <code>Symbol</code>) y agrega cada elemento al arreglo correspondiente en un nuevo objeto de prototipo nulo, sin mutar <code>items</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>items, callbackFn</code></p>
            <p className="param-note">
              <code>items</code> es un iterable a agrupar; <code>callbackFn(element, index)</code> devuelve la clave de grupo (<code>string</code> o <code>Symbol</code>, o convertible a <code>string</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object (null-prototype)</code></p>
            <p className="param-note">
              Un objeto con prototipo <code>null</code> cuyas propiedades contienen arreglos con los elementos de cada grupo.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.groupBy()</code> agrupando elementos, verificando el prototipo nulo, la coerción de claves y el caso trampa con argumentos inválidos.
        </p>
        <ObjectGroupBySimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectGroupByExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de agrupación sin mutación</h3>
        <ObjectGroupByDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Agrupar elementos por propiedad</h4>
            <CodeBlock code={"const tareas = [\n  { id: 1, estado: 'pendiente' },\n  { id: 2, estado: 'hecha' },\n  { id: 3, estado: 'pendiente' },\n];\nconst porEstado = Object.groupBy(tareas, (t) => t.estado);"} />
          </div>
          <div className="example-item">
            <h4>2. Agrupar por condición calculada</h4>
            <CodeBlock code={"const edades = [12, 25, 17, 40];\nconst grupos = Object.groupBy(edades, (e) => (e >= 18 ? 'mayor' : 'menor'));\n// { menor: [12, 17], mayor: [25, 40] }"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: prototipo nulo o argumentos inválidos</h4>
            <CodeBlock code={"const g = Object.groupBy([1], () => 'ok');\n// Object.getPrototypeOf(g) === null\n// Object.groupBy(null, (x) => x); // TypeError\n// Object.groupBy([1], null); // TypeError"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que el objeto retornado hereda de Object.prototype</strong>
              <code>Object.groupBy()</code> devuelve un objeto con prototipo <code>null</code>, por lo que no tiene métodos heredados como <code>hasOwnProperty</code> o <code>toString</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar items no iterable o un callbackFn que no es función</strong>
              <code>Object.groupBy()</code> lanza <code>TypeError</code> si <code>items</code> es <code>null</code>/<code>undefined</code>/no iterable o si <code>callbackFn</code> no es invocable.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Ignorar la coerción de claves no-string / no-Symbol</strong>
              Si <code>callbackFn</code> devuelve otro tipo (como número o booleano), se convierte a <code>string</code> al usarse como clave de grupo.
            </div>
          </div>
        </div>

        <ObjectGroupByChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Clasificación de datos en vistas o tableros:</strong> agrupar ítems por estado, categoría o prioridad para renderizar secciones.</li>
          <li><Briefcase size={14} /> <strong>Agrupación segura por claves dinámicas:</strong> usar un objeto de prototipo nulo cuando las claves provienen de datos externos.</li>
          <li><Briefcase size={14} /> <strong>Preprocesamiento sin mutación:</strong> organizar elementos de un arreglo o iterable en grupos sin alterar la colección original.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectGroupByConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.groupBy(items, fn)</code> es como <strong>repartir cartas de una baraja en canastas etiquetadas según la regla de <code>fn</code></strong>—creando cada canasta con su propio arreglo y sin tocar la baraja original—sobre una mesa limpia sin herencias de <code>Object.prototype</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy" target="_blank" rel="noreferrer">
              Object.groupBy()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.groupby)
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