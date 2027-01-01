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
import "./ObjectValuesPage.css";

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
function ValuesFlowNode({ data }) {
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

function ValuesConceptNode({ data }) {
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

const nodeTypes = { ovFlow: ValuesFlowNode, ovConcept: ValuesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_VALUES_CASES = [
  {
    id: "OWN_ENUM_VALS",
    tag: "PROPIAS Y ENUMERABLES",
    title: "Object.values(instancia)",
    code: "const proto = { heredado: 'ignorado' };\nconst obj = Object.create(proto);\nobj.nombre = 'Ana';\nobj.edad = 22;\n// Object.values(obj) -> ['Ana', 22] (omite 'ignorado')",
    run: () => {
      const proto = { heredado: "ignorado" };
      const obj = Object.create(proto);
      obj.nombre = "Ana";
      obj.edad = 22;
      const res = Object.values(obj);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: `${res.length} valores propios enumerables`,
      };
    },
    note: "Incluye solo los valores de propiedades propias y enumerables con clave string; ignora propiedades heredadas del prototipo.",
  },
  {
    id: "SYMBOL_NONENUM",
    tag: "OMITE SYMBOL Y NO ENUM.",
    title: "Claves Symbol y enumerable: false",
    code: "const sym = Symbol('secreto');\nconst obj = { visible: 100, [sym]: 999 };\nObject.defineProperty(obj, 'oculta', { value: 50, enumerable: false });\n// Object.values(obj) -> [100]",
    run: () => {
      const sym = Symbol("secreto");
      const obj = { visible: 100, [sym]: 999 };
      Object.defineProperty(obj, "oculta", { value: 50, enumerable: false });
      const res = Object.values(obj);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: "Omite Symbol y enumerable: false",
      };
    },
    note: "Caso clave: Object.values() no incluye valores de propiedades con clave Symbol ni propiedades propias con enumerable: false.",
  },
  {
    id: "ARRAY_VALUES",
    tag: "ARREGLO COMO OBJETO",
    title: "Object.values(['rojo', 'verde'])",
    code: "const colores = ['rojo', 'verde'];\nconst vals = Object.values(colores);\n// ['rojo', 'verde']",
    run: () => {
      const colores = ["rojo", "verde"];
      const res = Object.values(colores);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: "Valores de índices enumerables",
      };
    },
    note: "En un arreglo, Object.values() devuelve los valores de sus propiedades enumerables propias (los elementos en cada índice).",
  },
  {
    id: "NULL_UNDEF_TRAP",
    tag: "NULL / UNDEFINED",
    title: "Object.values(null) / Object.values(undefined)",
    code: "// Si el argumento es null o undefined, Object.values() lanza TypeError\nObject.values(undefined); // TypeError",
    run: () => ({
      trap: true,
      value: "TypeError (null / undefined)",
      detail: "No acepta null ni undefined",
    }),
    note: "Caso trampa: pasar null o undefined a Object.values() lanza TypeError.",
  },
];

function ObjectValuesSimulator() {
  const [selectedId, setSelectedId] = useState("OWN_ENUM_VALS");
  const [simResult, setSimResult] = useState(() => OBJECT_VALUES_CASES[0].run());

  const current = OBJECT_VALUES_CASES.find((c) => c.id === selectedId) || OBJECT_VALUES_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_VALUES_CASES.find((c) => c.id === id) || OBJECT_VALUES_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("OWN_ENUM_VALS");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_VALUES_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.values(obj)</code>:
          </div>

          <div className="ovals-cases-grid">
            {OBJECT_VALUES_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ovals-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "vals"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ovals-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "ARRAY"}</span>
                  </div>
                  <div className="ovals-case-key">{c.title}</div>
                  <div className="ovals-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ovals-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.values(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 16 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>Array</code> con los valores de las propiedades propias enumerables de <code>obj</code>, sin mutar el objeto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.values()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>Array</span>
          <span className="state-desc">Arreglo de valores.</span>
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
            className={`state-value state-badge ${isTrap ? "ovals-trap" : "ovals-ok"}`}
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
  { tag: "paso 1 · recibir objeto (obj)", line: "const precios = { pan: 5, leche: 8 }; // null/undefined lanza TypeError" },
  { tag: "paso 2 · filtrar propiedades propias enumerables", line: "// Excluye propiedades heredadas del prototipo y propiedades con enumerable: false" },
  { tag: "paso 3 · leer valores de claves string", line: "// Omite propiedades cuya clave es un Symbol" },
  { tag: "paso 4 · retornar nuevo arreglo de valores", line: "const valores = Object.values(precios); // [5, 8]" },
];

function ObjectValuesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ov1", "ov2", "ov3", "ov4"];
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
      id: "ov1", type: "ovFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO ENTRADA", title: "obj", desc: "Recibe el objeto; null/undefined lanza TypeError", color: "#38bdf8", state: stateOf("ov1") },
    },
    {
      id: "ov2", type: "ovFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PROPIAS Y ENUMERABLES", title: "Filtra propias", desc: "Ignora prototipo y propiedades no enumerables", color: "#fbbf24", state: stateOf("ov2") },
    },
    {
      id: "ov3", type: "ovFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · VALORES DE CLAVE STRING", title: "Extrae valores", desc: "Toma valores de claves string (omite Symbols)", color: "#4ade80", state: stateOf("ov3") },
    },
    {
      id: "ov4", type: "ovFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO ARRAY", title: "Nuevo arreglo", desc: "No muta obj", color: "#c084fc", state: stateOf("ov4") },
    },
  ];

  const edges = [
    ["ov1", "ov2", "inspecciona propiedades"],
    ["ov2", "ov3", "filtra enumerables string"],
    ["ov3", "ov4", "retorna arreglo"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.values()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo extrae valores Object.values()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.values() devuelve un nuevo arreglo sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectValuesDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : "Simular Object.values(obj)"}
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
          <span className="mut-arrow-label">Object.values()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "💎 NUEVO ARRAY" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "[10, 20]" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.values(obj) para ver que devuelve un arreglo nuevo sin mutar obj."}
        {phase === "running" && "⚙️ Recorriendo valores de claves string propias enumerables…"}
        {phase === "done" && "✅ Listo: Object.values() devolvió un nuevo arreglo de valores sin mutar el objeto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const proto = { extra: 999 };\nconst obj = Object.create(proto);\nobj.a = 10;\nobj.b = 20;\nconsole.log(Object.values(obj));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.values(obj)` cuando `obj` hereda `extra: 999` de `proto`?",
    hint: "Object.values() incluye solo propiedades propias enumerables, excluyendo las heredadas del prototipo.",
    options: [
      { text: "[10, 20]", correct: true, feedback: "✅ Object.values() devuelve solo los valores de propiedades propias enumerables ([10, 20]) y omite 'extra' del prototipo." },
      { text: "[10, 20, 999]", correct: false, feedback: "❌ 'extra' es heredada de proto, no es una propiedad propia de obj." },
      { text: "[999]", correct: false, feedback: "❌ Excluye propiedades heredadas e incluye las propias enumerables." },
      { text: "[]", correct: false, feedback: "❌ obj sí tiene propiedades propias enumerables con valores 10 y 20." },
    ],
    explanation: "`Object.values()` devuelve solo valores de propiedades propias enumerables, omitiendo propiedades heredadas.",
  },
  {
    code: "Object.values(null);",
    question: "⚠️ Caso trampa: ¿qué ocurre al llamar `Object.values(null)` o `Object.values(undefined)`?",
    hint: "Lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Pasar null o undefined a Object.values() lanza TypeError." },
      { text: "Devuelve []", correct: false, feedback: "❌ No devuelve un arreglo vacío; lanza TypeError." },
      { text: "Devuelve [null]", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.values()` lanza `TypeError` si el argumento es `null` o `undefined`.",
  },
  {
    code: "const sym = Symbol('id');\nconst obj = { nombre: 'Luis', [sym]: 777 };\nconsole.log(Object.values(obj));",
    question: "⚠️ Caso trampa: ¿incluye `Object.values(obj)` el valor asociado a una clave `Symbol`?",
    hint: "No, Object.values() ignora propiedades cuya clave es un Symbol.",
    options: [
      { text: '["Luis"] (omite propiedades con clave Symbol)', correct: true, feedback: "✅ Object.values() omite propiedades cuya clave es un Symbol y devuelve solo ['Luis']." },
      { text: '["Luis", 777]', correct: false, feedback: "❌ Las propiedades con clave Symbol no se incluyen en Object.values()." },
      { text: "[777]", correct: false, feedback: "❌ 'nombre' sí tiene clave string enumerable y su valor es 'Luis'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Tener una clave Symbol no lanza error; simplemente se omite." },
    ],
    explanation: "`Object.values()` excluye propiedades cuya clave es un `Symbol`.",
  },
  {
    code: "const o = {};\nObject.defineProperty(o, 'secreto', { value: 'xyz', enumerable: false });\no.publico = 'abc';\nconsole.log(Object.values(o));",
    question: "¿Qué devuelve `Object.values(o)` si `'secreto'` tiene `enumerable: false`?",
    hint: "Solo incluye propiedades enumerables ('abc').",
    options: [
      { text: '["abc"]', correct: true, feedback: "✅ Las propiedades con enumerable: false son excluidas; solo se incluye el valor de 'publico' ('abc')." },
      { text: '["xyz", "abc"]', correct: false, feedback: "❌ 'secreto' tiene enumerable: false, por lo que no se incluye." },
      { text: '["xyz"]', correct: false, feedback: "❌ 'secreto' es no enumerable y 'publico' sí es enumerable." },
      { text: "[]", correct: false, feedback: "❌ 'publico' sí es una propiedad propia enumerable." },
    ],
    explanation: "`Object.values()` incluye únicamente valores de propiedades propias **enumerables**.",
  },
  {
    code: "// ¿Qué devuelve Object.values(obj)?",
    question: "¿Qué devuelve `Object.values(obj)`?",
    hint: "Un nuevo arreglo con los valores de las propiedades propias enumerables.",
    options: [
      { text: "Un nuevo arreglo con los valores de las propiedades propias enumerables", correct: true, feedback: "✅ Object.values() devuelve un nuevo Array con los valores de las propiedades propias enumerables." },
      { text: "Un arreglo con las claves de las propiedades", correct: false, feedback: "❌ Las claves las devuelve Object.keys(); Object.values() devuelve los valores." },
      { text: "Un objeto nuevo", correct: false, feedback: "❌ Devuelve un Array, no un objeto." },
      { text: "El mismo objeto mutado", correct: false, feedback: "❌ No muta el objeto; devuelve un nuevo arreglo." },
    ],
    explanation: "`Object.values()` devuelve un nuevo `Array` con los valores de las propiedades propias enumerables.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.values(obj) el objeto recibido?",
    question: "¿`Object.values(obj)` modifica `obj`?",
    hint: "No, no muta obj.",
    options: [
      { text: "No, no muta el objeto", correct: true, feedback: "✅ Object.values() solo lee valores y no muta el objeto." },
      { text: "Sí, elimina las propiedades del objeto", correct: false, feedback: "❌ No elimina ni modifica propiedades de obj." },
      { text: "Sí, convierte sus valores en strings", correct: false, feedback: "❌ Conserva los valores tal como están en el objeto." },
      { text: "Solo muta si el objeto está vacío", correct: false, feedback: "❌ Nunca muta el objeto." },
    ],
    explanation: "`Object.values()` no muta el objeto recibido.",
  },
  {
    code: "const puntajes = { a: 10, b: 20, c: 30 };\nconst total = Object.values(puntajes).reduce((acc, v) => acc + v, 0);\nconsole.log(total);",
    question: "¿Qué imprime `console.log(total)`?",
    hint: "Object.values(puntajes) es [10, 20, 30] y su suma es 60.",
    options: [
      { text: "60", correct: true, feedback: "✅ Object.values(puntajes) devuelve [10, 20, 30] y la suma es 60." },
      { text: "3", correct: false, feedback: "❌ 3 es la cantidad de propiedades; la suma de sus valores es 60." },
      { text: '"abc"', correct: false, feedback: "❌ Object.values() toma los valores (10, 20, 30), no las claves." },
      { text: "NaN", correct: false, feedback: "❌ Todos los valores son números válidos." },
    ],
    explanation: "`Object.values(puntajes)` produce `[10, 20, 30]`, cuya reducción con suma da `60`.",
  },
  {
    code: "const arr = ['uno', 'dos'];\nconsole.log(Object.values(arr));",
    question: "¿Qué devuelve `Object.values(['uno', 'dos'])`?",
    hint: "Los valores de las propiedades enumerables propias del arreglo: ['uno', 'dos'].",
    options: [
      { text: '["uno", "dos"]', correct: true, feedback: "✅ En un arreglo, Object.values() devuelve sus elementos enumerables propios: ['uno', 'dos']." },
      { text: '["0", "1"]', correct: false, feedback: "❌ ['0', '1'] son las claves (índices) que devuelve Object.keys(); Object.values() devuelve los valores." },
      { text: "[0, 1]", correct: false, feedback: "❌ Devuelve los valores 'uno' y 'dos'." },
      { text: "[]", correct: false, feedback: "❌ El arreglo tiene dos elementos." },
    ],
    explanation: "Para un arreglo, `Object.values()` devuelve los valores de sus propiedades enumerables propias.",
  },
  {
    code: "// ¿Qué método devuelve pares [clave, valor] de las propiedades propias enumerables?",
    question: "¿Qué método estático de `Object` devuelve un arreglo de pares `[clave, valor]` de las propiedades propias enumerables?",
    hint: "Object.entries().",
    options: [
      { text: "Object.entries()", correct: true, feedback: "✅ Object.entries() devuelve un arreglo de pares [clave, valor] de las propiedades propias enumerables." },
      { text: "Object.values()", correct: false, feedback: "❌ Object.values() devuelve solo los valores." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve solo las claves." },
      { text: "Object.is()", correct: false, feedback: "❌ Object.is() compara si dos valores son el mismo valor." },
    ],
    explanation: "`Object.keys()` devuelve claves, `Object.values()` devuelve valores y `Object.entries()` devuelve pares `[clave, valor]`.",
  },
  {
    code: "// ¿En qué orden devuelve Object.values() los valores?",
    question: "¿En qué orden recorre y devuelve `Object.values()` los valores de las propiedades propias enumerables?",
    hint: "En el mismo orden que un bucle for...in (y que Object.keys()).",
    options: [
      { text: "En el mismo orden que un bucle for...in", correct: true, feedback: "✅ Object.values() devuelve los valores en el mismo orden que un bucle for...in." },
      { text: "Ordenado de menor a mayor valor numérico", correct: false, feedback: "❌ No ordena por valor; sigue el orden de enumeración de propiedades (igual que for...in)." },
      { text: "En orden inverso al de inserción", correct: false, feedback: "❌ Sigue el mismo orden que un bucle for...in." },
      { text: "En orden aleatorio", correct: false, feedback: "❌ El orden es determinista, igual que for...in." },
    ],
    explanation: "`Object.values()` devuelve los valores en el mismo orden que un bucle `for...in`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.values(): valores de propiedades string propias y enumerables, exclusión de prototipo/Symbols/no enumerables y caso null/undefined." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de prototipo, Symbols, no enumerables o null/undefined que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.values(obj) devuelve un nuevo arreglo con los valores propios enumerables de obj, sin mutarlo." };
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

function ObjectValuesChallenge() {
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
  objectValues: {
    emoji: "💎",
    title: "Object.values()",
    desc: "devuelve un nuevo arreglo con los valores de propiedades string propias y enumerables en el mismo orden que for...in",
    color: "#38bdf8",
    code: "const vals = Object.values({ a: 1, b: 2 }); // [1, 2]",
    role: "Centro de esta página: método estático de Object para obtener los valores propios y enumerables de un objeto.",
    extremo: "VALORES DE OBJETO",
    accion: "EXTRAE VALORES PROPIOS",
    retorno: "Array",
    muta: "NO",
    costo: "O(propiedades)",
  },
  objectKeysComp: {
    emoji: "🗝️",
    title: "Object.keys()",
    desc: "devuelve las claves (en lugar de los valores) de las propiedades propias enumerables",
    color: "#4ade80",
    code: "const keys = Object.keys({ a: 1, b: 2 }); // ['a', 'b']",
    role: "Comparte el mismo criterio de propiedades propias enumerables y orden, pero retorna las claves en vez de los valores.",
    extremo: "CLAVES PARALELAS",
    accion: "EXTRAE CLAVES PROPIAS",
    retorno: "string[]",
    muta: "NO",
    costo: "O(propiedades)",
  },
  forInComp: {
    emoji: "🔁",
    title: "Bucle for...in",
    desc: "recorre propiedades enumerables incluyendo las de la cadena de prototipos",
    color: "#fbbf24",
    code: "for (const k in obj) { /* propias + heredadas */ }",
    role: "Object.values() sigue el mismo orden de enumeración que for...in, pero solo sobre propiedades propias enumerables.",
    extremo: "ORDEN DE ENUMERACIÓN",
    accion: "RECORRE CON HERENCIA",
    retorno: "sentencia de bucle",
    muta: "NO",
    costo: "O(propiedades)",
  },
  enumerableComp: {
    emoji: "🏷️",
    title: "Propiedades enumerables",
    desc: "propiedades con enumerable: true cuyos valores entran en Object.values()",
    color: "#c084fc",
    code: "Object.defineProperty(o, 'y', { value: 2, enumerable: false });",
    role: "Determina qué propiedades propias aportan su valor al arreglo devuelto por Object.values().",
    extremo: "DESCRIPTOR ENUMERABLE",
    accion: "FILTRA VISIBILIDAD",
    retorno: "boolean (descriptor)",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectValuesConceptMap() {
  const [selected, setSelected] = useState("objectValues");

  const positions = {
    objectValues: { x: 330, y: 170 },
    objectKeysComp: { x: 40, y: 20 },
    forInComp: { x: 620, y: 20 },
    enumerableComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ovConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ok", target: "objectKeysComp", sh: "l", th: "b", label: "mismo criterio, claves", color: "#4ade80", animated: true },
    { id: "e-fi", target: "forInComp", sh: "r", th: "b", label: "mismo orden", color: "#fbbf24" },
    { id: "e-en", target: "enumerableComp", sh: "b", th: "t", label: "solo enumerables", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectValues",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectValues" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-values") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-values", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.values() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectValuesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">💎</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.values()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.values()</code> devuelve un arreglo de los valores de propiedades enumerables propias de un objeto dado, en el mismo orden que los proporcionados por un bucle <code>for...in</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que extrae los valores de las propiedades propias y enumerables de un objeto y los devuelve en un nuevo arreglo, sin mutar el objeto.
        </p>
        <CodeBlock code={'const medida = { ancho: 120, alto: 80 };\nconsole.log(Object.values(medida)); // [120, 80]'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener un arreglo con los valores propios enumerables de un objeto para sumarlos, filtrarlos o mapearlos</li>
          <li>Trabajar con los valores de un diccionario o mapa clave-valor sin preocuparse por las claves</li>
          <li>Inspeccionar valores propios sin incluir propiedades heredadas de la cadena de prototipos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un objeto (<code>obj</code>; si es <code>null</code> o <code>undefined</code>, lanza <code>TypeError</code>) y devuelve un nuevo arreglo con los valores de sus propiedades propias enumerables (de clave string), en el mismo orden que un bucle <code>for...in</code>. Omite propiedades heredadas del prototipo, propiedades no enumerables y propiedades con clave <code>Symbol</code>, sin mutar <code>obj</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              Objeto cuyos valores propios enumerables se desean obtener (no puede ser <code>null</code> ni <code>undefined</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array</code></p>
            <p className="param-note">
              Un nuevo arreglo que contiene los valores de propiedades enumerables propias del objeto dado.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.values()</code> con propiedades propias vs heredadas, exclusión de <code>Symbol</code> y no enumerables, arreglos y el caso trampa con <code>null</code>/<code>undefined</code>.
        </p>
        <ObjectValuesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectValuesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción sin mutación</h3>
        <ObjectValuesDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Valores propios enumerables de un objeto</h4>
            <CodeBlock code={'const estado = { ok: true, codigo: 200 };\nconsole.log(Object.values(estado)); // [true, 200]'} />
          </div>
          <div className="example-item">
            <h4>2. Transformar o acumular valores de un objeto</h4>
            <CodeBlock code={'const gastos = { luz: 45, agua: 25 };\nconst suma = Object.values(gastos).reduce((acc, n) => acc + n, 0);\nconsole.log(suma); // 70'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar heredadas o claves Symbol, o pasar null/undefined</h4>
            <CodeBlock code={'const base = { heredada: "x" };\nconst inst = Object.create(base);\ninst.propia = "y";\nconsole.log(Object.values(inst)); // ["y"]\n// Object.values(null); // TypeError'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar valores heredados del prototipo</strong>
              <code>Object.values()</code> devuelve solo valores de propiedades propias; las heredadas del prototipo se omiten.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar valores de claves Symbol o propiedades no enumerables</strong>
              Las propiedades con clave <code>Symbol</code> o con <code>enumerable: false</code> no entran en el arreglo resultante.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar null o undefined</strong>
              <code>Object.values(null)</code> y <code>Object.values(undefined)</code> lanzan <code>TypeError</code>.
            </div>
          </div>
        </div>

        <ObjectValuesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Cálculos y agregaciones:</strong> sumar, promediar o filtrar valores numéricos almacenados en un objeto.</li>
          <li><Briefcase size={14} /> <strong>Listas de opciones o etiquetas:</strong> extraer los valores de un objeto de configuración o catálogo para renderizarlos.</li>
          <li><Briefcase size={14} /> <strong>Lectura limpia de propiedades propias:</strong> obtener los valores de un objeto sin tocar sus propiedades ni incluir las heredadas.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectValuesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.values(obj)</code> es como <strong>sacar en una bandeja solo el contenido de las casillas propias visibles de tu caja</strong>—sin tomar lo que viene de la caja de respaldo del prototipo ni lo oculto—sin vaciar ni alterar la caja.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/values" target="_blank" rel="noreferrer">
              Object.values()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.values)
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