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
import "./ObjectEntriesPage.css";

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
function EntriesFlowNode({ data }) {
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

function EntriesConceptNode({ data }) {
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

const nodeTypes = { oeFlow: EntriesFlowNode, oeConcept: EntriesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_ENTRIES_CASES = [
  {
    id: "OWN_ENUM_ENTRIES",
    tag: "PARES [CLAVE, VALOR]",
    title: "Object.entries(instancia)",
    code: "const proto = { heredada: 99 };\nconst obj = Object.create(proto);\nobj.id = 1;\nobj.rol = 'editor';\n// Object.entries(obj) -> [['id', 1], ['rol', 'editor']]",
    run: () => {
      const proto = { heredada: 99 };
      const obj = Object.create(proto);
      obj.id = 1;
      obj.rol = "editor";
      const res = Object.entries(obj);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: `${res.length} pares [clave, valor] propios`,
      };
    },
    note: "Devuelve pares [clave, valor] de propiedades propias y enumerables con clave string; ignora propiedades heredadas del prototipo.",
  },
  {
    id: "SYMBOL_NONENUM",
    tag: "OMITE SYMBOL Y NO ENUM.",
    title: "Claves Symbol y enumerable: false",
    code: "const sym = Symbol('privado');\nconst obj = { ok: true, [sym]: 'x' };\nObject.defineProperty(obj, 'oculto', { value: 0, enumerable: false });\n// Object.entries(obj) -> [['ok', true]]",
    run: () => {
      const sym = Symbol("privado");
      const obj = { ok: true, [sym]: "x" };
      Object.defineProperty(obj, "oculto", { value: 0, enumerable: false });
      const res = Object.entries(obj);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: "Omite Symbol y enumerable: false",
      };
    },
    note: "Caso clave: Object.entries() excluye claves de tipo Symbol y propiedades propias con enumerable: false.",
  },
  {
    id: "ARRAY_ENTRIES",
    tag: "ARREGLO COMO OBJETO",
    title: "Object.entries(['a', 'b'])",
    code: "const arr = ['a', 'b'];\nconst pares = Object.entries(arr);\n// [['0', 'a'], ['1', 'b']]",
    run: () => {
      const arr = ["a", "b"];
      const res = Object.entries(arr);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: "Pares [índiceString, valor]",
      };
    },
    note: "En un arreglo, cada entrada es un par [índiceComoString, valor] para sus propiedades enumerables propias.",
  },
  {
    id: "NULL_UNDEF_TRAP",
    tag: "NULL / UNDEFINED",
    title: "Object.entries(null) / Object.entries(undefined)",
    code: "// Si el argumento es null o undefined, Object.entries() lanza TypeError\nObject.entries(null); // TypeError",
    run: () => ({
      trap: true,
      value: "TypeError (null / undefined)",
      detail: "No acepta null ni undefined",
    }),
    note: "Caso trampa: pasar null o undefined a Object.entries() lanza TypeError.",
  },
];

function ObjectEntriesSimulator() {
  const [selectedId, setSelectedId] = useState("OWN_ENUM_ENTRIES");
  const [simResult, setSimResult] = useState(() => OBJECT_ENTRIES_CASES[0].run());

  const current = OBJECT_ENTRIES_CASES.find((c) => c.id === selectedId) || OBJECT_ENTRIES_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_ENTRIES_CASES.find((c) => c.id === id) || OBJECT_ENTRIES_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("OWN_ENUM_ENTRIES");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_ENTRIES_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.entries(obj)</code>:
          </div>

          <div className="oent-cases-grid">
            {OBJECT_ENTRIES_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oent-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "entries"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oent-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "PARES"}</span>
                  </div>
                  <div className="oent-case-key">{c.title}</div>
                  <div className="oent-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="oent-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.entries(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>Array</code> de pares <code>[clave, valor]</code> de las propiedades propias enumerables de <code>obj</code>, sin mutar el objeto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.entries()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>[k, v][]</span>
          <span className="state-desc">Arreglo de pares.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 11 }}>(obj)</span>
          <span className="state-desc">Objeto a inspeccionar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "oent-trap" : "oent-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "TypeError" : "Extraído"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">No muta obj.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir objeto (obj)", line: "const ficha = { codigo: 'A1', activo: true }; // null/undefined lanza TypeError" },
  { tag: "paso 2 · filtrar propiedades propias enumerables", line: "// Excluye propiedades heredadas del prototipo y propiedades con enumerable: false" },
  { tag: "paso 3 · formar pares [clave, valor] de clave string", line: "// Cada entrada es [claveString, valor]; omite claves Symbol" },
  { tag: "paso 4 · retornar nuevo arreglo de pares", line: "const pares = Object.entries(ficha); // [['codigo', 'A1'], ['activo', true]]" },
];

function ObjectEntriesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["oe1", "oe2", "oe3", "oe4"];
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
      id: "oe1", type: "oeFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO ENTRADA", title: "obj", desc: "Recibe el objeto; null/undefined lanza TypeError", color: "#38bdf8", state: stateOf("oe1") },
    },
    {
      id: "oe2", type: "oeFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PROPIAS Y ENUMERABLES", title: "Filtra propias", desc: "Ignora prototipo y propiedades no enumerables", color: "#fbbf24", state: stateOf("oe2") },
    },
    {
      id: "oe3", type: "oeFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · PARES [CLAVE, VALOR]", title: "Arma tuplas de 2", desc: "Crea [claveString, valor] (omite Symbols)", color: "#4ade80", state: stateOf("oe3") },
    },
    {
      id: "oe4", type: "oeFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO ARRAY", title: "Nuevo arreglo", desc: "No muta obj", color: "#c084fc", state: stateOf("oe4") },
    },
  ];

  const edges = [
    ["oe1", "oe2", "inspecciona propiedades"],
    ["oe2", "oe3", "filtra enumerables string"],
    ["oe3", "oe4", "retorna pares"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.entries()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo extrae pares Object.entries()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.entries() devuelve un nuevo arreglo de pares sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectEntriesDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : "Simular Object.entries(obj)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">obj (intacto)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                Objeto sin mutar
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.entries()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🗂️ NUEVO ARRAY" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? '[["a", 1]]' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.entries(obj) para ver que devuelve pares [clave, valor] sin mutar obj."}
        {phase === "running" && "⚙️ Construyendo pares [clave, valor] de propiedades propias enumerables…"}
        {phase === "done" && "✅ Listo: Object.entries() devolvió un nuevo arreglo de pares [clave, valor] sin mutar el objeto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const proto = { heredado: 'no' };\nconst obj = Object.create(proto);\nobj.clave = 'valor';\nconsole.log(Object.entries(obj));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.entries(obj)` cuando `obj` hereda `heredado: 'no'` de `proto`?",
    hint: "Object.entries() incluye solo propiedades propias enumerables, excluyendo las heredadas del prototipo.",
    options: [
      { text: '[["clave", "valor"]]', correct: true, feedback: "✅ Object.entries() devuelve [['clave', 'valor']] e ignora 'heredado' del prototipo." },
      { text: '[["clave", "valor"], ["heredado", "no"]]', correct: false, feedback: "❌ 'heredado' proviene del prototipo, no es una propiedad propia de obj." },
      { text: '[["heredado", "no"]]', correct: false, feedback: "❌ Excluye propiedades heredadas e incluye las propias enumerables." },
      { text: "[]", correct: false, feedback: "❌ obj tiene la propiedad propia enumerable 'clave'." },
    ],
    explanation: "`Object.entries()` devuelve pares `[clave, valor]` solo para propiedades propias enumerables.",
  },
  {
    code: "Object.entries(null);",
    question: "⚠️ Caso trampa: ¿qué ocurre al llamar `Object.entries(null)` o `Object.entries(undefined)`?",
    hint: "Lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Pasar null o undefined a Object.entries() lanza TypeError." },
      { text: "Devuelve []", correct: false, feedback: "❌ No devuelve un arreglo vacío; lanza TypeError." },
      { text: "Devuelve [[null, null]]", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.entries()` lanza `TypeError` si el argumento es `null` o `undefined`.",
  },
  {
    code: "const sym = Symbol('s');\nconst obj = { x: 10, [sym]: 20 };\nconsole.log(Object.entries(obj));",
    question: "⚠️ Caso trampa: ¿incluye `Object.entries(obj)` las propiedades con clave `Symbol`?",
    hint: "No, Object.entries() trabaja con propiedades de clave string y omite claves Symbol.",
    options: [
      { text: '[["x", 10]] (omite claves Symbol)', correct: true, feedback: "✅ Object.entries() omite propiedades con clave Symbol y devuelve solo [['x', 10]]." },
      { text: '[["x", 10], [sym, 20]]', correct: false, feedback: "❌ Las claves Symbol no se incluyen en Object.entries()." },
      { text: '[[sym, 20]]', correct: false, feedback: "❌ 'x' sí tiene clave string enumerable y se incluye primero." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Tener una propiedad Symbol no lanza error; simplemente se omite." },
    ],
    explanation: "`Object.entries()` excluye propiedades cuya clave es un `Symbol`.",
  },
  {
    code: "const o = {};\nObject.defineProperty(o, 'oculta', { value: 1, enumerable: false });\no.visible = 2;\nconsole.log(Object.entries(o));",
    question: "¿Qué devuelve `Object.entries(o)` si `'oculta'` fue definida con `enumerable: false`?",
    hint: "Solo incluye propiedades enumerables ([['visible', 2]]).",
    options: [
      { text: '[["visible", 2]]', correct: true, feedback: "✅ Las propiedades con enumerable: false son excluidas; queda [['visible', 2]]." },
      { text: '[["oculta", 1], ["visible", 2]]', correct: false, feedback: "❌ 'oculta' tiene enumerable: false, por lo que no aparece." },
      { text: '[["oculta", 1]]', correct: false, feedback: "❌ 'oculta' es no enumerable y 'visible' sí es enumerable." },
      { text: "[]", correct: false, feedback: "❌ 'visible' sí es una propiedad propia enumerable." },
    ],
    explanation: "`Object.entries()` incluye únicamente propiedades propias **enumerables**.",
  },
  {
    code: "// ¿Qué forma tiene cada elemento del arreglo devuelto por Object.entries(obj)?",
    question: "¿Qué representa cada elemento dentro del arreglo devuelto por `Object.entries(obj)`?",
    hint: "Un arreglo de dos elementos: [clave, valor].",
    options: [
      { text: "Un arreglo de dos elementos: [clave, valor]", correct: true, feedback: "✅ Cada entrada del arreglo resultante es un arreglo de dos elementos [clave, valor]." },
      { text: "Un objeto { key, value }", correct: false, feedback: "❌ No devuelve objetos { key, value }; devuelve arreglos [clave, valor]." },
      { text: "Solo el valor de la propiedad", correct: false, feedback: "❌ Incluye tanto la clave como el valor en [clave, valor]." },
      { text: "Solo la clave de la propiedad", correct: false, feedback: "❌ Incluye clave y valor en [clave, valor]." },
    ],
    explanation: "`Object.entries(obj)` devuelve un arreglo donde cada elemento es `[clave, valor]`.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.entries(obj) el objeto recibido?",
    question: "¿`Object.entries(obj)` modifica `obj`?",
    hint: "No, no muta obj.",
    options: [
      { text: "No, no muta el objeto", correct: true, feedback: "✅ Object.entries() solo lee propiedades y no muta el objeto." },
      { text: "Sí, convierte a obj en un arreglo", correct: false, feedback: "❌ obj sigue siendo el mismo objeto sin mutar." },
      { text: "Sí, elimina las propiedades ya leídas", correct: false, feedback: "❌ No elimina propiedades de obj." },
      { text: "Solo muta si el objeto tiene una propiedad", correct: false, feedback: "❌ Nunca muta el objeto." },
    ],
    explanation: "`Object.entries()` no muta el objeto recibido.",
  },
  {
    code: "const letras = ['m', 'n'];\nconsole.log(Object.entries(letras));",
    question: "¿Qué devuelve `Object.entries(['m', 'n'])`?",
    hint: "Pares [índiceString, valor]: [['0', 'm'], ['1', 'n']].",
    options: [
      { text: '[["0", "m"], ["1", "n"]]', correct: true, feedback: "✅ En un arreglo, Object.entries() devuelve pares [índiceComoString, valor]." },
      { text: '[["m", 0], ["n", 1]]', correct: false, feedback: "❌ El primer elemento del par es la clave (índice '0', '1') y el segundo es el valor ('m', 'n')." },
      { text: '["m", "n"]', correct: false, feedback: "❌ Object.entries() devuelve pares [clave, valor], no un arreglo plano de valores." },
      { text: '[[0, "m"], [1, "n"]]', correct: false, feedback: "❌ Las claves de propiedad son strings ('0', '1')." },
    ],
    explanation: "Para un arreglo, `Object.entries()` devuelve pares `['0', 'm']`, `['1', 'n']`.",
  },
  {
    code: "const pares = [['a', 1], ['b', 2]];\nconst obj = Object.fromEntries(pares);\nconsole.log(obj.b);",
    question: "¿Qué método estático de `Object` realiza la operación inversa habitual a `Object.entries()` para construir un objeto desde pares `[clave, valor]`?",
    hint: "Object.fromEntries().",
    options: [
      { text: "Object.fromEntries()", correct: true, feedback: "✅ Object.fromEntries() crea un nuevo objeto a partir de una lista iterable de pares [clave, valor]." },
      { text: "Object.create()", correct: false, feedback: "❌ Object.create() crea un nuevo objeto con el prototipo especificado y descriptores opcionales." },
      { text: "Object.is()", correct: false, feedback: "❌ Object.is() compara si dos valores son el mismo valor." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve un arreglo de claves." },
    ],
    explanation: "`Object.entries()` convierte propiedades propias enumerables en pares `[clave, valor]`; `Object.fromEntries()` construye un objeto a partir de pares `[clave, valor]`.",
  },
  {
    code: "const user = { nombre: 'Lucía', pais: 'Perú' };\nfor (const [k, v] of Object.entries(user)) {\n  // k es 'nombre' o 'pais', v es 'Lucía' o 'Perú'\n}",
    question: "¿Por qué resulta cómodo usar `Object.entries(obj)` junto con `for...of` y desestructuración `[k, v]`?",
    hint: "Porque cada elemento ya viene como par [clave, valor] listo para desestructurar.",
    options: [
      { text: "Porque cada elemento es un par [clave, valor] que se puede desestructurar directamente en [k, v]", correct: true, feedback: "✅ Cada elemento es [clave, valor], lo que permite desestructurar clave y valor de forma directa en cada iteración." },
      { text: "Porque incluye también las propiedades heredadas de Object.prototype", correct: false, feedback: "❌ Object.entries() excluye las propiedades heredadas del prototipo." },
      { text: "Porque muta el objeto original en cada vuelta", correct: false, feedback: "❌ No muta el objeto original." },
      { text: "Porque acepta null sin lanzar error", correct: false, feedback: "❌ null o undefined lanzan TypeError." },
    ],
    explanation: "Al devolver pares `[clave, valor]`, `Object.entries()` facilita recorrer clave y valor juntos con desestructuración.",
  },
  {
    code: "// ¿En qué orden devuelve Object.entries() los pares [clave, valor]?",
    question: "¿En qué orden devuelve `Object.entries()` los pares `[clave, valor]` de las propiedades propias enumerables?",
    hint: "En el mismo orden que un bucle for...in.",
    options: [
      { text: "En el mismo orden que un bucle for...in", correct: true, feedback: "✅ Object.entries() devuelve los pares en el mismo orden que un bucle for...in." },
      { text: "En orden alfabético por valor", correct: false, feedback: "❌ No ordena alfabéticamente por valor; sigue el orden de enumeración igual que for...in." },
      { text: "De forma aleatoria", correct: false, feedback: "❌ El orden es determinista, igual que for...in." },
      { text: "Solo en orden inverso al de creación", correct: false, feedback: "❌ Sigue el mismo orden que un bucle for...in." },
    ],
    explanation: "`Object.entries()` devuelve los pares en el mismo orden que un bucle `for...in`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.entries(): pares [clave, valor] propios y enumerables, exclusión de prototipo/Symbols/no enumerables y caso null/undefined." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de prototipo, Symbols, no enumerables o null/undefined que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.entries(obj) devuelve un nuevo arreglo de pares [clave, valor] propios enumerables de obj, sin mutarlo." };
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

function ObjectEntriesChallenge() {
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
  objectEntries: {
    emoji: "🗂️",
    title: "Object.entries()",
    desc: "devuelve un nuevo arreglo de pares [clave, valor] de propiedades string propias y enumerables en el mismo orden que for...in",
    color: "#38bdf8",
    code: "const entries = Object.entries({ a: 1, b: 2 }); // [['a', 1], ['b', 2]]",
    role: "Centro de esta página: método estático de Object para obtener pares [clave, valor] propios y enumerables de un objeto.",
    extremo: "PARES CLAVE-VALOR",
    accion: "EXTRAE PARES PROPIOS",
    retorno: "[clave, valor][]",
    muta: "NO",
    costo: "O(propiedades)",
  },
  keysAndValuesComp: {
    emoji: "🗝️",
    title: "Object.keys() / values()",
    desc: "extraen solo las claves o solo los valores bajo el mismo criterio de propiedades propias enumerables",
    color: "#4ade80",
    code: "Object.keys(o);   // ['a', 'b']\nObject.values(o); // [1, 2]",
    role: "Comparten el mismo filtro de propiedades propias enumerables y orden, pero retornan claves o valores por separado.",
    extremo: "CLAVES Y VALORES",
    accion: "SEPARA O UNIFICA",
    retorno: "Array",
    muta: "NO",
    costo: "O(propiedades)",
  },
  forInComp: {
    emoji: "🔁",
    title: "Bucle for...in",
    desc: "recorre propiedades enumerables incluyendo las de la cadena de prototipos",
    color: "#fbbf24",
    code: "for (const k in obj) { /* propias + heredadas */ }",
    role: "Object.entries() sigue el mismo orden de enumeración que for...in, pero solo para propiedades propias enumerables.",
    extremo: "ORDEN DE ENUMERACIÓN",
    accion: "RECORRE CON HERENCIA",
    retorno: "sentencia de bucle",
    muta: "NO",
    costo: "O(propiedades)",
  },
  enumerableComp: {
    emoji: "🏷️",
    title: "Propiedades enumerables",
    desc: "propiedades con enumerable: true cuyos pares entran en Object.entries()",
    color: "#c084fc",
    code: "Object.defineProperty(o, 'z', { value: 3, enumerable: false });",
    role: "Determina qué propiedades propias aparecen como pares [clave, valor] en el arreglo devuelto.",
    extremo: "DESCRIPTOR ENUMERABLE",
    accion: "FILTRA VISIBILIDAD",
    retorno: "boolean (descriptor)",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectEntriesConceptMap() {
  const [selected, setSelected] = useState("objectEntries");

  const positions = {
    objectEntries: { x: 330, y: 170 },
    keysAndValuesComp: { x: 40, y: 20 },
    forInComp: { x: 620, y: 20 },
    enumerableComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "oeConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-kv", target: "keysAndValuesComp", sh: "l", th: "b", label: "combina clave y valor", color: "#4ade80", animated: true },
    { id: "e-fi", target: "forInComp", sh: "r", th: "b", label: "mismo orden", color: "#fbbf24" },
    { id: "e-en", target: "enumerableComp", sh: "b", th: "t", label: "solo enumerables", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectEntries",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectEntries" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-entries") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-entries", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.entries() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectEntriesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🗂️</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.entries()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.entries()</code> devuelve un arreglo de los pares <code>[clave, valor]</code> de una propiedad enumerable de un objeto dado, en el mismo orden que los proporcionados por un bucle <code>for...in</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que convierte las propiedades propias y enumerables de un objeto en un nuevo arreglo de pares <code>[clave, valor]</code>, sin mutar el objeto.
        </p>
        <CodeBlock code={'const producto = { nombre: "Teclado", stock: 15 };\nconsole.log(Object.entries(producto)); // [["nombre", "Teclado"], ["stock", 15]]'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Recorrer clave y valor en conjunto usando bucles o métodos de arreglo con desestructuración <code>[clave, valor]</code></li>
          <li>Transformar, filtrar o mapear entradas de un objeto manteniendo acceso simultáneo a su clave y su valor</li>
          <li>Inspeccionar pares propios y enumerables sin incluir propiedades heredadas del prototipo</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un objeto (<code>obj</code>; si es <code>null</code> o <code>undefined</code>, lanza <code>TypeError</code>) y devuelve un nuevo arreglo de pares <code>[clave, valor]</code> correspondientes a sus propiedades propias enumerables (de clave string), en el mismo orden que un bucle <code>for...in</code>. Omite propiedades heredadas del prototipo, propiedades no enumerables y claves de tipo <code>Symbol</code>, sin mutar <code>obj</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              Objeto cuyas propiedades enumerables propias se devolverán como pares <code>[clave, valor]</code> (no puede ser <code>null</code> ni <code>undefined</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array&lt;[string, any]&gt;</code></p>
            <p className="param-note">
              Un nuevo arreglo de pares <code>[clave, valor]</code> de las propiedades enumerables propias del objeto dado.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.entries()</code> con pares propios vs heredados, exclusión de <code>Symbol</code> y no enumerables, arreglos y el caso trampa con <code>null</code>/<code>undefined</code>.
        </p>
        <ObjectEntriesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectEntriesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción sin mutación</h3>
        <ObjectEntriesDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Pares [clave, valor] de propiedades propias enumerables</h4>
            <CodeBlock code={'const perfil = { usuario: "ana", nivel: 3 };\nconsole.log(Object.entries(perfil)); // [["usuario", "ana"], ["nivel", 3]]'} />
          </div>
          <div className="example-item">
            <h4>2. Iterar clave y valor con desestructuración</h4>
            <CodeBlock code={'const totales = { ventas: 120, devoluciones: 15 };\nfor (const [concepto, monto] of Object.entries(totales)) {\n  console.log(concepto, monto);\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar heredadas o claves Symbol, o pasar null/undefined</h4>
            <CodeBlock code={'const proto = { heredada: 1 };\nconst obj = Object.create(proto);\nobj.propia = 2;\nconsole.log(Object.entries(obj)); // [["propia", 2]]\n// Object.entries(null); // TypeError'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar propiedades heredadas del prototipo</strong>
              <code>Object.entries()</code> devuelve pares solo para propiedades propias; las heredadas en la cadena de prototipos no se incluyen.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar claves Symbol o propiedades no enumerables</strong>
              Las propiedades con clave <code>Symbol</code> y las propiedades con <code>enumerable: false</code> son excluidas.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar null o undefined</strong>
              <code>Object.entries(null)</code> y <code>Object.entries(undefined)</code> lanzan <code>TypeError</code>.
            </div>
          </div>
        </div>

        <ObjectEntriesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Recorrido de clave y valor juntos:</strong> iterar sobre pares <code>[clave, valor]</code> para formatear filas, tablas o etiquetas.</li>
          <li><Briefcase size={14} /> <strong>Filtrado o transformación de objetos:</strong> usar <code>.filter()</code> o <code>.map()</code> sobre <code>Object.entries(obj)</code> antes de reconstruir el objeto.</li>
          <li><Briefcase size={14} /> <strong>Lectura segura de propiedades propias:</strong> inspeccionar el contenido propio de un objeto sin mutarlo ni traer propiedades del prototipo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectEntriesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.entries(obj)</code> es como <strong>armar una ficha con etiqueta y contenido [clave, valor] por cada casilla propia visible de tu caja</strong>—dejando afuera lo que viene del prototipo o está oculto—sin alterar la caja.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries" target="_blank" rel="noreferrer">
              Object.entries()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.entries)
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