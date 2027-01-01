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
import "./ObjectFreezePage.css";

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
function FreezeFlowNode({ data }) {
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

function FreezeConceptNode({ data }) {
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

const nodeTypes = { ofzFlow: FreezeFlowNode, ofzConcept: FreezeConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_FREEZE_CASES = [
  {
    id: "FREEZE_SAME_REF",
    tag: "CONGELA EN EL LUGAR",
    title: "Object.freeze(obj) -> misma referencia",
    code: "const cfg = { tema: 'oscuro', limite: 10 };\nconst res = Object.freeze(cfg);\n// res === cfg (true) y Object.isFrozen(cfg) === true",
    run: () => {
      const cfg = { tema: "oscuro", limite: 10 };
      const res = Object.freeze(cfg);
      return {
        trap: false,
        value: `mismaRef: ${String(res === cfg)} | frozen: ${String(Object.isFrozen(cfg))} | ${JSON.stringify(res)}`,
        detail: "Congelado y devuelto",
      };
    },
    note: "Object.freeze() muta el objeto en el lugar para congelarlo y devuelve la misma referencia (=== obj).",
  },
  {
    id: "SHALLOW_NESTED_TRAP",
    tag: "TRAMPA SUPERFICIAL",
    title: "Propiedad anidada sigue mutable",
    code: "const usuario = Object.freeze({ nombre: 'Ana', meta: { rol: 'user' } });\nusuario.meta.rol = 'admin'; // ¡Funciona! Freeze es superficial\n// usuario.nombre = 'Luis'; // TypeError en strict mode",
    run: () => {
      const usuario = Object.freeze({ nombre: "Ana", meta: { rol: "user" } });
      usuario.meta.rol = "admin";
      return {
        trap: true,
        value: `meta.rol: "${usuario.meta.rol}" | nombre: "${usuario.nombre}"`,
        detail: "Superficial: anidado mutable",
      };
    },
    note: "Caso trampa: Object.freeze() es superficial. Congelar usuario no congela usuario.meta a menos que también se congele ese objeto.",
  },
  {
    id: "STRICT_MUTATION_TRAP",
    tag: "STRICT MODE -> TYPEERROR",
    title: "Intentar modificar o agregar en objeto congelado",
    code: "'use strict';\nconst locked = Object.freeze({ a: 1 });\nlocked.a = 2; // TypeError en strict mode\nlocked.b = 3; // TypeError en strict mode",
    run: () => {
      const locked = Object.freeze({ a: 1 });
      let errName = "Sin error";
      try {
        locked.a = 2;
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} al reasignar en strict mode | a sigue en ${locked.a}`,
        detail: "Bloqueado en strict mode",
      };
    },
    note: "Caso trampa: en modo estricto (incluyendo módulos ESM), reasignar, agregar o borrar propiedades en un objeto congelado lanza TypeError.",
  },
  {
    id: "NON_OBJECT_ES6",
    tag: "ARGUMENTO NO OBJETO",
    title: "Object.freeze(42) en ES2015+",
    code: "// En ES2015+, si el argumento no es un objeto, lo devuelve tal cual\nObject.freeze(42); // 42",
    run: () => {
      const val = Object.freeze(42);
      return {
        trap: false,
        value: String(val),
        detail: "Devuelve primitivo sin error",
      };
    },
    note: "En ES2015+ (ES6+), si el argumento pasado a Object.freeze() no es un objeto, devuelve ese mismo valor sin lanzar TypeError.",
  },
];

function ObjectFreezeSimulator() {
  const [selectedId, setSelectedId] = useState("FREEZE_SAME_REF");
  const [simResult, setSimResult] = useState(() => OBJECT_FREEZE_CASES[0].run());

  const current = OBJECT_FREEZE_CASES.find((c) => c.id === selectedId) || OBJECT_FREEZE_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_FREEZE_CASES.find((c) => c.id === id) || OBJECT_FREEZE_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("FREEZE_SAME_REF");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_FREEZE_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.freeze(obj)</code>:
          </div>

          <div className="ofrz-cases-grid">
            {OBJECT_FREEZE_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ofrz-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "frozen"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ofrz-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "FREEZE"}</span>
                  </div>
                  <div className="ofrz-case-key">{c.title}</div>
                  <div className="ofrz-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ofrz-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.freeze(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Congela superficialmente <code>obj</code> en el lugar y devuelve la misma referencia (salvo primitivos en ES2015+).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.freeze()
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
            className={`state-value state-badge ${isTrap ? "ofrz-trap" : "ofrz-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Alerta/Error" : "Congelado"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>SÍ</span>
          <span className="state-desc">Muta obj en el lugar.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir objeto objetivo", line: "const datos = { estado: 'activo', nested: { n: 1 } };" },
  { tag: "paso 2 · impedir extensiones y borrar/reconfigurar", line: "// Impide agregar o eliminar propiedades propias y fija configurable: false" },
  { tag: "paso 3 · bloquear escritura de propiedades de datos", line: "// Marca propiedades de datos propias como writable: false (alcance superficial)" },
  { tag: "paso 4 · retornar el mismo objeto congelado", line: "const congelado = Object.freeze(datos); // congelado === datos" },
];

function ObjectFreezeExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["of1", "of2", "of3", "of4"];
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
      id: "of1", type: "ofzFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO ENTRADA", title: "obj", desc: "Recibe el objeto a congelar (en ES2015+ devuelve primitivos tal cual)", color: "#38bdf8", state: stateOf("of1") },
    },
    {
      id: "of2", type: "ofzFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SIN EXTENSIONES NI BORRADO", title: "configurable: false", desc: "Impide añadir o eliminar propiedades propias", color: "#fbbf24", state: stateOf("of2") },
    },
    {
      id: "of3", type: "ofzFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · NO ESCRIBIBLE (SUPERFICIAL)", title: "writable: false", desc: "Bloquea reasignar propiedades propias; objetos internos no se congelan", color: "#4ade80", state: stateOf("of3") },
    },
    {
      id: "of4", type: "ofzFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Misma referencia", desc: "Muta obj en el lugar y devuelve === obj", color: "#c084fc", state: stateOf("of4") },
    },
  ];

  const edges = [
    ["of1", "of2", "bloquea estructura"],
    ["of2", "of3", "bloquea escritura"],
    ["of3", "of4", "retorna obj"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.freeze()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo congela Object.freeze()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.freeze() congela superficialmente obj y devuelve la misma referencia"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONGELAMIENTO SUPERFICIAL
   ══════════════════════════════════════════════ */
function ObjectFreezeDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Congelando…" : "Simular Object.freeze(obj)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">obj (mutado a congelado)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "Congelado (superficial)" : "Objeto editable"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.freeze()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧊 MISMA REF" : "⏳ APLICANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.freeze(obj) para ver que congela superficialmente y devuelve la misma referencia."}
        {phase === "running" && "⚙️ Bloqueando extensiones, borrado y escritura de propiedades propias…"}
        {phase === "done" && "✅ Listo: obj quedó congelado superficialmente y Object.freeze(obj) devolvió la misma referencia."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = { a: 1 };\nconst res = Object.freeze(obj);\nconsole.log(res === obj, Object.isFrozen(obj));",
    question: "¿Qué imprime `console.log(res === obj, Object.isFrozen(obj))`?",
    hint: "Object.freeze(obj) congela obj en el lugar y devuelve la misma referencia.",
    options: [
      { text: "true true", correct: true, feedback: "✅ res es la misma referencia que obj (res === obj es true) y obj queda congelado (Object.isFrozen(obj) es true)." },
      { text: "false true", correct: false, feedback: "❌ Object.freeze() no crea un clon; devuelve la misma referencia obj." },
      { text: "true false", correct: false, feedback: "❌ Tras Object.freeze(obj), Object.isFrozen(obj) devuelve true." },
      { text: "false false", correct: false, feedback: "❌ Devuelve la misma referencia y congela el objeto." },
    ],
    explanation: "`Object.freeze(obj)` muta `obj` en el lugar para congelarlo y devuelve la misma referencia (`=== obj`).",
  },
  {
    code: "const persona = Object.freeze({ nombre: 'Ana', perfil: { puntos: 10 } });\npersona.perfil.puntos = 50;\nconsole.log(persona.perfil.puntos);",
    question: "⚠️ Caso trampa: `persona` está congelada con `Object.freeze()`, ¿qué imprime `persona.perfil.puntos` tras asignar `50`?",
    hint: "Object.freeze() es superficial: no congela objetos anidados dentro de las propiedades.",
    options: [
      { text: "50 (Object.freeze() es superficial)", correct: true, feedback: "✅ Object.freeze() congela solo el nivel superficial de persona; persona.perfil sigue siendo un objeto mutable." },
      { text: "10 (no se puede modificar)", correct: false, feedback: "❌ persona.perfil no fue congelado por Object.freeze(persona), por lo que su propiedad puntos sí cambia a 50." },
      { text: "Lanza TypeError siempre", correct: false, feedback: "❌ Modificar persona.perfil.puntos muta el objeto anidado sin congelar; no modifica una propiedad congelada de persona." },
      { text: "undefined", correct: false, feedback: "❌ persona.perfil.puntos pasa a valer 50." },
    ],
    explanation: "`Object.freeze()` actúa de forma superficial; los objetos internos referenciados no quedan congelados automáticamente.",
  },
  {
    code: "'use strict';\nconst item = Object.freeze({ precio: 100 });\nitem.precio = 200;",
    question: "⚠️ Caso trampa: en modo estricto (`'use strict'`), ¿qué ocurre al intentar reasignar una propiedad de un objeto congelado?",
    hint: "Lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ En modo estricto (incluyendo módulos ESM), intentar modificar una propiedad de un objeto congelado lanza TypeError." },
      { text: "Cambia item.precio a 200", correct: false, feedback: "❌ Las propiedades de datos de un objeto congelado no se pueden reasignar." },
      { text: "Devuelve false sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError (en modo no estricto falla silenciosamente)." },
      { text: "Elimina item.precio", correct: false, feedback: "❌ No elimina la propiedad; lanza TypeError en strict mode." },
    ],
    explanation: "En modo estricto, intentar mutar o reconfigurar propiedades de un objeto congelado lanza `TypeError`.",
  },
  {
    code: "'use strict';\nconst obj = Object.freeze({ x: 1 });\nobj.y = 2;",
    question: "¿Qué ocurre al intentar agregar una nueva propiedad (`obj.y = 2`) a un objeto congelado en modo estricto?",
    hint: "Un objeto congelado tampoco permite agregar nuevas propiedades.",
    options: [
      { text: "Lanza TypeError y no agrega 'y'", correct: true, feedback: "✅ Object.freeze() impide agregar nuevas propiedades; en modo estricto lanza TypeError." },
      { text: "Agrega 'y: 2' normalmente", correct: false, feedback: "❌ No se pueden agregar propiedades a un objeto congelado." },
      { text: "Congela solo 'y'", correct: false, feedback: "❌ La propiedad 'y' no llega a crearse." },
      { text: "Devuelve 2", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
    ],
    explanation: "Un objeto congelado no es extensible (`Object.isExtensible(obj) === false`), por lo que no admite nuevas propiedades.",
  },
  {
    code: "'use strict';\nconst obj = Object.freeze({ a: 1 });\ndelete obj.a;",
    question: "¿Qué ocurre al intentar borrar una propiedad (`delete obj.a`) de un objeto congelado en modo estricto?",
    hint: "No se pueden eliminar propiedades de un objeto congelado.",
    options: [
      { text: "Lanza TypeError y conserva 'a'", correct: true, feedback: "✅ Un objeto congelado no permite eliminar propiedades; en modo estricto delete lanza TypeError." },
      { text: "Elimina 'a' y devuelve true", correct: false, feedback: "❌ 'a' no se elimina." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
      { text: "Convierte 'a' en null", correct: false, feedback: "❌ No modifica el valor a null; lanza TypeError en strict mode." },
    ],
    explanation: "Las propiedades de un objeto congelado no son configurables (`configurable: false`) y no pueden eliminarse.",
  },
  {
    code: "// ES2015+ (ES6+)\nconsole.log(Object.freeze(99));",
    question: "⚠️ Caso trampa: en ES2015+ (ES6+), ¿qué devuelve `Object.freeze(99)` cuando el argumento no es un objeto?",
    hint: "Devuelve el mismo valor primitivo sin lanzar error.",
    options: [
      { text: "99 (devuelve el valor tal cual sin lanzar error)", correct: true, feedback: "✅ En ES2015+, si el argumento no es un objeto, Object.freeze() lo devuelve directamente sin lanzar TypeError." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ En ES2015+ no lanza TypeError al recibir un primitivo como 99." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Devuelve 99." },
      { text: "Devuelve {}", correct: false, feedback: "❌ Devuelve el mismo valor 99." },
    ],
    explanation: "En ES2015+, `Object.freeze()` devuelve directamente cualquier argumento que no sea un objeto.",
  },
  {
    code: "// ¿Qué diferencia principal hay entre Object.freeze() y Object.seal()?",
    question: "¿Cuál es la diferencia clave entre `Object.freeze()` y `Object.seal()`?",
    hint: "Object.seal() permite modificar valores de propiedades existentes escribibles; Object.freeze() no.",
    options: [
      { text: "Object.freeze() impide modificar valores de propiedades de datos existentes; Object.seal() sí permite cambiar sus valores (si son escribibles)", correct: true, feedback: "✅ Ambos impiden agregar y borrar propiedades, pero Object.freeze() también bloquea cambiar valores de propiedades existentes." },
      { text: "Object.freeze() es profundo y Object.seal() es superficial", correct: false, feedback: "❌ Ambos son superficiales." },
      { text: "Object.seal() no muta el objeto y Object.freeze() sí", correct: false, feedback: "❌ Ambos mutan el objeto en el lugar." },
      { text: "No hay diferencia", correct: false, feedback: "❌ Object.freeze() es más restrictivo porque impide modificar valores de propiedades existentes." },
    ],
    explanation: "`Object.seal()` impide agregar/borrar propiedades pero permite modificar valores escribibles; `Object.freeze()` además impide modificar esos valores.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.freeze(obj) el objeto recibido?",
    question: "¿`Object.freeze(obj)` modifica el objeto `obj`?",
    hint: "Sí, lo congela en el lugar (muta su estado interno/descriptores).",
    options: [
      { text: "Sí, congela obj en el lugar y devuelve la misma referencia", correct: true, feedback: "✅ Object.freeze(obj) modifica el objeto en el lugar para congelarlo y devuelve la misma referencia." },
      { text: "No, siempre crea un clon nuevo sin tocar obj", correct: false, feedback: "❌ No crea un clon nuevo; congela el mismo objeto obj y devuelve === obj." },
      { text: "Solo en modo no estricto", correct: false, feedback: "❌ Congela obj en el lugar en cualquier modo." },
      { text: "Solo si obj está vacío", correct: false, feedback: "❌ Congela cualquier objeto recibido." },
    ],
    explanation: "`Object.freeze(obj)` congela `obj` directamente en el lugar y retorna la misma referencia.",
  },
  {
    code: "// ¿Qué método comprueba si un objeto está congelado?",
    question: "¿Qué método estático de `Object` determina si un objeto está congelado?",
    hint: "Object.isFrozen().",
    options: [
      { text: "Object.isFrozen()", correct: true, feedback: "✅ Object.isFrozen(obj) devuelve true si el objeto está congelado." },
      { text: "Object.isSealed()", correct: false, feedback: "❌ Object.isSealed() verifica si un objeto está sellado." },
      { text: "Object.hasOwn()", correct: false, feedback: "❌ Object.hasOwn() verifica si una propiedad es propia." },
      { text: "Object.is()", correct: false, feedback: "❌ Object.is() compara si dos valores son el mismo valor." },
    ],
    explanation: "`Object.isFrozen()` indica si un objeto está congelado.",
  },
  {
    code: "// ¿Cómo se congela también un objeto anidado dentro de un objeto congelado?",
    question: "Si tenés `const config = { db: { host: 'localhost' } }`, ¿qué necesitás hacer para que `config.db.host` tampoco pueda modificarse?",
    hint: "Congelar también el objeto anidado config.db (por ejemplo, con Object.freeze(config.db)).",
    options: [
      { text: "Congelar también el objeto anidado (por ejemplo, Object.freeze(config.db))", correct: true, feedback: "✅ Como Object.freeze() es superficial, hay que congelar también los objetos anidados (o aplicar congelamiento recursivo)." },
      { text: "Solo llamar a Object.freeze(config) basta siempre", correct: false, feedback: "❌ Object.freeze(config) solo congela el primer nivel; config.db sigue mutable." },
      { text: "Usar Object.entries(config)", correct: false, feedback: "❌ Object.entries() extrae pares [clave, valor], no congela objetos anidados." },
      { text: "No es posible congelar objetos anidados", correct: false, feedback: "❌ Sí es posible congelando cada objeto anidado." },
    ],
    explanation: "Para congelar propiedades anidadas hay que congelar cada sub-objeto (de forma explícita o recursiva), ya que `Object.freeze()` es superficial.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.freeze(): congelamiento superficial, misma referencia, strict mode vs no estricto y objetos anidados." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de alcance superficial, strict mode o primitivos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.freeze(obj) congela superficialmente obj en el lugar y devuelve la misma referencia." };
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

function ObjectFreezeChallenge() {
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
  objectFreeze: {
    emoji: "🧊",
    title: "Object.freeze()",
    desc: "congela superficialmente un objeto en el lugar, impidiendo agregar, eliminar o modificar propiedades propias y devolviendo la misma referencia",
    color: "#38bdf8",
    code: "const frozen = Object.freeze({ rol: 'lector' });",
    role: "Centro de esta página: método estático de Object para congelar superficialmente un objeto.",
    extremo: "CONGELAMIENTO SUPERFICIAL",
    accion: "BLOQUEA PROPIEDADES PROPIAS",
    retorno: "Object (misma ref)",
    muta: "SÍ (congela en el lugar)",
    costo: "O(propiedades)",
  },
  isFrozenComp: {
    emoji: "🔍",
    title: "Object.isFrozen()",
    desc: "comprueba si un objeto está congelado",
    color: "#4ade80",
    code: "Object.isFrozen(Object.freeze({})); // true",
    role: "Permite verificar en tiempo de ejecución si el objeto quedó en estado congelado.",
    extremo: "VERIFICACIÓN",
    accion: "CONSULTA ESTADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  objectSealComp: {
    emoji: "🔒",
    title: "Object.seal()",
    desc: "impide agregar o borrar propiedades, pero permite modificar valores escribibles de propiedades existentes",
    color: "#fbbf24",
    code: "const sealed = Object.seal({ x: 1 }); // sealed.x = 2 sigue permitido",
    role: "Nivel de restricción menor que freeze: bloquea estructura, pero no impide reasignar propiedades de datos escribibles.",
    extremo: "SELLADO DE ESTRUCTURA",
    accion: "BLOQUEA ALTA/BAJA",
    retorno: "Object (misma ref)",
    muta: "SÍ (sella en el lugar)",
    costo: "O(propiedades)",
  },
  nestedComp: {
    emoji: "🪆",
    title: "Objetos anidados",
    desc: "no se congelan automáticamente al congelar el objeto contenedor",
    color: "#c084fc",
    code: "const o = Object.freeze({ sub: { k: 1 } }); // o.sub sigue mutable",
    role: "Recordatorio clave del carácter superficial de Object.freeze(): las referencias internas requieren congelarse por separado.",
    extremo: "ALCANCE SUPERFICIAL",
    accion: "DEJA SUB-OBJETOS LIBRES",
    retorno: "referencia interna",
    muta: "según sub-objeto",
    costo: "O(1)",
  },
};

function ObjectFreezeConceptMap() {
  const [selected, setSelected] = useState("objectFreeze");

  const positions = {
    objectFreeze: { x: 330, y: 170 },
    isFrozenComp: { x: 40, y: 20 },
    objectSealComp: { x: 620, y: 20 },
    nestedComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ofzConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-if", target: "isFrozenComp", sh: "l", th: "b", label: "comprueba congelado", color: "#4ade80", animated: true },
    { id: "e-os", target: "objectSealComp", sh: "r", th: "b", label: "vs sellado parcial", color: "#fbbf24" },
    { id: "e-ns", target: "nestedComp", sh: "b", th: "t", label: "límite superficial", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectFreeze",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectFreeze" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-freeze") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-freeze", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.freeze() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectFreezePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧊</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.freeze()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.freeze()</code> congela un objeto. Congelar un objeto evita que se le agreguen nuevas propiedades, evita que se eliminen las propiedades existentes y evita que se cambie el valor de las propiedades existentes, su capacidad de configuración o su capacidad de escritura.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que congela un objeto de forma superficial: impide agregar, borrar o reconfigurar propiedades propias y bloquea la modificación de sus valores propios directos, devolviendo la misma referencia del objeto.
        </p>
        <CodeBlock code={"const constantes = Object.freeze({ iva: 0.18, moneda: 'PEN' });\nconsole.log(Object.isFrozen(constantes)); // true"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Proteger objetos de configuración o constantes en tiempo de ejecución contra modificaciones accidentales</li>
          <li>Detectar tempranamente intentos de mutación en modo estricto (donde se lanza <code>TypeError</code>)</li>
          <li>Garantizar que las propiedades propias directas de un objeto no sean agregadas, eliminadas ni reescritas</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>obj</code> (en ES2015+, si no es un objeto, lo devuelve directamente sin lanzar error). Marca el objeto como no extensible, establece <code>configurable: false</code> en sus propiedades propias y <code>writable: false</code> en sus propiedades de datos propias, devolviendo el mismo objeto (<code>=== obj</code>). Al ser superficial, los objetos anidados dentro de sus propiedades no quedan congelados automáticamente.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              Objeto a congelar (si no es un objeto, en ES2015+ se devuelve tal cual).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code></p>
            <p className="param-note">
              El mismo objeto congelado (o el valor recibido si no es un objeto).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.freeze()</code> con la misma referencia, la trampa del congelamiento superficial en objetos anidados, el error en modo estricto y valores no-objeto.
        </p>
        <ObjectFreezeSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectFreezeExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de congelamiento superficial</h3>
        <ObjectFreezeDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Congelar un objeto de configuración</h4>
            <CodeBlock code={"const config = Object.freeze({ reintentos: 3, timeoutMs: 2000 });\nconsole.log(config.reintentos); // 3"} />
          </div>
          <div className="example-item">
            <h4>2. Verificar si está congelado con Object.isFrozen()</h4>
            <CodeBlock code={"const o = { ok: true };\nObject.freeze(o);\nconsole.log(Object.isFrozen(o)); // true"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confiar en Object.freeze() para objetos anidados</h4>
            <CodeBlock code={"const estado = Object.freeze({ filtro: { activo: false } });\nestado.filtro.activo = true; // ¡Mutado! Freeze es superficial"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Object.freeze() es profundo (deep freeze)</strong>
              <code>Object.freeze()</code> es superficial: las propiedades cuyo valor es otro objeto o arreglo siguen mutables si no se congelan también.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar mutar propiedades en modo estricto</strong>
              En modo estricto (incluyendo módulos ESM), asignar, agregar o borrar propiedades de un objeto congelado lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que devuelve un clon nuevo</strong>
              <code>Object.freeze(obj)</code> congela <code>obj</code> en el lugar y devuelve la misma referencia (<code>=== obj</code>).
            </div>
          </div>
        </div>

        <ObjectFreezeChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Tablas de constantes y catálogos:</strong> proteger mapas de estados, códigos o parámetros que no deben alterarse.</li>
          <li><Briefcase size={14} /> <strong>Defensa contra mutaciones accidentales:</strong> detectar errores en modo estricto cuando algún código intenta modificar un objeto congelado.</li>
          <li><Briefcase size={14} /> <strong>Inmutabilidad a nivel de objeto:</strong> asegurar que las propiedades propias directas de un objeto mantengan su valor y estructura.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectFreezeConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.freeze(obj)</code> es como <strong>meter la tapa de un objeto dentro de un bloque de hielo transparente</strong>: ves el contenido y las casillas de ese nivel, nadie puede sacarlas, meter nuevas ni cambiar sus etiquetas de valor ahí mismo—pero si adentro había una cajita aparte sin congelar, su interior sigue suelto.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze" target="_blank" rel="noreferrer">
              Object.freeze()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.freeze)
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