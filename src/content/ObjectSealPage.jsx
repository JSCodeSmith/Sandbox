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
import "./ObjectSealPage.css";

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
function SealFlowNode({ data }) {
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

function SealConceptNode({ data }) {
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

const nodeTypes = { osFlow: SealFlowNode, osConcept: SealConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_SEAL_CASES = [
  {
    id: "SEAL_EDIT_VALUE",
    tag: "VALOR EDITABLE PERMITIDO",
    title: "Object.seal(obj) -> permite modificar valores",
    code: "const ficha = Object.seal({ puntos: 10, activo: true });\nficha.puntos = 25; // Permitido si es escribible\n// Object.isSealed(ficha) === true",
    run: () => {
      const ficha = Object.seal({ puntos: 10, activo: true });
      ficha.puntos = 25;
      return {
        trap: false,
        value: `sealed: ${String(Object.isSealed(ficha))} | ${JSON.stringify(ficha)}`,
        detail: "Estructura fija, valor editable",
      };
    },
    note: "Object.seal() impide agregar o borrar propiedades y fija configurable: false, pero permite cambiar el valor de propiedades escribibles existentes.",
  },
  {
    id: "STRICT_ADD_DELETE_TRAP",
    tag: "STRICT MODE -> TYPEERROR",
    title: "Agregar o borrar propiedad en objeto sellado",
    code: "'use strict';\nconst sealed = Object.seal({ a: 1 });\ndelete sealed.a; // TypeError en strict mode\n// sealed.b = 2; // TypeError en strict mode",
    run: () => {
      const sealed = Object.seal({ a: 1 });
      let errName = "Sin error";
      try {
        delete sealed.a;
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} al borrar en strict mode | a sigue en ${sealed.a}`,
        detail: "Alta y baja bloqueadas",
      };
    },
    note: "Caso trampa: en modo estricto (incluyendo módulos ESM), agregar nuevas propiedades o eliminar existentes en un objeto sellado lanza TypeError.",
  },
  {
    id: "SHALLOW_SEAL_TRAP",
    tag: "TRAMPA SUPERFICIAL",
    title: "Object.seal() es superficial (anidado libre)",
    code: "const caja = Object.seal({ meta: { tag: 'v1' } });\ncaja.meta.extra = 'nuevo'; // ¡Funciona en meta porque no está sellado!",
    run: () => {
      const caja = Object.seal({ meta: { tag: "v1" } });
      caja.meta.extra = "nuevo";
      return {
        trap: true,
        value: `meta: ${JSON.stringify(caja.meta)}`,
        detail: "Superficial: anidado sin sellar",
      };
    },
    note: "Caso trampa: Object.seal() actúa solo sobre el primer nivel del objeto; objetos anidados conservan su propio estado de extensibilidad/sellado.",
  },
  {
    id: "NON_OBJECT_ES6",
    tag: "ARGUMENTO NO OBJETO",
    title: "Object.seal('hola') en ES2015+",
    code: "// En ES2015+, si el argumento no es un objeto, lo devuelve tal cual\nObject.seal('hola'); // 'hola'",
    run: () => {
      const val = Object.seal("hola");
      return {
        trap: false,
        value: `"${String(val)}"`,
        detail: "Devuelve primitivo sin error",
      };
    },
    note: "En ES2015+ (ES6+), si el argumento pasado a Object.seal() no es un objeto, devuelve ese mismo valor sin lanzar TypeError.",
  },
];

function ObjectSealSimulator() {
  const [selectedId, setSelectedId] = useState("SEAL_EDIT_VALUE");
  const [simResult, setSimResult] = useState(() => OBJECT_SEAL_CASES[0].run());

  const current = OBJECT_SEAL_CASES.find((c) => c.id === selectedId) || OBJECT_SEAL_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_SEAL_CASES.find((c) => c.id === id) || OBJECT_SEAL_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("SEAL_EDIT_VALUE");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_SEAL_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.seal(obj)</code>:
          </div>

          <div className="oseal-cases-grid">
            {OBJECT_SEAL_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oseal-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "sealed"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oseal-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "SEAL"}</span>
                  </div>
                  <div className="oseal-case-key">{c.title}</div>
                  <div className="oseal-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="oseal-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.seal(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Sella superficialmente <code>obj</code> en el lugar y devuelve la misma referencia (salvo primitivos en ES2015+).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.seal()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>=== obj</span>
          <span className="state-desc">Misma referencia.</span>
        </div>
        <div className="state-card">
          <span className="state-label">alcance</span>
          <span className="state-value" style={{ fontSize: 10 }}>Superficial</span>
          <span className="state-desc">Nivel propio directo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "oseal-trap" : "oseal-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Alerta/Error" : "Sellado"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>SÍ</span>
          <span className="state-desc">Sella obj en el lugar.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir objeto objetivo", line: "const registro = { estado: 'abierto', total: 50 };" },
  { tag: "paso 2 · impedir agregar propiedades nuevas", line: "// Marca el objeto como no extensible (Object.isExtensible(obj) === false)" },
  { tag: "paso 3 · fijar configurable: false manteniendo escritura", line: "// Impide borrar o reconfigurar propiedades propias; valores escribibles siguen editables" },
  { tag: "paso 4 · retornar el mismo objeto sellado", line: "const sellado = Object.seal(registro); // sellado === registro" },
];

function ObjectSealExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["os1", "os2", "os3", "os4"];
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
      id: "os1", type: "osFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO ENTRADA", title: "obj", desc: "Recibe el objeto a sellar (en ES2015+ devuelve primitivos tal cual)", color: "#38bdf8", state: stateOf("os1") },
    },
    {
      id: "os2", type: "osFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SIN NUEVAS PROPIEDADES", title: "No extensible", desc: "Impide agregar propiedades propias nuevas", color: "#fbbf24", state: stateOf("os2") },
    },
    {
      id: "os3", type: "osFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SIN BORRAR · VALORES EDITABLES", title: "configurable: false", desc: "Impide borrar/reconfigurar; permite modificar valores escribibles", color: "#4ade80", state: stateOf("os3") },
    },
    {
      id: "os4", type: "osFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Misma referencia", desc: "Sella obj en el lugar y devuelve === obj", color: "#c084fc", state: stateOf("os4") },
    },
  ];

  const edges = [
    ["os1", "os2", "bloquea altas"],
    ["os2", "os3", "bloquea bajas"],
    ["os3", "os4", "retorna obj"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.seal()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo sella Object.seal()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.seal() sella superficialmente obj y devuelve la misma referencia"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SELLADO SUPERFICIAL
   ══════════════════════════════════════════════ */
function ObjectSealDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Sellando…" : "Simular Object.seal(obj)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">obj (mutado a sellado)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "Sellado (valores editables)" : "Objeto editable"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.seal()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔒 MISMA REF" : "⏳ SELLANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "=== obj" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.seal(obj) para ver que sella superficialmente y devuelve la misma referencia."}
        {phase === "running" && "⚙️ Bloqueando alta/baja de propiedades y fijando configurable: false…"}
        {phase === "done" && "✅ Listo: obj quedó sellado (sin agregar/borrar propiedades, pero con valores escribibles editables)."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = Object.seal({ count: 1 });\nobj.count = 5;\nconsole.log(obj.count);",
    question: "⚠️ Caso trampa: `obj` está sellado con `Object.seal()`, ¿qué imprime `console.log(obj.count)` tras asignar `5`?",
    hint: "Object.seal() permite modificar los valores de propiedades escribibles existentes.",
    options: [
      { text: "5 (Object.seal() permite modificar valores de propiedades escribibles existentes)", correct: true, feedback: "✅ A diferencia de Object.freeze(), Object.seal() sí permite cambiar el valor de propiedades existentes escribibles." },
      { text: "1 (no permite cambiar valores)", correct: false, feedback: "❌ Bloquear el cambio de valores existentes escribibles es propio de Object.freeze(), no de Object.seal()." },
      { text: "Lanza TypeError siempre", correct: false, feedback: "❌ Reasignar 'count' (escribible) en un objeto sellado es válido." },
      { text: "undefined", correct: false, feedback: "❌ obj.count pasa a valer 5." },
    ],
    explanation: "`Object.seal()` impide agregar o borrar propiedades propias, pero permite modificar valores de propiedades escribibles existentes.",
  },
  {
    code: "'use strict';\nconst obj = Object.seal({ count: 1 });\nobj.extra = 2;",
    question: "¿Qué ocurre al intentar agregar una nueva propiedad (`obj.extra = 2`) a un objeto sellado en modo estricto?",
    hint: "Un objeto sellado no es extensible; en modo estricto lanza TypeError.",
    options: [
      { text: "Lanza TypeError y no agrega 'extra'", correct: true, feedback: "✅ Un objeto sellado no permite agregar nuevas propiedades; en modo estricto lanza TypeError." },
      { text: "Agrega 'extra: 2' normalmente", correct: false, feedback: "❌ No se pueden agregar propiedades a un objeto sellado." },
      { text: "Devuelve 2 sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
      { text: "Borra 'count'", correct: false, feedback: "❌ No modifica 'count'; lanza TypeError en strict mode." },
    ],
    explanation: "`Object.seal()` impide agregar nuevas propiedades (`Object.isExtensible(obj) === false`).",
  },
  {
    code: "'use strict';\nconst obj = Object.seal({ count: 1 });\ndelete obj.count;",
    question: "⚠️ Caso trampa: ¿qué ocurre al intentar eliminar (`delete obj.count`) una propiedad de un objeto sellado en modo estricto?",
    hint: "Las propiedades de un objeto sellado no son configurables (configurable: false) y no pueden borrarse.",
    options: [
      { text: "Lanza TypeError y conserva 'count'", correct: true, feedback: "✅ Las propiedades de un objeto sellado tienen configurable: false y no se pueden eliminar; en strict mode lanza TypeError." },
      { text: "Borra 'count' y devuelve true", correct: false, feedback: "❌ 'count' no puede eliminarse en un objeto sellado." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
      { text: "Convierte 'count' en null", correct: false, feedback: "❌ No cambia el valor a null; lanza TypeError en strict mode." },
    ],
    explanation: "`Object.seal()` fija `configurable: false` en las propiedades propias existentes, impidiendo eliminarlas.",
  },
  {
    code: "const original = { x: 10 };\nconst sellado = Object.seal(original);\nconsole.log(sellado === original, Object.isSealed(original));",
    question: "¿Qué imprime `console.log(sellado === original, Object.isSealed(original))`?",
    hint: "Object.seal() sella el objeto en el lugar y devuelve la misma referencia.",
    options: [
      { text: "true true", correct: true, feedback: "✅ Object.seal() devuelve la misma referencia (sellado === original es true) y deja el objeto sellado (Object.isSealed(original) es true)." },
      { text: "false true", correct: false, feedback: "❌ No crea un objeto nuevo; devuelve la misma referencia original." },
      { text: "true false", correct: false, feedback: "❌ Tras Object.seal(original), Object.isSealed(original) es true." },
      { text: "false false", correct: false, feedback: "❌ Devuelve la misma referencia y sella el objeto." },
    ],
    explanation: "`Object.seal(obj)` muta `obj` en el lugar para sellarlo y devuelve la misma referencia (`=== obj`).",
  },
  {
    code: "const s = Object.seal({ nested: { ok: false } });\ns.nested.ok = true;\nconsole.log(s.nested.ok);",
    question: "⚠️ Caso trampa: como `Object.seal()` es superficial, ¿qué imprime `s.nested.ok` tras asignar `true`?",
    hint: "El objeto anidado s.nested no queda sellado por Object.seal(s).",
    options: [
      { text: "true (Object.seal() es superficial)", correct: true, feedback: "✅ Object.seal() actúa solo sobre el primer nivel; s.nested sigue siendo un objeto independiente no sellado." },
      { text: "false (queda sellado profundamente)", correct: false, feedback: "❌ Object.seal() es superficial, no profundo." },
      { text: "Lanza TypeError siempre", correct: false, feedback: "❌ s.nested no está sellado, por lo que asignar s.nested.ok = true funciona." },
      { text: "undefined", correct: false, feedback: "❌ s.nested.ok pasa a valer true." },
    ],
    explanation: "`Object.seal()` es superficial: los objetos anidados dentro de las propiedades no se sellan automáticamente.",
  },
  {
    code: "// ES2015+ (ES6+)\nconsole.log(Object.seal(true));",
    question: "⚠️ Caso trampa: en ES2015+ (ES6+), ¿qué devuelve `Object.seal(true)` cuando el argumento no es un objeto?",
    hint: "Devuelve el mismo valor primitivo sin lanzar error.",
    options: [
      { text: "true (devuelve el valor tal cual sin lanzar error)", correct: true, feedback: "✅ En ES2015+, si el argumento no es un objeto, Object.seal() devuelve el mismo valor sin lanzar TypeError." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ En ES2015+ no lanza TypeError al recibir un booleano/primitivo." },
      { text: "false", correct: false, feedback: "❌ Devuelve true." },
      { text: "{}", correct: false, feedback: "❌ Devuelve el mismo valor true." },
    ],
    explanation: "En ES2015+, `Object.seal()` devuelve tal cual cualquier argumento que no sea un objeto.",
  },
  {
    code: "// ¿Qué método verifica si un objeto está sellado?",
    question: "¿Qué método estático de `Object` comprueba si un objeto está sellado?",
    hint: "Object.isSealed().",
    options: [
      { text: "Object.isSealed()", correct: true, feedback: "✅ Object.isSealed(obj) devuelve true si el objeto está sellado." },
      { text: "Object.isFrozen()", correct: false, feedback: "❌ Object.isFrozen() verifica si un objeto está congelado." },
      { text: "Object.isExtensible()", correct: false, feedback: "❌ Object.isExtensible() indica si se pueden agregar propiedades a un objeto." },
      { text: "Object.hasOwn()", correct: false, feedback: "❌ Object.hasOwn() comprueba si una propiedad es propia." },
    ],
    explanation: "`Object.isSealed()` determina si un objeto está sellado.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.seal(obj) el objeto recibido?",
    question: "¿`Object.seal(obj)` modifica el objeto `obj`?",
    hint: "Sí, lo sella en el lugar.",
    options: [
      { text: "Sí, sella obj en el lugar y devuelve la misma referencia", correct: true, feedback: "✅ Object.seal(obj) modifica el objeto en el lugar para sellarlo y devuelve la misma referencia." },
      { text: "No, crea un clon nuevo sin tocar obj", correct: false, feedback: "❌ No crea un clon nuevo; sella el mismo objeto obj." },
      { text: "Solo si obj no tiene propiedades", correct: false, feedback: "❌ Sella cualquier objeto recibido." },
      { text: "Solo en modo no estricto", correct: false, feedback: "❌ Sella obj en el lugar en cualquier modo." },
    ],
    explanation: "`Object.seal(obj)` sella `obj` directamente en el lugar y retorna la misma referencia.",
  },
  {
    code: "// ¿Cuándo preferir Object.seal() frente a Object.freeze()?",
    question: "¿En qué situación encaja mejor `Object.seal()` que `Object.freeze()`?",
    hint: "Cuando querés fijar la forma/claves del objeto (sin agregar ni borrar), pero seguir actualizando valores de propiedades existentes.",
    options: [
      { text: "Cuando querés impedir agregar o borrar propiedades, pero permitir actualizar los valores de propiedades existentes", correct: true, feedback: "✅ Object.seal() mantiene fija la estructura de propiedades pero permite modificar valores escribibles existentes." },
      { text: "Cuando necesitás clonar profundamente un objeto", correct: false, feedback: "❌ Ni Object.seal() ni Object.freeze() clonan profundamente." },
      { text: "Cuando necesitás un objeto de prototipo nulo", correct: false, feedback: "❌ Eso se logra con Object.create(null)." },
      { text: "Cuando querés convertir un arreglo en pares [clave, valor]", correct: false, feedback: "❌ Eso es Object.entries()." },
    ],
    explanation: "`Object.seal()` es ideal cuando la estructura de claves debe mantenerse fija pero los valores de propiedades existentes pueden cambiar.",
  },
  {
    code: "// ¿Qué pasa si una propiedad en un objeto sellado ya tenía writable: false antes de sellar?",
    question: "Si una propiedad propia ya tenía `writable: false` antes de llamar a `Object.seal(obj)`, ¿puede modificarse su valor después de sellar?",
    hint: "No, porque ya no era escribible (writable: false).",
    options: [
      { text: "No, sigue sin poder escribirse porque writable ya era false", correct: true, feedback: "✅ Object.seal() no vuelve escribible una propiedad que ya tenía writable: false." },
      { text: "Sí, Object.seal() la vuelve escribible", correct: false, feedback: "❌ Object.seal() no cambia writable de false a true." },
      { text: "Se elimina automáticamente", correct: false, feedback: "❌ Las propiedades no se eliminan al sellar." },
      { text: "Se convierte en getter", correct: false, feedback: "❌ No transforma propiedades de datos en getters." },
    ],
    explanation: "`Object.seal()` respeta los descriptores existentes y no convierte una propiedad no escribible (`writable: false`) en escribible.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.seal(): estructura fija, valores escribibles editables, alcance superficial y diferencia con Object.freeze()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de valores editables, strict mode o alcance superficial que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.seal(obj) sella superficialmente obj en el lugar, impide agregar/borrar propiedades y permite modificar valores escribibles." };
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

function ObjectSealChallenge() {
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
  objectSeal: {
    emoji: "🔒",
    title: "Object.seal()",
    desc: "sella superficialmente un objeto en el lugar, impidiendo agregar o borrar propiedades pero permitiendo modificar valores escribibles",
    color: "#38bdf8",
    code: "const sealed = Object.seal({ valor: 1 });\nsealed.valor = 2; // permitido",
    role: "Centro de esta página: método estático de Object para fijar la estructura de propiedades propias sin bloquear valores escribibles.",
    extremo: "SELLADO SUPERFICIAL",
    accion: "BLOQUEA ALTA/BAJA",
    retorno: "Object (misma ref)",
    muta: "SÍ (sella en el lugar)",
    costo: "O(propiedades)",
  },
  isSealedComp: {
    emoji: "🔍",
    title: "Object.isSealed()",
    desc: "comprueba si un objeto está sellado",
    color: "#4ade80",
    code: "Object.isSealed(Object.seal({})); // true",
    role: "Permite verificar en tiempo de ejecución si el objeto se encuentra sellado.",
    extremo: "VERIFICACIÓN",
    accion: "CONSULTA ESTADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  objectFreezeComp: {
    emoji: "🧊",
    title: "Object.freeze()",
    desc: "además de impedir agregar o borrar propiedades, impide modificar valores de propiedades existentes",
    color: "#fbbf24",
    code: "const frozen = Object.freeze({ valor: 1 }); // frozen.valor = 2 falla en strict mode",
    role: "Más restrictivo que Object.seal(): bloquea también la reasignación de propiedades de datos propias.",
    extremo: "CONGELAMIENTO TOTAL DE NIVEL",
    accion: "BLOQUEA TAMBIÉN VALORES",
    retorno: "Object (misma ref)",
    muta: "SÍ (congela en el lugar)",
    costo: "O(propiedades)",
  },
  preventExtComp: {
    emoji: "🚧",
    title: "Object.preventExtensions()",
    desc: "impide agregar nuevas propiedades, pero aún permite eliminar propiedades configurables existentes",
    color: "#c084fc",
    code: "const noExt = Object.preventExtensions({ a: 1 }); // delete noExt.a sigue permitido",
    role: "Nivel base de restricción estructural: bloquea altas, mientras que seal() agrega configurable: false para bloquear bajas.",
    extremo: "NO EXTENSIBLE",
    accion: "BLOQUEA SOLO ALTAS",
    retorno: "Object (misma ref)",
    muta: "SÍ (bloquea en el lugar)",
    costo: "O(propiedades)",
  },
};

function ObjectSealConceptMap() {
  const [selected, setSelected] = useState("objectSeal");

  const positions = {
    objectSeal: { x: 330, y: 170 },
    isSealedComp: { x: 40, y: 20 },
    objectFreezeComp: { x: 620, y: 20 },
    preventExtComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "osConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-is", target: "isSealedComp", sh: "l", th: "b", label: "comprueba sellado", color: "#4ade80", animated: true },
    { id: "e-of", target: "objectFreezeComp", sh: "r", th: "b", label: "vs congelar valores", color: "#fbbf24" },
    { id: "e-pe", target: "preventExtComp", sh: "b", th: "t", label: "extiende no-extensible", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectSeal",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectSeal" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-seal") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-seal", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.seal() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectSealPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔒</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.seal()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.seal()</code> sella un objeto. Sellar un objeto evita que se le agreguen nuevas propiedades y marca todas las propiedades existentes como no configurables. Esto tiene el efecto de evitar que las propiedades se eliminen o conviertan en propiedades de acceso (<em>getters</em> o <em>setters</em>), aunque los valores de las propiedades de datos aún se pueden modificar, siempre que sean escribibles.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que sella un objeto de forma superficial: bloquea agregar o eliminar propiedades propias y fija <code>configurable: false</code>, pero permite actualizar los valores de las propiedades escribibles existentes y devuelve la misma referencia.
        </p>
        <CodeBlock code={"const marcador = Object.seal({ local: 0, visitante: 0 });\nmarcador.local = 1; // Permitido\nconsole.log(Object.isSealed(marcador)); // true"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mantener fijo el conjunto de propiedades propias de un objeto (sin altas ni bajas) mientras se actualizan sus valores</li>
          <li>Evitar eliminaciones accidentales de propiedades clave en objetos de estado o registro</li>
          <li>Detectar intentos de agregar o borrar propiedades en modo estricto (donde se lanza <code>TypeError</code>)</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>obj</code> (en ES2015+, si no es un objeto, lo devuelve directamente sin lanzar error). Marca el objeto como no extensible y establece <code>configurable: false</code> en sus propiedades propias existentes, devolviendo el mismo objeto (<code>=== obj</code>). Las propiedades de datos que ya sean escribibles (<code>writable: true</code>) pueden cambiar su valor; al ser superficial, los objetos anidados no quedan sellados automáticamente.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              Objeto a sellar (si no es un objeto, en ES2015+ se devuelve tal cual).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code></p>
            <p className="param-note">
              El mismo objeto sellado (o el valor recibido si no es un objeto).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.seal()</code> modificando valores escribibles, el error en modo estricto al agregar/borrar propiedades, el sellado superficial y valores no-objeto.
        </p>
        <ObjectSealSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectSealExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de sellado superficial</h3>
        <ObjectSealDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Sellar un objeto y actualizar un valor existente</h4>
            <CodeBlock code={"const sesion = Object.seal({ usuario: 'ana', activa: false });\nsesion.activa = true;\nconsole.log(sesion.activa); // true"} />
          </div>
          <div className="example-item">
            <h4>2. Verificar si un objeto está sellado con Object.isSealed()</h4>
            <CodeBlock code={"const o = { id: 1 };\nObject.seal(o);\nconsole.log(Object.isSealed(o)); // true"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: intentar agregar o borrar propiedades en strict mode</h4>
            <CodeBlock code={"'use strict';\nconst s = Object.seal({ clave: 'v1' });\n// s.nueva = 'v2'; // TypeError\n// delete s.clave; // TypeError"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Object.seal() impide cambiar los valores de propiedades existentes</strong>
              A diferencia de <code>Object.freeze()</code>, <code>Object.seal()</code> sí permite modificar los valores de propiedades escribibles ya existentes.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar agregar o eliminar propiedades en modo estricto</strong>
              En modo estricto (incluyendo módulos ESM), agregar una propiedad nueva o eliminar una existente en un objeto sellado lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Object.seal() es profundo o crea un clon</strong>
              Es superficial (no sella objetos anidados) y sella <code>obj</code> en el lugar devolviendo la misma referencia (<code>=== obj</code>).
            </div>
          </div>
        </div>

        <ObjectSealChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Estructuras con campos fijos y valores mutables:</strong> registros o estados con esquema cerrado donde los valores sí cambian.</li>
          <li><Briefcase size={14} /> <strong>Prevención de borrado de propiedades:</strong> proteger campos obligatorios contra eliminaciones accidentales.</li>
          <li><Briefcase size={14} /> <strong>Control de esquema en modo estricto:</strong> detectar añadidos o eliminaciones de propiedades no previstas.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectSealConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.seal(obj)</code> es como <strong>cerrar con pestillo una caja con casilleros fijos</strong>: no podés pegar casilleros nuevos ni arrancar los que ya están, pero sí podés cambiar lo que hay escrito adentro de cada casillero abierto (siempre en el primer nivel).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/seal" target="_blank" rel="noreferrer">
              Object.seal()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.seal)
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