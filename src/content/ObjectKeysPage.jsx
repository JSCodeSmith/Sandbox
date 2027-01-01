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
import "./ObjectKeysPage.css";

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
function KeysFlowNode({ data }) {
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

function KeysConceptNode({ data }) {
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

const nodeTypes = { okFlow: KeysFlowNode, okConcept: KeysConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_KEYS_CASES = [
  {
    id: "OWN_ENUM_STR",
    tag: "PROPIAS Y ENUMERABLES",
    title: "Object.keys(instancia)",
    code: "const proto = { heredada: 1 };\nconst obj = Object.create(proto);\nobj.nombre = 'Ana';\nobj.edad = 22;\n// Object.keys(obj) -> ['nombre', 'edad'] (omite 'heredada')",
    run: () => {
      const proto = { heredada: 1 };
      const obj = Object.create(proto);
      obj.nombre = "Ana";
      obj.edad = 22;
      const res = Object.keys(obj);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: `${res.length} claves string propias`,
      };
    },
    note: "Incluye solo propiedades propias y enumerables con clave string; ignora propiedades heredadas del prototipo.",
  },
  {
    id: "SYMBOL_NONENUM",
    tag: "OMITE SYMBOL Y NO ENUM.",
    title: "Claves Symbol y enumerable: false",
    code: "const sym = Symbol('secreto');\nconst obj = { visible: true, [sym]: 99 };\nObject.defineProperty(obj, 'oculta', { value: 1, enumerable: false });\n// Object.keys(obj) -> ['visible']",
    run: () => {
      const sym = Symbol("secreto");
      const obj = { visible: true, [sym]: 99 };
      Object.defineProperty(obj, "oculta", { value: 1, enumerable: false });
      const res = Object.keys(obj);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: "Omite Symbol y enumerable: false",
      };
    },
    note: "Caso clave: Object.keys() no incluye claves de tipo Symbol ni propiedades propias con enumerable: false.",
  },
  {
    id: "ARRAY_INDICES",
    tag: "ARREGLO COMO OBJETO",
    title: "Object.keys(['a', 'b', 'c'])",
    code: "const arr = ['a', 'b', 'c'];\nconst claves = Object.keys(arr);\n// ['0', '1', '2'] (índices como strings)",
    run: () => {
      const arr = ["a", "b", "c"];
      const res = Object.keys(arr);
      return {
        trap: false,
        value: JSON.stringify(res),
        detail: "Índices como string",
      };
    },
    note: "En un arreglo, las claves enumerables propias de los elementos son sus índices como strings ('0', '1', '2').",
  },
  {
    id: "NULL_UNDEF_TRAP",
    tag: "NULL / UNDEFINED",
    title: "Object.keys(null) / Object.keys(undefined)",
    code: "// Si el argumento es null o undefined, Object.keys() lanza TypeError\nObject.keys(null); // TypeError",
    run: () => ({
      trap: true,
      value: "TypeError (null / undefined)",
      detail: "No acepta null ni undefined",
    }),
    note: "Caso trampa: pasar null o undefined a Object.keys() lanza TypeError.",
  },
];

function ObjectKeysSimulator() {
  const [selectedId, setSelectedId] = useState("OWN_ENUM_STR");
  const [simResult, setSimResult] = useState(() => OBJECT_KEYS_CASES[0].run());

  const current = OBJECT_KEYS_CASES.find((c) => c.id === selectedId) || OBJECT_KEYS_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_KEYS_CASES.find((c) => c.id === id) || OBJECT_KEYS_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("OWN_ENUM_STR");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_KEYS_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.keys(obj)</code>:
          </div>

          <div className="okeys-cases-grid">
            {OBJECT_KEYS_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`okeys-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "keys"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="okeys-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "ARRAY"}</span>
                  </div>
                  <div className="okeys-case-key">{c.title}</div>
                  <div className="okeys-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="okeys-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.keys(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 16 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>Array</code> de <code>string</code> con las claves propias enumerables de <code>obj</code>, sin mutar el objeto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.keys()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>string[]</span>
          <span className="state-desc">Arreglo de claves.</span>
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
            className={`state-value state-badge ${isTrap ? "okeys-trap" : "okeys-ok"}`}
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
  { tag: "paso 1 · recibir objeto (obj)", line: "const user = { id: 1, rol: 'admin' }; // null/undefined lanza TypeError" },
  { tag: "paso 2 · filtrar propiedades propias enumerables", line: "// Excluye propiedades heredadas del prototipo y propiedades con enumerable: false" },
  { tag: "paso 3 · seleccionar claves de tipo string", line: "// Omite claves Symbol (para símbolos existe Object.getOwnPropertySymbols)" },
  { tag: "paso 4 · retornar nuevo arreglo de claves", line: "const claves = Object.keys(user); // ['id', 'rol']" },
];

function ObjectKeysExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ok1", "ok2", "ok3", "ok4"];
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
      id: "ok1", type: "okFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO ENTRADA", title: "obj", desc: "Recibe el objeto; null/undefined lanza TypeError", color: "#38bdf8", state: stateOf("ok1") },
    },
    {
      id: "ok2", type: "okFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PROPIAS Y ENUMERABLES", title: "Filtra propias", desc: "Ignora prototipo y propiedades no enumerables", color: "#fbbf24", state: stateOf("ok2") },
    },
    {
      id: "ok3", type: "okFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CLAVES STRING", title: "Nombres de propiedad", desc: "Devuelve strings (omite Symbols)", color: "#4ade80", state: stateOf("ok3") },
    },
    {
      id: "ok4", type: "okFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO ARRAY", title: "Nuevo arreglo", desc: "No muta obj", color: "#c084fc", state: stateOf("ok4") },
    },
  ];

  const edges = [
    ["ok1", "ok2", "inspecciona propiedades"],
    ["ok2", "ok3", "filtra enumerables string"],
    ["ok3", "ok4", "retorna arreglo"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.keys()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo extrae claves Object.keys()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.keys() devuelve un nuevo arreglo sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectKeysDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : "Simular Object.keys(obj)"}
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
          <span className="mut-arrow-label">Object.keys()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🗝️ NUEVO ARRAY" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? '["a", "b"]' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.keys(obj) para ver que devuelve un arreglo nuevo sin mutar obj."}
        {phase === "running" && "⚙️ Recorriendo claves string propias enumerables del objeto…"}
        {phase === "done" && "✅ Listo: Object.keys() devolvió un nuevo arreglo de claves sin mutar el objeto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const proto = { heredada: 10 };\nconst obj = Object.create(proto);\nobj.propia = 20;\nconsole.log(Object.keys(obj));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.keys(obj)` cuando `obj` hereda `heredada` de `proto` y tiene `propia`?",
    hint: "Object.keys() devuelve solo propiedades propias enumerables, excluyendo las heredadas del prototipo.",
    options: [
      { text: '["propia"]', correct: true, feedback: "✅ Object.keys() incluye solo propiedades propias enumerables ('propia') y excluye las heredadas ('heredada')." },
      { text: '["propia", "heredada"]', correct: false, feedback: "❌ 'heredada' pertenece al prototipo, no es una propiedad propia de obj." },
      { text: '["heredada"]', correct: false, feedback: "❌ Excluye propiedades heredadas e incluye las propias enumerables." },
      { text: "[]", correct: false, feedback: "❌ 'propia' sí es una propiedad propia enumerable de obj." },
    ],
    explanation: "`Object.keys()` devuelve solo propiedades propias enumerables, omitiendo propiedades heredadas.",
  },
  {
    code: "Object.keys(null);",
    question: "⚠️ Caso trampa: ¿qué ocurre al llamar `Object.keys(null)` o `Object.keys(undefined)`?",
    hint: "Lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Pasar null o undefined a Object.keys() lanza TypeError." },
      { text: "Devuelve []", correct: false, feedback: "❌ No devuelve un arreglo vacío; lanza TypeError." },
      { text: "Devuelve [null]", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.keys()` lanza `TypeError` si el argumento es `null` o `undefined`.",
  },
  {
    code: "const sym = Symbol('k');\nconst obj = { a: 1, [sym]: 2 };\nconsole.log(Object.keys(obj));",
    question: "⚠️ Caso trampa: ¿incluye `Object.keys(obj)` las claves de tipo `Symbol`?",
    hint: "No, Object.keys() devuelve claves de tipo string y omite Symbols.",
    options: [
      { text: '["a"] (omite claves Symbol)', correct: true, feedback: "✅ Object.keys() devuelve nombres de propiedad de tipo string y excluye las claves Symbol." },
      { text: '["a", sym]', correct: false, feedback: "❌ Object.keys() no incluye claves Symbol." },
      { text: '["a", "Symbol(k)"]', correct: false, feedback: "❌ Las claves Symbol no se incluyen en Object.keys()." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Tener una propiedad Symbol en el objeto no provoca error; simplemente se omite." },
    ],
    explanation: "`Object.keys()` devuelve claves de tipo `string` y omite propiedades cuya clave es un `Symbol`.",
  },
  {
    code: "const letras = ['x', 'y'];\nconsole.log(Object.keys(letras));",
    question: "¿Qué devuelve `Object.keys(['x', 'y'])`?",
    hint: "Los índices propios enumerables del arreglo como strings: '0' y '1'.",
    options: [
      { text: '["0", "1"]', correct: true, feedback: "✅ En un arreglo, Object.keys() devuelve sus índices propios enumerables como strings ('0', '1')." },
      { text: '["x", "y"]', correct: false, feedback: "❌ 'x' y 'y' son los valores, no las claves; las claves son los índices '0' y '1'." },
      { text: '[0, 1]', correct: false, feedback: "❌ Las claves devueltas son strings ('0', '1'), no números." },
      { text: '["0", "1", "length"]', correct: false, feedback: "❌ La propiedad length de un arreglo no es enumerable, por lo que no aparece." },
    ],
    explanation: "Para un arreglo, `Object.keys()` devuelve sus índices enumerables como `string` (`'0'`, `'1'`, ...) y omite `length` (no enumerable).",
  },
  {
    code: "// ¿Qué tipo de valor devuelve Object.keys(obj)?",
    question: "¿Qué devuelve `Object.keys(obj)`?",
    hint: "Un nuevo arreglo con los nombres de las propiedades propias enumerables.",
    options: [
      { text: "Un nuevo arreglo de strings con las claves propias enumerables", correct: true, feedback: "✅ Object.keys() devuelve un nuevo Array de strings con las claves propias enumerables." },
      { text: "Un arreglo con los valores de las propiedades", correct: false, feedback: "❌ Devuelve las claves (nombres de propiedad), no los valores." },
      { text: "Un iterador", correct: false, feedback: "❌ Devuelve un Array, no un iterador." },
      { text: "El mismo objeto mutado", correct: false, feedback: "❌ No muta el objeto; devuelve un nuevo arreglo." },
    ],
    explanation: "`Object.keys()` devuelve un nuevo `Array` con las claves de propiedad propias enumerables.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.keys(obj) el objeto recibido?",
    question: "¿`Object.keys(obj)` modifica `obj`?",
    hint: "No, no muta obj.",
    options: [
      { text: "No, no muta el objeto", correct: true, feedback: "✅ Object.keys() solo lee las claves propias enumerables y no muta el objeto." },
      { text: "Sí, ordena las propiedades de obj en su lugar", correct: false, feedback: "❌ No reordena ni muta las propiedades de obj." },
      { text: "Sí, elimina propiedades no enumerables", correct: false, feedback: "❌ No altera el objeto." },
      { text: "Solo muta objetos creados con Object.create(null)", correct: false, feedback: "❌ Nunca muta el objeto." },
    ],
    explanation: "`Object.keys()` no muta el objeto recibido.",
  },
  {
    code: "const o = {};\nObject.defineProperty(o, 'interna', { value: 42, enumerable: false });\no.publica = 1;\nconsole.log(Object.keys(o));",
    question: "¿Qué devuelve `Object.keys(o)` si `'interna'` fue definida con `enumerable: false`?",
    hint: "Solo incluye propiedades enumerables ('publica').",
    options: [
      { text: '["publica"]', correct: true, feedback: "✅ 'interna' no es enumerable, por lo que Object.keys(o) devuelve solo ['publica']." },
      { text: '["interna", "publica"]', correct: false, feedback: "❌ Las propiedades con enumerable: false son excluidas por Object.keys()." },
      { text: '["interna"]', correct: false, feedback: "❌ 'interna' es no enumerable y 'publica' sí es enumerable." },
      { text: "[]", correct: false, feedback: "❌ 'publica' sí es una propiedad propia enumerable." },
    ],
    explanation: "`Object.keys()` incluye únicamente propiedades propias **enumerables**.",
  },
  {
    code: "const item = { titulo: 'Libro', precio: 30 };\nconsole.log(Object.keys(item).length);",
    question: "¿Qué imprime `console.log(Object.keys(item).length)`?",
    hint: "Hay 2 claves propias enumerables ('titulo' y 'precio').",
    options: [
      { text: "2", correct: true, feedback: "✅ Object.keys(item) devuelve ['titulo', 'precio'], cuya longitud es 2." },
      { text: "60", correct: false, feedback: "❌ Cuenta la cantidad de claves (2), no la suma de los valores." },
      { text: "0", correct: false, feedback: "❌ item tiene dos claves propias enumerables." },
      { text: "undefined", correct: false, feedback: "❌ Todo arreglo tiene propiedad length (2)." },
    ],
    explanation: "`Object.keys(item)` tiene 2 elementos, por lo que `.length` es `2`.",
  },
  {
    code: "// ¿Qué método devuelve los valores en lugar de las claves de las propiedades propias enumerables?",
    question: "¿Qué método estático de `Object` devuelve un arreglo con los **valores** de las propiedades propias enumerables?",
    hint: "Object.values().",
    options: [
      { text: "Object.values()", correct: true, feedback: "✅ Object.values() devuelve un arreglo con los valores de las propiedades propias enumerables." },
      { text: "Object.is()", correct: false, feedback: "❌ Object.is() compara si dos valores son el mismo valor." },
      { text: "Object.create()", correct: false, feedback: "❌ Object.create() crea un nuevo objeto con el prototipo especificado." },
      { text: "Object.assign()", correct: false, feedback: "❌ Object.assign() copia propiedades enumerables propias a un objeto destino." },
    ],
    explanation: "`Object.keys()` devuelve las claves; `Object.values()` devuelve los valores correspondientes.",
  },
  {
    code: "// ¿En qué orden devuelve Object.keys() las claves?",
    question: "¿En qué orden recorre y devuelve `Object.keys()` las propiedades propias enumerables?",
    hint: "En el mismo orden que un bucle for...in.",
    options: [
      { text: "En el mismo orden que un bucle for...in (claves de cadena propias enumerables)", correct: true, feedback: "✅ Object.keys() devuelve las claves en el mismo orden en que las recorrería un bucle for...in." },
      { text: "En orden alfabético inverso siempre", correct: false, feedback: "❌ No ordena alfabéticamente de forma arbitraria; sigue el orden de enumeración del motor (igual que for...in)." },
      { text: "En orden aleatorio en cada llamada", correct: false, feedback: "❌ El orden de enumeración es determinista, igual que for...in." },
      { text: "Solo del último al primero", correct: false, feedback: "❌ Sigue el mismo orden que un bucle for...in." },
    ],
    explanation: "`Object.keys()` devuelve las claves en el mismo orden que un bucle `for...in`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.keys(): claves string propias y enumerables, exclusión de prototipo/Symbols/no enumerables y caso null/undefined." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de prototipo, Symbols, no enumerables o null/undefined que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.keys(obj) devuelve un arreglo de strings con las claves propias enumerables de obj, sin mutarlo." };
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

function ObjectKeysChallenge() {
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
  objectKeys: {
    emoji: "🗝️",
    title: "Object.keys()",
    desc: "devuelve un arreglo con las claves string propias y enumerables del objeto en el mismo orden que for...in",
    color: "#38bdf8",
    code: "const keys = Object.keys({ a: 1, b: 2 }); // ['a', 'b']",
    role: "Centro de esta página: método estático de Object para obtener las claves string propias y enumerables de un objeto.",
    extremo: "CLAVES DE OBJETO",
    accion: "EXTRAE CLAVES PROPIAS",
    retorno: "string[]",
    muta: "NO",
    costo: "O(propiedades)",
  },
  hasOwnComp: {
    emoji: "🔑",
    title: "Object.hasOwn()",
    desc: "comprueba si una clave concreta es propiedad propia del objeto",
    color: "#4ade80",
    code: 'Object.hasOwn(obj, "a"); // true',
    role: "Se vincula con la noción de propiedad propia que usa Object.keys() para filtrar claves del objeto y no del prototipo.",
    extremo: "PROPIEDAD PROPIA",
    accion: "VERIFICA UNA CLAVE",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  forInComp: {
    emoji: "🔁",
    title: "Bucle for...in",
    desc: "recorre propiedades enumerables incluyendo las de la cadena de prototipos",
    color: "#fbbf24",
    code: "for (const k in obj) { /* propias + heredadas */ }",
    role: "Object.keys() sigue el mismo orden de enumeración que for...in, pero solo para propiedades propias enumerables.",
    extremo: "ORDEN DE ENUMERACIÓN",
    accion: "RECORRE CON HERENCIA",
    retorno: "sentencia de bucle",
    muta: "NO",
    costo: "O(propiedades)",
  },
  enumerableComp: {
    emoji: "🏷️",
    title: "Propiedades enumerables",
    desc: "propiedades con enumerable: true que aparecen en Object.keys()",
    color: "#c084fc",
    code: "Object.defineProperty(o, 'x', { value: 1, enumerable: false });",
    role: "Define qué propiedades propias aparecen en el arreglo devuelto por Object.keys().",
    extremo: "DESCRIPTOR ENUMERABLE",
    accion: "FILTRA VISIBILIDAD",
    retorno: "boolean (descriptor)",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectKeysConceptMap() {
  const [selected, setSelected] = useState("objectKeys");

  const positions = {
    objectKeys: { x: 330, y: 170 },
    hasOwnComp: { x: 40, y: 20 },
    forInComp: { x: 620, y: 20 },
    enumerableComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "okConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ho", target: "hasOwnComp", sh: "l", th: "b", label: "criterio propio", color: "#4ade80", animated: true },
    { id: "e-fi", target: "forInComp", sh: "r", th: "b", label: "mismo orden", color: "#fbbf24" },
    { id: "e-en", target: "enumerableComp", sh: "b", th: "t", label: "solo enumerables", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectKeys",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectKeys" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-keys") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-keys", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.keys() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectKeysPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🗝️</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.keys()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.keys()</code> devuelve un arreglo de los nombres de propiedades enumerables propias de un objeto dado, en el mismo orden que los proporcionados por un bucle <code>for...in</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que extrae las claves de tipo cadena propias y enumerables de un objeto y las devuelve en un nuevo arreglo, sin mutar el objeto.
        </p>
        <CodeBlock code={'const usuario = { nombre: "Sofía", activo: true };\nconsole.log(Object.keys(usuario)); // ["nombre", "activo"]'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener un arreglo con las claves propias enumerables de un objeto para iterar o transformar con métodos de arreglo</li>
          <li>Contar cuántas claves propias enumerables tiene un objeto mediante <code>.length</code></li>
          <li>Inspeccionar propiedades propias sin mezclar propiedades heredadas de la cadena de prototipos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un objeto (<code>obj</code>; si es <code>null</code> o <code>undefined</code>, lanza <code>TypeError</code>) y devuelve un nuevo arreglo con los nombres de sus propiedades propias enumerables (de cadena), en el mismo orden que un bucle <code>for...in</code>. Excluye propiedades heredadas del prototipo, propiedades no enumerables y claves de tipo <code>Symbol</code>, sin mutar <code>obj</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              Objeto cuyas claves propias enumerables se desean obtener (no puede ser <code>null</code> ni <code>undefined</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array&lt;string&gt;</code></p>
            <p className="param-note">
              Un nuevo arreglo de cadenas que representa las propiedades enumerables propias del objeto dado.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.keys()</code> con propiedades propias vs heredadas, exclusión de <code>Symbol</code> y no enumerables, arreglos y el caso trampa con <code>null</code>.
        </p>
        <ObjectKeysSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectKeysExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción sin mutación</h3>
        <ObjectKeysDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Claves propias enumerables de un objeto</h4>
            <CodeBlock code={'const config = { host: "localhost", port: 8080 };\nconsole.log(Object.keys(config)); // ["host", "port"]'} />
          </div>
          <div className="example-item">
            <h4>2. Iterar claves y acceder a sus valores</h4>
            <CodeBlock code={'const stock = { manzanas: 12, peras: 8 };\nObject.keys(stock).forEach((clave) => {\n  console.log(clave, stock[clave]);\n});'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar propiedades heredadas o claves Symbol, o pasar null</h4>
            <CodeBlock code={'const base = { heredada: 1 };\nconst hijo = Object.create(base);\nhijo.propia = 2;\nconsole.log(Object.keys(hijo)); // ["propia"]\n// Object.keys(null); // TypeError'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar propiedades heredadas del prototipo</strong>
              <code>Object.keys()</code> devuelve solo propiedades propias; las heredadas en la cadena de prototipos no aparecen.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar claves Symbol o propiedades no enumerables</strong>
              Las claves <code>Symbol</code> y las propiedades con <code>enumerable: false</code> se omiten del arreglo resultante.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar null o undefined</strong>
              <code>Object.keys(null)</code> y <code>Object.keys(undefined)</code> lanzan <code>TypeError</code>.
            </div>
          </div>
        </div>

        <ObjectKeysChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Recorrido de diccionarios o registros:</strong> obtener las claves propias para recorrer, validar o filtrar campos de un objeto.</li>
          <li><Briefcase size={14} /> <strong>Conteo de propiedades propias:</strong> verificar rápidamente cuántas claves propias enumerables tiene un objeto usando <code>.length</code>.</li>
          <li><Briefcase size={14} /> <strong>Construcción de listas o etiquetas dinámicas:</strong> usar las claves como nombres de campos, columnas o encabezados.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectKeysConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.keys(obj)</code> es como <strong>anotar en una lista solo las etiquetas pegadas por fuera en tu propia caja</strong>—sin copiar las de la caja de respaldo del prototipo ni las etiquetas ocultas o de otro tipo—sin mover nada dentro de la caja.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/keys" target="_blank" rel="noreferrer">
              Object.keys()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.keys)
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