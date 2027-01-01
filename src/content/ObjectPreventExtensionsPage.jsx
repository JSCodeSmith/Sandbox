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
import "./ObjectPreventExtensionsPage.css";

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
function PreventExtFlowNode({ data }) {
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

function PreventExtConceptNode({ data }) {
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

const nodeTypes = { opeFlow: PreventExtFlowNode, opeConcept: PreventExtConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_PREVENT_EXT_CASES = [
  {
    id: "PREVENT_EXT_DELETE_EDIT",
    tag: "BORRAR Y EDITAR PERMITIDOS",
    title: "Object.preventExtensions(obj) -> alta bloqueada",
    code: "const item = Object.preventExtensions({ temp: 1, ok: true });\ndelete item.temp; // Permitido (propiedad configurable)\nitem.ok = false; // Permitido (propiedad escribible)\n// Object.isExtensible(item) === false",
    run: () => {
      const item = Object.preventExtensions({ temp: 1, ok: true });
      delete item.temp;
      item.ok = false;
      return {
        trap: false,
        value: `extensible: ${String(Object.isExtensible(item))} | ${JSON.stringify(item)}`,
        detail: "Sin altas; bajas/ediciones ok",
      };
    },
    note: "Object.preventExtensions() impide agregar propiedades nuevas, pero permite borrar o editar propiedades existentes configurables y escribibles.",
  },
  {
    id: "STRICT_ADD_TRAP",
    tag: "STRICT MODE -> TYPEERROR",
    title: "Intentar agregar propiedad nueva en objeto no extensible",
    code: "'use strict';\nconst obj = Object.preventExtensions({ a: 1 });\nobj.b = 2; // TypeError en strict mode",
    run: () => {
      const obj = Object.preventExtensions({ a: 1 });
      let errName = "Sin error";
      try {
        obj.b = 2;
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} al agregar 'b' en strict mode | ${JSON.stringify(obj)}`,
        detail: "Nueva propiedad bloqueada",
      };
    },
    note: "Caso trampa: en modo estricto (incluyendo módulos ESM), agregar una propiedad nueva a un objeto no extensible lanza TypeError.",
  },
  {
    id: "SHALLOW_EXT_TRAP",
    tag: "TRAMPA SUPERFICIAL",
    title: "Propiedad anidada sigue extensible",
    code: "const base = Object.preventExtensions({ sub: { x: 1 } });\nbase.sub.y = 2; // ¡Funciona en sub porque sub sí es extensible!",
    run: () => {
      const base = Object.preventExtensions({ sub: { x: 1 } });
      base.sub.y = 2;
      return {
        trap: true,
        value: `sub: ${JSON.stringify(base.sub)} | subExtensible: ${String(Object.isExtensible(base.sub))}`,
        detail: "Superficial: sub-objeto libre",
      };
    },
    note: "Caso trampa: Object.preventExtensions() es superficial; impedir extensiones en base no impide agregar propiedades en base.sub.",
  },
  {
    id: "NON_OBJECT_ES6",
    tag: "ARGUMENTO NO OBJETO",
    title: "Object.preventExtensions(null) / 10 en ES2015+",
    code: "// En ES2015+, si el argumento no es un objeto, lo devuelve tal cual\nObject.preventExtensions(10); // 10",
    run: () => {
      const val = Object.preventExtensions(10);
      return {
        trap: false,
        value: String(val),
        detail: "Devuelve primitivo sin error",
      };
    },
    note: "En ES2015+ (ES6+), si el argumento pasado a Object.preventExtensions() no es un objeto, devuelve ese mismo valor sin lanzar TypeError.",
  },
];

function ObjectPreventExtensionsSimulator() {
  const [selectedId, setSelectedId] = useState("PREVENT_EXT_DELETE_EDIT");
  const [simResult, setSimResult] = useState(() => OBJECT_PREVENT_EXT_CASES[0].run());

  const current = OBJECT_PREVENT_EXT_CASES.find((c) => c.id === selectedId) || OBJECT_PREVENT_EXT_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_PREVENT_EXT_CASES.find((c) => c.id === id) || OBJECT_PREVENT_EXT_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("PREVENT_EXT_DELETE_EDIT");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_PREVENT_EXT_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.preventExtensions(obj)</code>:
          </div>

          <div className="opext-cases-grid">
            {OBJECT_PREVENT_EXT_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`opext-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "nonext"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="opext-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "NO-EXT"}</span>
                  </div>
                  <div className="opext-case-key">{c.title}</div>
                  <div className="opext-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="opext-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.preventExtensions(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Marca <code>obj</code> como no extensible en el lugar y devuelve la misma referencia (salvo primitivos en ES2015+).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.preventExtensions()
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
            className={`state-value state-badge ${isTrap ? "opext-trap" : "opext-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Alerta/Error" : "No extensible"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>SÍ</span>
          <span className="state-desc">Bloquea altas en obj.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir objeto objetivo", line: "const entidad = { id: 1, borrador: true };" },
  { tag: "paso 2 · desactivar extensibilidad", line: "// Object.isExtensible(entidad) pasa a ser false (impide agregar nuevas propiedades)" },
  { tag: "paso 3 · conservar borrado y edición existentes", line: "// Propiedades configurables pueden borrarse y propiedades escribibles pueden editarse" },
  { tag: "paso 4 · retornar el mismo objeto", line: "const res = Object.preventExtensions(entidad); // res === entidad" },
];

function ObjectPreventExtensionsExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["pe1", "pe2", "pe3", "pe4"];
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
      id: "pe1", type: "opeFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO ENTRADA", title: "obj", desc: "Recibe el objeto (en ES2015+ devuelve primitivos tal cual)", color: "#38bdf8", state: stateOf("pe1") },
    },
    {
      id: "pe2", type: "opeFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · BLOQUEA NUEVAS PROPIEDADES", title: "No extensible", desc: "Impide añadir propiedades propias nuevas (TypeError en strict mode)", color: "#fbbf24", state: stateOf("pe2") },
    },
    {
      id: "pe3", type: "opeFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · BORRADO Y EDICIÓN LIBRES", title: "Propiedades existentes", desc: "Permite eliminar o modificar propiedades configurables/escribibles", color: "#4ade80", state: stateOf("pe3") },
    },
    {
      id: "pe4", type: "opeFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Misma referencia", desc: "Muta obj en el lugar y devuelve === obj", color: "#c084fc", state: stateOf("pe4") },
    },
  ];

  const edges = [
    ["pe1", "pe2", "impide altas"],
    ["pe2", "pe3", "mantiene bajas/edición"],
    ["pe3", "pe4", "retorna obj"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.preventExtensions()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.preventExtensions()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.preventExtensions() bloquea altas en obj y devuelve la misma referencia"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE BLOQUEO DE EXTENSIONES
   ══════════════════════════════════════════════ */
function ObjectPreventExtensionsDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Bloqueando altas…" : "Simular Object.preventExtensions(obj)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">obj (mutado a no extensible)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "No extensible (bajas/edición ok)" : "Extensible"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">preventExtensions()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🚧 MISMA REF" : "⏳ APLICANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.preventExtensions(obj) para ver que impide agregar propiedades nuevas sin bloquear borrados."}
        {phase === "running" && "⚙️ Marcando el objeto como no extensible…"}
        {phase === "done" && "✅ Listo: obj ya no acepta propiedades nuevas y Object.preventExtensions(obj) devolvió la misma referencia."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "'use strict';\nconst obj = Object.preventExtensions({ a: 1 });\nobj.b = 2;",
    question: "¿Qué ocurre al intentar agregar una nueva propiedad (`obj.b = 2`) a un objeto no extensible en modo estricto?",
    hint: "Object.preventExtensions() impide agregar propiedades nuevas; en modo estricto lanza TypeError.",
    options: [
      { text: "Lanza TypeError y no agrega 'b'", correct: true, feedback: "✅ Un objeto marcado con Object.preventExtensions() no acepta propiedades nuevas; en modo estricto lanza TypeError." },
      { text: "Agrega 'b: 2' normalmente", correct: false, feedback: "❌ No se pueden agregar propiedades nuevas a un objeto no extensible." },
      { text: "Elimina 'a'", correct: false, feedback: "❌ No elimina 'a'; lanza TypeError al intentar agregar 'b'." },
      { text: "Devuelve 2 sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
    ],
    explanation: "`Object.preventExtensions()` impide añadir propiedades nuevas (`Object.isExtensible(obj) === false`).",
  },
  {
    code: "const obj = Object.preventExtensions({ a: 1, b: 2 });\ndelete obj.b;\nconsole.log('b' in obj, Object.isExtensible(obj));",
    question: "⚠️ Caso trampa: ¿se puede eliminar una propiedad (`delete obj.b`) en un objeto con `Object.preventExtensions()`?",
    hint: "A diferencia de seal() y freeze(), preventExtensions() sí permite borrar propiedades configurables existentes.",
    options: [
      { text: "false false ('b' se borra y sigue siendo no extensible)", correct: true, feedback: "✅ Object.preventExtensions() permite eliminar propiedades configurables existentes ('b' in obj es false y Object.isExtensible(obj) sigue siendo false)." },
      { text: "true false (no se puede borrar)", correct: false, feedback: "❌ Impedir borrar propiedades es propio de Object.seal() y Object.freeze(), no de Object.preventExtensions()." },
      { text: "Lanza TypeError siempre", correct: false, feedback: "❌ Borrar una propiedad configurable existente es válido en un objeto con preventExtensions()." },
      { text: "false true", correct: false, feedback: "❌ Object.isExtensible(obj) permanece en false." },
    ],
    explanation: "`Object.preventExtensions()` solo impide agregar propiedades nuevas; las propiedades configurables existentes sí pueden eliminarse.",
  },
  {
    code: "const original = { x: 1 };\nconst res = Object.preventExtensions(original);\nconsole.log(res === original);",
    question: "¿Qué imprime `console.log(res === original)`?",
    hint: "Object.preventExtensions(obj) muta obj en el lugar y devuelve la misma referencia.",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.preventExtensions() devuelve la misma referencia del objeto recibido (res === original es true)." },
      { text: "false", correct: false, feedback: "❌ No crea un objeto nuevo; devuelve la misma referencia original." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el objeto recibido." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una operación válida que devuelve el mismo objeto." },
    ],
    explanation: "`Object.preventExtensions(obj)` modifica `obj` en el lugar y retorna la misma referencia.",
  },
  {
    code: "const caja = Object.preventExtensions({ meta: { n: 1 } });\ncaja.meta.m = 2;\nconsole.log(caja.meta.m);",
    question: "⚠️ Caso trampa: `caja` tiene `Object.preventExtensions()`, ¿qué imprime `caja.meta.m` tras asignar `2`?",
    hint: "Object.preventExtensions() es superficial: no impide agregar propiedades en objetos anidados.",
    options: [
      { text: "2 (Object.preventExtensions() es superficial)", correct: true, feedback: "✅ Object.preventExtensions() actúa solo en el primer nivel; caja.meta sigue siendo extensible." },
      { text: "undefined (no se puede agregar 'm')", correct: false, feedback: "❌ caja.meta no fue pasado por preventExtensions(), por lo que sí acepta la propiedad 'm'." },
      { text: "Lanza TypeError siempre", correct: false, feedback: "❌ caja.meta es extensible y permite agregar 'm: 2'." },
      { text: "1", correct: false, feedback: "❌ caja.meta.m vale 2." },
    ],
    explanation: "`Object.preventExtensions()` es superficial; los sub-objetos no se vuelven no extensibles automáticamente.",
  },
  {
    code: "// ES2015+ (ES6+)\nconsole.log(Object.preventExtensions('texto'));",
    question: "⚠️ Caso trampa: en ES2015+ (ES6+), ¿qué devuelve `Object.preventExtensions('texto')` cuando el argumento no es un objeto?",
    hint: "Devuelve el mismo valor primitivo sin lanzar error.",
    options: [
      { text: "'texto' (devuelve el valor tal cual sin lanzar error)", correct: true, feedback: "✅ En ES2015+, si el argumento no es un objeto, Object.preventExtensions() devuelve ese mismo valor sin lanzar TypeError." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ En ES2015+ no lanza TypeError al recibir un primitivo." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve 'texto'." },
      { text: "{}", correct: false, feedback: "❌ Devuelve el mismo valor 'texto'." },
    ],
    explanation: "En ES2015+, `Object.preventExtensions()` devuelve tal cual cualquier argumento que no sea un objeto.",
  },
  {
    code: "// ¿Qué método verifica si un objeto es extensible?",
    question: "¿Qué método estático de `Object` comprueba si se pueden agregar propiedades a un objeto?",
    hint: "Object.isExtensible().",
    options: [
      { text: "Object.isExtensible()", correct: true, feedback: "✅ Object.isExtensible(obj) devuelve false tras llamar a Object.preventExtensions(obj)." },
      { text: "Object.isFrozen()", correct: false, feedback: "❌ Object.isFrozen() verifica si un objeto está congelado." },
      { text: "Object.isSealed()", correct: false, feedback: "❌ Object.isSealed() verifica si un objeto está sellado." },
      { text: "Object.hasOwn()", correct: false, feedback: "❌ Object.hasOwn() verifica si una propiedad es propia." },
    ],
    explanation: "`Object.isExtensible()` indica si un objeto permite agregar nuevas propiedades.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.preventExtensions(obj) el objeto recibido?",
    question: "¿`Object.preventExtensions(obj)` muta el objeto `obj`?",
    hint: "Sí, marca el objeto como no extensible en el lugar.",
    options: [
      { text: "Sí, marca obj como no extensible en el lugar y devuelve la misma referencia", correct: true, feedback: "✅ Object.preventExtensions(obj) muta obj en el lugar para impedir nuevas propiedades y devuelve la misma referencia." },
      { text: "No, devuelve una copia nueva sin modificar obj", correct: false, feedback: "❌ No crea un clon; modifica obj en el lugar." },
      { text: "Solo en modo no estricto", correct: false, feedback: "❌ Aplica en cualquier modo." },
      { text: "Solo si obj no tiene claves", correct: false, feedback: "❌ Aplica a cualquier objeto recibido." },
    ],
    explanation: "`Object.preventExtensions(obj)` muta `obj` en el lugar y retorna su misma referencia.",
  },
  {
    code: "const o = Object.preventExtensions({ v: 10 });\no.v = 20;\nconsole.log(o.v);",
    question: "¿Qué imprime `console.log(o.v)` tras reasignar `o.v = 20` en un objeto con `Object.preventExtensions()`?",
    hint: "Las propiedades escribibles existentes siguen pudiendo modificarse.",
    options: [
      { text: "20", correct: true, feedback: "✅ Object.preventExtensions() no bloquea la escritura de propiedades existentes escribibles." },
      { text: "10", correct: false, feedback: "❌ o.v sí cambia a 20." },
      { text: "Lanza TypeError siempre", correct: false, feedback: "❌ Modificar una propiedad escribible existente está permitido." },
      { text: "undefined", correct: false, feedback: "❌ o.v pasa a ser 20." },
    ],
    explanation: "`Object.preventExtensions()` no impide modificar el valor de propiedades escribibles existentes.",
  },
  {
    code: "// ¿Qué relación existe entre preventExtensions(), seal() y freeze()?",
    question: "¿Cuál es la escala de restricción de menor a mayor en propiedades propias directas?",
    hint: "preventExtensions() bloquea altas; seal() bloquea altas y bajas; freeze() bloquea altas, bajas y modificación de valores escribibles.",
    options: [
      { text: "Object.preventExtensions() < Object.seal() < Object.freeze()", correct: true, feedback: "✅ preventExtensions() impide agregar; seal() impide agregar y borrar; freeze() impide agregar, borrar y modificar valores escribibles." },
      { text: "Object.freeze() < Object.seal() < Object.preventExtensions()", correct: false, feedback: "❌ Es el orden inverso." },
      { text: "Object.seal() < Object.preventExtensions() < Object.freeze()", correct: false, feedback: "❌ preventExtensions() es menos restrictivo que seal() porque permite borrar propiedades configurables." },
      { text: "Los tres son idénticos", correct: false, feedback: "❌ Cada nivel agrega más restricciones sobre las propiedades propias." },
    ],
    explanation: "`Object.preventExtensions()` es el primer nivel (sin nuevas propiedades), `Object.seal()` añade no-configurable, y `Object.freeze()` añade no-writable en propiedades de datos.",
  },
  {
    code: "// Una vez que un objeto pasa a ser no extensible con Object.preventExtensions(obj):",
    question: "¿Puede volver a marcarse como extensible en JavaScript estándar?",
    hint: "No, impedir extensiones es irreversible en el objeto.",
    options: [
      { text: "No, el estado no extensible es irreversible", correct: true, feedback: "✅ Una vez que un objeto es marcado como no extensible, no puede volver a hacerse extensible." },
      { text: "Sí, llamando a Object.preventExtensions(obj, false)", correct: false, feedback: "❌ Object.preventExtensions() no acepta un segundo parámetro booleano para revertirlo." },
      { text: "Sí, usando delete Object.isExtensible", correct: false, feedback: "❌ No revierte la extensibilidad del objeto." },
      { text: "Sí, asignando obj = {}", correct: false, feedback: "❌ Reasignar la variable no vuelve extensible al objeto anterior." },
    ],
    explanation: "Hacer un objeto no extensible es una operación irreversible sobre ese objeto.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.preventExtensions(): bloqueo de nuevas propiedades, borrado/edición permitidos, alcance superficial y diferencia con seal() y freeze()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de borrado permitido, strict mode o alcance superficial que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.preventExtensions(obj) impide agregar nuevas propiedades en obj y devuelve la misma referencia." };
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

function ObjectPreventExtensionsChallenge() {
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
  preventExtensions: {
    emoji: "🚧",
    title: "Object.preventExtensions()",
    desc: "impide agregar nuevas propiedades a un objeto en el lugar y devuelve la misma referencia, permitiendo borrar o editar propiedades existentes",
    color: "#38bdf8",
    code: "const obj = Object.preventExtensions({ a: 1 });",
    role: "Centro de esta página: método estático de Object para bloquear la adición de nuevas propiedades.",
    extremo: "NO EXTENSIBLE",
    accion: "BLOQUEA SOLO ALTAS",
    retorno: "Object (misma ref)",
    muta: "SÍ (bloquea en el lugar)",
    costo: "O(1)",
  },
  isExtensibleComp: {
    emoji: "🔍",
    title: "Object.isExtensible()",
    desc: "comprueba si es posible agregar nuevas propiedades a un objeto",
    color: "#4ade80",
    code: "Object.isExtensible(Object.preventExtensions({})); // false",
    role: "Permite consultar en tiempo de ejecución si el objeto acepta nuevas propiedades.",
    extremo: "VERIFICACIÓN",
    accion: "CONSULTA EXTENSIBILIDAD",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  objectSealComp: {
    emoji: "🔒",
    title: "Object.seal()",
    desc: "impide agregar propiedades (como preventExtensions) y además fija configurable: false para impedir borrarlas",
    color: "#fbbf24",
    code: "Object.seal({ a: 1 }); // no agrega ni borra; permite editar valores",
    role: "Añade la restricción de no eliminable sobre la base no extensible.",
    extremo: "SELLADO SUPERFICIAL",
    accion: "BLOQUEA ALTA Y BAJA",
    retorno: "Object (misma ref)",
    muta: "SÍ (sella en el lugar)",
    costo: "O(propiedades)",
  },
  objectFreezeComp: {
    emoji: "🧊",
    title: "Object.freeze()",
    desc: "impide agregar, borrar o modificar valores de propiedades de datos propias existentes",
    color: "#c084fc",
    code: "Object.freeze({ a: 1 }); // no agrega, no borra, no reasigna valores",
    role: "Nivel más alto de bloqueo directo sobre las propiedades propias del objeto.",
    extremo: "CONGELAMIENTO SUPERFICIAL",
    accion: "BLOQUEA ALTA, BAJA Y ESCRITURA",
    retorno: "Object (misma ref)",
    muta: "SÍ (congela en el lugar)",
    costo: "O(propiedades)",
  },
};

function ObjectPreventExtensionsConceptMap() {
  const [selected, setSelected] = useState("preventExtensions");

  const positions = {
    preventExtensions: { x: 330, y: 170 },
    isExtensibleComp: { x: 40, y: 20 },
    objectSealComp: { x: 620, y: 20 },
    objectFreezeComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "opeConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ie", target: "isExtensibleComp", sh: "l", th: "b", label: "comprueba extensibilidad", color: "#4ade80", animated: true },
    { id: "e-os", target: "objectSealComp", sh: "r", th: "b", label: "base de sellado", color: "#fbbf24" },
    { id: "e-of", target: "objectFreezeComp", sh: "b", th: "t", label: "base de congelado", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "preventExtensions",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "preventExtensions" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-prevent-extensions") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-prevent-extensions", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.preventExtensions() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectPreventExtensionsPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🚧</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.preventExtensions()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.preventExtensions()</code> evita que se agreguen nuevas propiedades a un objeto (es decir, impide que se extienda en el futuro).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que marca un objeto como no extensible de forma superficial: impide añadir nuevas propiedades propias y devuelve la misma referencia, pero todavía permite eliminar o modificar propiedades existentes configurables y escribibles.
        </p>
        <CodeBlock code={"const estado = Object.preventExtensions({ paso: 1 });\nconsole.log(Object.isExtensible(estado)); // false"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Evitar que se añadan propiedades nuevas (por ejemplo, claves mal escritas o campos extra no permitidos) a un objeto</li>
          <li>Conservar la libertad de limpiar/borrar propiedades existentes o actualizar valores escribibles</li>
          <li>Detectar intentos de añadir propiedades nuevas en modo estricto (donde se lanza <code>TypeError</code>)</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>obj</code> (en ES2015+, si no es un objeto, lo devuelve directamente sin lanzar error). Marca el objeto como no extensible (<code>[[PreventExtensions]]</code>), mutándolo en el lugar y devolviendo la misma referencia (<code>=== obj</code>). A diferencia de <code>Object.seal()</code> y <code>Object.freeze()</code>, no marca las propiedades existentes como no configurables ni no escribibles, por lo que pueden eliminarse o modificarse; al ser superficial, no afecta a objetos anidados.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              Objeto al que se le impedirá agregar nuevas propiedades (si no es un objeto, en ES2015+ se devuelve tal cual).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code></p>
            <p className="param-note">
              El mismo objeto marcado como no extensible (o el valor recibido si no es un objeto).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.preventExtensions()</code> borrando y editando propiedades existentes, el error en modo estricto al agregar claves nuevas, el alcance superficial y valores no-objeto.
        </p>
        <ObjectPreventExtensionsSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectPreventExtensionsExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de bloqueo de extensiones</h3>
        <ObjectPreventExtensionsDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Impedir nuevas propiedades permitiendo borrar o editar existentes</h4>
            <CodeBlock code={"const filtro = Object.preventExtensions({ activo: true, borrador: 'x' });\ndelete filtro.borrador;\nfiltro.activo = false;\nconsole.log(filtro); // { activo: false }"} />
          </div>
          <div className="example-item">
            <h4>2. Comprobar extensibilidad con Object.isExtensible()</h4>
            <CodeBlock code={"const o = {};\nObject.preventExtensions(o);\nconsole.log(Object.isExtensible(o)); // false"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: agregar una propiedad nueva en strict mode</h4>
            <CodeBlock code={"'use strict';\nconst o = Object.preventExtensions({ a: 1 });\n// o.b = 2; // TypeError"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Object.preventExtensions() impide borrar o editar propiedades</strong>
              A diferencia de <code>Object.freeze()</code> y <code>Object.seal()</code>, sí permite borrar propiedades configurables y editar valores escribibles existentes.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Agregar propiedades nuevas en modo estricto</strong>
              En modo estricto (incluyendo módulos ESM), intentar agregar una propiedad nueva a un objeto no extensible lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que es profundo o que no muta el objeto</strong>
              Es superficial (no afecta a objetos anidados) y muta <code>obj</code> en el lugar devolviendo la misma referencia (<code>=== obj</code>).
            </div>
          </div>
        </div>

        <ObjectPreventExtensionsChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Evitar claves extra o typos al asignar propiedades:</strong> detectar en modo estricto si se intenta agregar una propiedad no contemplada.</li>
          <li><Briefcase size={14} /> <strong>Limpieza o actualización de campos existentes:</strong> objetos donde se pueden borrar o actualizar propiedades existentes pero no añadir nuevas.</li>
          <li><Briefcase size={14} /> <strong>Base para controles más estrictos:</strong> entender la diferencia entre bloquear solo altas (<code>preventExtensions</code>), altas y bajas (<code>seal</code>), o también escritura (<code>freeze</code>).</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectPreventExtensionsConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.preventExtensions(obj)</code> es como <strong>cerrar la puerta para que no entren más piezas a un estante</strong>: no podés poner cosas nuevas en ese estante, pero sí podés sacar o cambiar de lugar las piezas que ya estaban ahí (siempre en ese nivel).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/preventExtensions" target="_blank" rel="noreferrer">
              Object.preventExtensions()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.preventextensions)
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