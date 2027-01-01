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
import "./ObjectFromEntriesPage.css";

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
function FromEntriesFlowNode({ data }) {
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

function FromEntriesConceptNode({ data }) {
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

const nodeTypes = { ofeFlow: FromEntriesFlowNode, ofeConcept: FromEntriesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_FROM_ENTRIES_CASES = [
  {
    id: "ARRAY_PAIRS",
    tag: "DESDE ARREGLO DE PARES",
    title: 'Object.fromEntries([["a", 1], ["b", 2]])',
    code: 'const pares = [["a", 1], ["b", 2]];\nconst obj = Object.fromEntries(pares);\n// { a: 1, b: 2 } (no muta pares)',
    run: () => {
      const pares = [["a", 1], ["b", 2]];
      const obj = Object.fromEntries(pares);
      return {
        trap: false,
        value: JSON.stringify(obj),
        detail: `${Object.keys(obj).length} propiedades creadas`,
      };
    },
    note: "Convierte un arreglo de pares [clave, valor] en un nuevo objeto sin mutar el arreglo de entrada.",
  },
  {
    id: "FROM_MAP",
    tag: "DESDE MAP",
    title: 'Object.fromEntries(new Map([["x", 10], ["y", 20]]))',
    code: 'const mapa = new Map([["x", 10], ["y", 20]]);\nconst obj = Object.fromEntries(mapa);\n// { x: 10, y: 20 }',
    run: () => {
      const mapa = new Map([["x", 10], ["y", 20]]);
      const obj = Object.fromEntries(mapa);
      return {
        trap: false,
        value: JSON.stringify(obj),
        detail: "Acepta cualquier iterable de pares",
      };
    },
    note: "Caso clave: Object.fromEntries() acepta cualquier iterable de pares [clave, valor], como un Map.",
  },
  {
    id: "DUP_KEYS",
    tag: "CLAVES REPETIDAS",
    title: 'Object.fromEntries([["rol", "lector"], ["rol", "admin"]])',
    code: 'const obj = Object.fromEntries([\n  ["rol", "lector"],\n  ["rol", "admin"],\n]);\n// { rol: "admin" } (la última entrada sobrescribe)',
    run: () => {
      const obj = Object.fromEntries([["rol", "lector"], ["rol", "admin"]]);
      return {
        trap: false,
        value: JSON.stringify(obj),
        detail: "Última clave sobrescribe",
      };
    },
    note: "Si aparecen entradas posteriores con la misma clave, su valor sobrescribe al anterior en el nuevo objeto.",
  },
  {
    id: "NON_ITERABLE_TRAP",
    tag: "NO ITERABLE / INVÁLIDO",
    title: "Object.fromEntries(null) / Object.fromEntries([123])",
    code: "// Si el argumento no es iterable o un elemento no es objeto/par válido -> TypeError\nObject.fromEntries(null); // TypeError",
    run: () => ({
      trap: true,
      value: "TypeError (no iterable o entrada inválida)",
      detail: "Requiere iterable de pares",
    }),
    note: "Caso trampa: pasar null, undefined, un número o un elemento que no tenga clave/valor lanza TypeError.",
  },
];

function ObjectFromEntriesSimulator() {
  const [selectedId, setSelectedId] = useState("ARRAY_PAIRS");
  const [simResult, setSimResult] = useState(() => OBJECT_FROM_ENTRIES_CASES[0].run());

  const current = OBJECT_FROM_ENTRIES_CASES.find((c) => c.id === selectedId) || OBJECT_FROM_ENTRIES_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_FROM_ENTRIES_CASES.find((c) => c.id === id) || OBJECT_FROM_ENTRIES_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("ARRAY_PAIRS");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_FROM_ENTRIES_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.fromEntries(iterable)</code>:
          </div>

          <div className="ofe-cases-grid">
            {OBJECT_FROM_ENTRIES_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ofe-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "built"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ofe-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "OBJETO"}</span>
                  </div>
                  <div className="ofe-case-key">{c.title}</div>
                  <div className="ofe-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ofe-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.fromEntries(iterable)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 15 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>Object</code> nuevo construido a partir de los pares <code>[clave, valor]</code>, sin mutar el iterable.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.fromEntries()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>Object</span>
          <span className="state-desc">Nuevo objeto.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(iterable)</span>
          <span className="state-desc">Pares [k, v].</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "ofe-trap" : "ofe-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "TypeError" : "Construido"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">No muta entrada.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · validar iterable de entrada", line: 'const entradas = [["nombre", "Ana"], ["activo", true]]; // no iterable -> TypeError' },
  { tag: "paso 2 · crear objeto destino vacío", line: "// Se inicializa un nuevo objeto plano" },
  { tag: "paso 3 · iterar pares [clave, valor] en orden", line: "// Asigna cada clave y valor; si una clave se repite, prevalece la última" },
  { tag: "paso 4 · retornar el nuevo objeto", line: 'const obj = Object.fromEntries(entradas); // { nombre: "Ana", activo: true }' },
];

function ObjectFromEntriesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["fe1", "fe2", "fe3", "fe4"];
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
      id: "fe1", type: "ofeFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ITERABLE DE ENTRADA", title: "iterable", desc: "Array, Map u otro iterable de pares; si no es iterable lanza TypeError", color: "#38bdf8", state: stateOf("fe1") },
    },
    {
      id: "fe2", type: "ofeFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · NUEVO OBJETO", title: "Objeto inicial", desc: "Se crea un nuevo objeto sin mutar la entrada", color: "#fbbf24", state: stateOf("fe2") },
    },
    {
      id: "fe3", type: "ofeFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ASIGNAR PARES", title: "[clave, valor]", desc: "Aplica cada par en orden; claves repetidas sobrescriben", color: "#4ade80", state: stateOf("fe3") },
    },
    {
      id: "fe4", type: "ofeFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO OBJETO", title: "Nuevo objeto", desc: "Devuelve el objeto construido", color: "#c084fc", state: stateOf("fe4") },
    },
  ];

  const edges = [
    ["fe1", "fe2", "lee pares [k, v]"],
    ["fe2", "fe3", "define propiedades"],
    ["fe3", "fe4", "retorna nuevo objeto"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.fromEntries()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo construye objetos Object.fromEntries()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.fromEntries() devuelve un nuevo objeto sin mutar la entrada"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSTRUCCIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectFromEntriesDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Construyendo…" : "Simular Object.fromEntries(pairs)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ITERABLE</span>
            <span className="mut-side-title">pares (intacto)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                [[&quot;k&quot;, &quot;v&quot;]] sin mutar
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.fromEntries()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧩 NUEVO OBJETO" : "⏳ CREANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? '{ k: "v" }' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.fromEntries(pairs) para ver que crea un objeto nuevo sin mutar la entrada."}
        {phase === "running" && "⚙️ Transformando pares [clave, valor] en propiedades del nuevo objeto…"}
        {phase === "done" && "✅ Listo: Object.fromEntries() devolvió un nuevo objeto sin mutar el iterable."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const pares = [["a", 1], ["b", 2]];\nconst obj = Object.fromEntries(pares);\nconsole.log(obj.a, obj.b);',
    question: "¿Qué imprime `console.log(obj.a, obj.b)` para `Object.fromEntries([[\"a\", 1], [\"b\", 2]])`?",
    hint: "Crea un nuevo objeto con la propiedad 'a' en 1 y 'b' en 2.",
    options: [
      { text: "1 2", correct: true, feedback: "✅ obj tiene { a: 1, b: 2 }, por lo que obj.a es 1 y obj.b es 2." },
      { text: "undefined undefined", correct: false, feedback: "❌ Cada par [clave, valor] se convierte en una propiedad del nuevo objeto." },
      { text: '"a" "b"', correct: false, feedback: "❌ Las claves son 'a' y 'b', y sus valores son 1 y 2." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Un arreglo de pares [clave, valor] es una entrada válida." },
    ],
    explanation: "`Object.fromEntries()` construye un nuevo objeto asignando cada par `[clave, valor]` como propiedad.",
  },
  {
    code: "Object.fromEntries(null);",
    question: "⚠️ Caso trampa: ¿qué ocurre al llamar `Object.fromEntries(null)` o `Object.fromEntries(123)`?",
    hint: "Lanza TypeError porque el argumento no es iterable.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Si el argumento no es iterable (como null, undefined o un número), Object.fromEntries() lanza TypeError." },
      { text: "Devuelve {}", correct: false, feedback: "❌ No devuelve un objeto vacío; lanza TypeError." },
      { text: "Devuelve null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.fromEntries()` exige un iterable y lanza `TypeError` si el argumento no lo es.",
  },
  {
    code: 'const m = new Map([["ciudad", "Lima"], ["pais", "Perú"]]);\nconst res = Object.fromEntries(m);\nconsole.log(res.ciudad, res.pais);',
    question: "¿Funciona `Object.fromEntries()` con un `Map`?",
    hint: "Sí, un Map es iterable y produce pares [clave, valor].",
    options: [
      { text: "Sí, devuelve { ciudad: 'Lima', pais: 'Perú' }", correct: true, feedback: "✅ Un Map es iterable y yield-ea pares [clave, valor], por lo que Object.fromEntries(m) produce { ciudad: 'Lima', pais: 'Perú' }." },
      { text: "No, solo acepta arreglos literales", correct: false, feedback: "❌ Acepta cualquier iterable de pares [clave, valor], incluido un Map." },
      { text: "Devuelve un nuevo Map", correct: false, feedback: "❌ Devuelve un Object, no un Map." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Map es iterable y compatible con Object.fromEntries()." },
    ],
    explanation: "`Object.fromEntries()` acepta cualquier iterable que entregue pares `[clave, valor]`, incluyendo instancias de `Map`.",
  },
  {
    code: 'const obj = Object.fromEntries([\n  ["estado", "borrador"],\n  ["estado", "publicado"],\n]);\nconsole.log(obj.estado);',
    question: "⚠️ Caso trampa: si hay dos entradas con la misma clave `\"estado\"`, ¿cuál prevalece?",
    hint: "La última entrada sobrescribe a la anterior.",
    options: [
      { text: '"publicado" (la entrada posterior sobrescribe a la anterior)', correct: true, feedback: "✅ Al recorrer las entradas en orden, la última entrada con la clave 'estado' sobrescribe el valor anterior ('publicado')." },
      { text: '"borrador" (la primera siempre gana)', correct: false, feedback: "❌ Las entradas posteriores sobrescriben a las anteriores." },
      { text: '["borrador", "publicado"]', correct: false, feedback: "❌ Reemplaza el valor de la clave, no lo convierte en arreglo." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Tener claves repetidas en el iterable es válido y sobrescribe el valor." },
    ],
    explanation: "Si una clave aparece más de una vez en el iterable, la asignación posterior sobrescribe a la anterior.",
  },
  {
    code: "// ¿Qué método estático hace el camino inverso habitual a Object.fromEntries()?",
    question: "¿Qué método estático de `Object` convierte un objeto en un arreglo de pares `[clave, valor]` (inverso habitual de `Object.fromEntries()`)?",
    hint: "Object.entries().",
    options: [
      { text: "Object.entries()", correct: true, feedback: "✅ Object.entries(obj) devuelve pares [clave, valor], y Object.fromEntries(pares) reconstruye un objeto desde esos pares." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve solo las claves." },
      { text: "Object.values()", correct: false, feedback: "❌ Object.values() devuelve solo los valores." },
      { text: "Object.is()", correct: false, feedback: "❌ Object.is() compara si dos valores son el mismo valor." },
    ],
    explanation: "`Object.entries()` y `Object.fromEntries()` se complementan: uno produce pares `[clave, valor]` desde un objeto y el otro crea un objeto desde pares `[clave, valor]`.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.fromEntries(iterable) el iterable original?",
    question: "¿`Object.fromEntries(pares)` modifica el arreglo o iterable `pares`?",
    hint: "No, no muta la entrada.",
    options: [
      { text: "No, devuelve un nuevo objeto sin mutar la entrada", correct: true, feedback: "✅ Object.fromEntries() crea un nuevo objeto y no muta el iterable de entrada." },
      { text: "Sí, vacía el arreglo original", correct: false, feedback: "❌ No vacía ni muta el arreglo original." },
      { text: "Sí, ordena los pares dentro de pares", correct: false, feedback: "❌ No altera el arreglo de entrada." },
      { text: "Solo muta si se pasa un Map", correct: false, feedback: "❌ Nunca muta la entrada." },
    ],
    explanation: "`Object.fromEntries()` no muta el iterable recibido; crea y devuelve un nuevo objeto.",
  },
  {
    code: "const orig = { a: 1, b: 2, c: 3 };\nconst filtrado = Object.fromEntries(\n  Object.entries(orig).filter(([k, v]) => v > 1)\n);\nconsole.log(filtrado);",
    question: "¿Qué objeto resulta de filtrar `Object.entries(orig)` con `v > 1` y pasarlo a `Object.fromEntries()`?",
    hint: "Quedan solo las entradas con valor mayor que 1: { b: 2, c: 3 }.",
    options: [
      { text: "{ b: 2, c: 3 }", correct: true, feedback: "✅ Quedan los pares ['b', 2] y ['c', 3], formando { b: 2, c: 3 }." },
      { text: "{ a: 1 }", correct: false, feedback: "❌ 'a' tiene valor 1, que no cumple v > 1." },
      { text: '[["b", 2], ["c", 3]]', correct: false, feedback: "❌ Object.fromEntries() devuelve un objeto ({ b: 2, c: 3 }), no un arreglo de pares." },
      { text: "{}", correct: false, feedback: "❌ 'b' y 'c' tienen valores 2 y 3 (> 1)." },
    ],
    explanation: "Combinar `Object.entries()` + `.filter()` / `.map()` + `Object.fromEntries()` es un patrón habitual para transformar objetos.",
  },
  {
    code: "Object.fromEntries([42]);",
    question: "⚠️ Caso trampa: ¿qué ocurre si un elemento del arreglo no es un objeto/par válido (por ejemplo `[42]`)?",
    hint: "Lanza TypeError al intentar leer la clave/valor del elemento.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Si un elemento del iterable no es un objeto válido de par [clave, valor], Object.fromEntries() lanza TypeError." },
      { text: "Crea la propiedad '42': undefined", correct: false, feedback: "❌ 42 no es un par [clave, valor]; se lanza TypeError." },
      { text: "Ignora el elemento y devuelve {}", correct: false, feedback: "❌ No ignora elementos inválidos; lanza TypeError." },
      { text: "Devuelve { 0: 42 }", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Cada elemento del iterable debe ser un objeto indexable que represente un par `[clave, valor]`; de lo contrario se lanza `TypeError`.",
  },
  {
    code: "// ¿Qué devuelve Object.fromEntries([]) con un iterable vacío?",
    question: "¿Qué devuelve `Object.fromEntries([])`?",
    hint: "Un nuevo objeto vacío {}.",
    options: [
      { text: "Un nuevo objeto vacío ({})", correct: true, feedback: "✅ Un iterable vacío produce un nuevo objeto vacío ({})." },
      { text: "[]", correct: false, feedback: "❌ Devuelve un objeto vacío ({}), no un arreglo." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un objeto vacío ({})." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ [] es iterable y válido, por lo que devuelve {}." },
    ],
    explanation: "`Object.fromEntries([])` devuelve un nuevo objeto vacío (`{}`).",
  },
  {
    code: "// ¿Qué tipo de valor devuelve Object.fromEntries()?",
    question: "¿Cuál es el tipo de retorno de `Object.fromEntries()`?",
    hint: "Un nuevo objeto (Object).",
    options: [
      { text: "Un nuevo objeto (Object)", correct: true, feedback: "✅ Object.fromEntries() crea y devuelve un nuevo objeto." },
      { text: "Un arreglo (Array)", correct: false, feedback: "❌ Devuelve un Object, no un Array." },
      { text: "Un Map", correct: false, feedback: "❌ Devuelve un Object plano, no un Map." },
      { text: "Un número", correct: false, feedback: "❌ Devuelve un Object." },
    ],
    explanation: "`Object.fromEntries()` devuelve un nuevo `Object`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.fromEntries(): creación desde arreglos y Map, inversión de Object.entries(), sobrescritura y casos TypeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de no iterables, sobrescritura o transformación que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.fromEntries(iterable) crea un nuevo objeto a partir de pares [clave, valor] sin mutar la entrada." };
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

function ObjectFromEntriesChallenge() {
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
  objectFromEntries: {
    emoji: "🧩",
    title: "Object.fromEntries()",
    desc: "transforma un iterable de pares [clave, valor] en un nuevo objeto sin mutar la entrada",
    color: "#38bdf8",
    code: 'const obj = Object.fromEntries([["a", 1], ["b", 2]]); // { a: 1, b: 2 }',
    role: "Centro de esta página: método estático de Object para construir un objeto a partir de pares [clave, valor].",
    extremo: "PARES A OBJETO",
    accion: "CONSTRUYE OBJETO",
    retorno: "Object",
    muta: "NO",
    costo: "O(entradas)",
  },
  objectEntriesComp: {
    emoji: "🗂️",
    title: "Object.entries()",
    desc: "convierte un objeto en un arreglo de pares [clave, valor] (inverso habitual)",
    color: "#4ade80",
    code: "const pares = Object.entries(obj); // [['a', 1], ['b', 2]]",
    role: "Opera en sentido inverso a Object.fromEntries(): extrae pares [clave, valor] de las propiedades propias enumerables.",
    extremo: "OBJETO A PARES",
    accion: "EXTRAE PARES [K, V]",
    retorno: "[clave, valor][]",
    muta: "NO",
    costo: "O(propiedades)",
  },
  mapComp: {
    emoji: "🗺️",
    title: "Map",
    desc: "estructura iterable de pares clave-valor que puede convertirse a objeto con Object.fromEntries()",
    color: "#fbbf24",
    code: 'Object.fromEntries(new Map([["id", 1]])); // { id: 1 }',
    role: "Permite pasar un Map directamente a Object.fromEntries() para obtener un objeto plano con sus entradas.",
    extremo: "COLECCIÓN ITERABLE",
    accion: "PRODUCE PARES [K, V]",
    retorno: "Map",
    muta: "NO",
    costo: "O(n)",
  },
  arrayMethodsComp: {
    emoji: "🧺",
    title: "filter() / map() en entradas",
    desc: "transforman el arreglo de pares antes de reconstruir el objeto final",
    color: "#c084fc",
    code: "Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * 2]));",
    role: "Se combina con Object.entries() y métodos de arreglo para filtrar o transformar propiedades en un objeto nuevo.",
    extremo: "TRANSFORMACIÓN",
    accion: "FILTRA / TRANSFORMA",
    retorno: "Array de pares",
    muta: "NO",
    costo: "O(n)",
  },
};

function ObjectFromEntriesConceptMap() {
  const [selected, setSelected] = useState("objectFromEntries");

  const positions = {
    objectFromEntries: { x: 330, y: 170 },
    objectEntriesComp: { x: 40, y: 20 },
    mapComp: { x: 620, y: 20 },
    arrayMethodsComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ofeConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-oe", target: "objectEntriesComp", sh: "l", th: "b", label: "operación inversa", color: "#4ade80", animated: true },
    { id: "e-mp", target: "mapComp", sh: "r", th: "b", label: "convierte Map a objeto", color: "#fbbf24" },
    { id: "e-am", target: "arrayMethodsComp", sh: "b", th: "t", label: "reconstruye tras map/filter", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectFromEntries",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectFromEntries" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-from-entries") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-from-entries", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.fromEntries() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectFromEntriesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧩</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.fromEntries()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.fromEntries()</code> transforma una lista de pares <code>[clave, valor]</code> en un objeto.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que construye y devuelve un nuevo objeto a partir de un iterable de pares <code>[clave, valor]</code> (como un arreglo de pares o un <code>Map</code>), sin mutar la entrada.
        </p>
        <CodeBlock code={'const entradas = [["clave", "valor"], ["cantidad", 3]];\nconsole.log(Object.fromEntries(entradas)); // { clave: "valor", cantidad: 3 }'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Reconstruir un objeto nuevo después de filtrar o transformar pares obtenidos con <code>Object.entries()</code></li>
          <li>Convertir un <code>Map</code> u otro iterable de pares <code>[clave, valor]</code> en un objeto</li>
          <li>Crear un objeto a partir de pares dinámicos de clave y valor sin mutar la colección original</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>iterable</code> (como un <code>Array</code> o un <code>Map</code>; si no es iterable o contiene entradas inválidas, lanza <code>TypeError</code>). Recorre los pares <code>[clave, valor]</code> en orden y define/asigna cada propiedad en un nuevo objeto (si una clave se repite, la asignación posterior sobrescribe el valor anterior), devolviendo el nuevo objeto sin mutar <code>iterable</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>iterable</code></p>
            <p className="param-note">
              Un objeto iterable (como un <code>Array</code> o un <code>Map</code>) que contiene pares <code>[clave, valor]</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code></p>
            <p className="param-note">
              Un nuevo objeto cuyas propiedades se crean a partir de las entradas del iterable dado.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.fromEntries()</code> con arreglos de pares, un <code>Map</code>, claves repetidas y el caso trampa con entradas no iterables o inválidas.
        </p>
        <ObjectFromEntriesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectFromEntriesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de construcción sin mutación</h3>
        <ObjectFromEntriesDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Crear un objeto desde un arreglo de pares [clave, valor]</h4>
            <CodeBlock code={'const datos = [["id", 101], ["rol", "admin"]];\nconsole.log(Object.fromEntries(datos)); // { id: 101, rol: "admin" }'} />
          </div>
          <div className="example-item">
            <h4>2. Transformar un objeto combinando Object.entries(), .map() y Object.fromEntries()</h4>
            <CodeBlock code={'const precios = { pan: 2, queso: 5 };\nconst dobles = Object.fromEntries(\n  Object.entries(precios).map(([item, p]) => [item, p * 2])\n);\nconsole.log(dobles); // { pan: 4, queso: 10 }'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: argumento no iterable o claves duplicadas</h4>
            <CodeBlock code={'// Object.fromEntries(null); // TypeError\nconst dup = Object.fromEntries([["x", 1], ["x", 2]]);\nconsole.log(dup.x); // 2'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un valor no iterable (como null, undefined o un número)</strong>
              <code>Object.fromEntries()</code> lanza <code>TypeError</code> si el argumento no es iterable.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un objeto plano directamente en vez de un iterable de pares</strong>
              Un objeto literal común no es iterable por defecto; para convertir sus propiedades usá <code>Object.entries(obj)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar por alto claves repetidas en la secuencia de pares</strong>
              Si una clave aparece más de una vez, el valor de la entrada posterior sobrescribe al anterior.
            </div>
          </div>
        </div>

        <ObjectFromEntriesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Transformación inmutable de objetos:</strong> filtrar o mapear pares con <code>Object.entries()</code> y reconstruir un objeto nuevo con <code>Object.fromEntries()</code>.</li>
          <li><Briefcase size={14} /> <strong>Conversión de Map a objeto:</strong> obtener un objeto plano a partir de pares almacenados en un <code>Map</code>.</li>
          <li><Briefcase size={14} /> <strong>Construcción dinámica de diccionarios:</strong> armar un objeto a partir de listas de pares clave-valor.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectFromEntriesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.fromEntries(iterable)</code> es como <strong>armar un tablero nuevo leyendo una lista de pares [etiqueta, valor]</strong> en orden—sin borrar la lista original—y poniendo el último valor si una etiqueta se repite.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/fromEntries" target="_blank" rel="noreferrer">
              Object.fromEntries()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.fromentries)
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