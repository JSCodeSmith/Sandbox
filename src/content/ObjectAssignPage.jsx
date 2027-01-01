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
import "./ObjectAssignPage.css";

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
function AssignFlowNode({ data }) {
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

function AssignConceptNode({ data }) {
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

const nodeTypes = { oaFlow: AssignFlowNode, oaConcept: AssignConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_ASSIGN_CASES = [
  {
    id: "MERGE_OVERRIDE",
    tag: "FUSIÓN Y SOBRESCRITURA",
    title: "Object.assign(target, s1, s2)",
    code: "const target = { a: 1, b: 2 };\nconst res = Object.assign(target, { b: 20, c: 30 }, { c: 300 });\n// target mutado y res === target -> { a: 1, b: 20, c: 300 }",
    run: () => {
      const target = { a: 1, b: 2 };
      const res = Object.assign(target, { b: 20, c: 30 }, { c: 300 });
      return {
        trap: false,
        mutatesTarget: true,
        value: JSON.stringify(res),
        detail: "res === target: " + String(res === target),
      };
    },
    note: "Las propiedades posteriores sobrescriben a las anteriores; muta target y devuelve esa misma referencia.",
  },
  {
    id: "SHALLOW_CLONE",
    tag: "COPIA SUPERFICIAL",
    title: "Object.assign({}, origen)",
    code: "const nested = { rol: 'user' };\nconst origen = { cfg: nested };\nconst copia = Object.assign({}, origen);\n// copia.cfg === nested es true (referencia compartida)",
    run: () => {
      const nested = { rol: "user" };
      const origen = { cfg: nested };
      const copia = Object.assign({}, origen);
      return {
        trap: false,
        mutatesTarget: true,
        value: JSON.stringify(copia),
        detail: "cfg compartida: " + String(copia.cfg === nested),
      };
    },
    note: "Caso clave: Object.assign() realiza una copia superficial; los objetos anidados siguen compartiendo referencia.",
  },
  {
    id: "SKIP_NULL_SRC",
    tag: "FUENTES NULL / UNDEFINED",
    title: "Object.assign({}, null, { ok: true }, undefined)",
    code: "const res = Object.assign({}, null, { ok: true }, undefined);\n// { ok: true } (ignora null y undefined en sources)",
    run: () => {
      const res = Object.assign({}, null, { ok: true }, undefined);
      return {
        trap: false,
        mutatesTarget: true,
        value: JSON.stringify(res),
        detail: "Omite null/undefined en sources",
      };
    },
    note: "Si un origen (source) es null o undefined, Object.assign() lo omite sin lanzar error.",
  },
  {
    id: "NULL_TARGET_TRAP",
    tag: "TARGET NULL / UNDEFINED",
    title: "Object.assign(null, { a: 1 })",
    code: "// Si target es null o undefined, Object.assign() lanza TypeError\nObject.assign(null, { a: 1 }); // TypeError",
    run: () => ({
      trap: true,
      mutatesTarget: false,
      value: "TypeError (target null/undefined)",
      detail: "target no puede ser null/undefined",
    }),
    note: "Caso trampa: si el primer argumento (target) es null o undefined, se lanza TypeError.",
  },
];

function ObjectAssignSimulator() {
  const [selectedId, setSelectedId] = useState("MERGE_OVERRIDE");
  const [simResult, setSimResult] = useState(() => OBJECT_ASSIGN_CASES[0].run());

  const current = OBJECT_ASSIGN_CASES.find((c) => c.id === selectedId) || OBJECT_ASSIGN_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_ASSIGN_CASES.find((c) => c.id === id) || OBJECT_ASSIGN_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("MERGE_OVERRIDE");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_ASSIGN_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.assign(target, ...sources)</code>:
          </div>

          <div className="oa-cases-grid">
            {OBJECT_ASSIGN_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oa-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "mutating"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oa-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "MUTA TARGET"}</span>
                  </div>
                  <div className="oa-case-key">{c.title}</div>
                  <div className="oa-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="oa-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de Object.assign(target, ...sources)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Muta y devuelve el objeto <code>target</code> (copia superficial de propiedades enumerables propias de cada origen).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar Object.assign()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>objeto target</span>
          <span className="state-desc">Misma referencia.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(target, ...src)</span>
          <span className="state-desc">Destino y orígenes.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "oa-trap" : "oa-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "TypeError" : "Copiado"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>SÍ</span>
          <span className="state-desc">Muta target.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · validar objeto destino (target)", line: "const destino = { base: true }; // si es null/undefined -> TypeError" },
  { tag: "paso 2 · recorrer orígenes (sources) en orden", line: "const res = Object.assign(destino, { a: 1 }, { a: 2, b: 3 });" },
  { tag: "paso 3 · copiar propiedades enumerables propias", line: "// Las claves repetidas en fuentes posteriores sobrescriben las anteriores" },
  { tag: "paso 4 · devolver el objeto destino mutado", line: "// res === destino -> { base: true, a: 2, b: 3 }" },
];

function ObjectAssignExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["oa1", "oa2", "oa3", "oa4"];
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
      id: "oa1", type: "oaFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO DESTINO", title: "target", desc: "Recibe las propiedades; si es null/undefined lanza TypeError", color: "#38bdf8", state: stateOf("oa1") },
    },
    {
      id: "oa2", type: "oaFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ORÍGENES EN ORDEN", title: "...sources", desc: "Se copian de izquierda a derecha (último gana)", color: "#fbbf24", state: stateOf("oa2") },
    },
    {
      id: "oa3", type: "oaFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · COPIA SUPERFICIAL", title: "Propiedades propias", desc: "Solo enumerables propias; objetos anidados por referencia", color: "#4ade80", state: stateOf("oa3") },
    },
    {
      id: "oa4", type: "oaFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO DE TARGET", title: "Devuelve target", desc: "Muta y retorna el mismo objeto target", color: "#c084fc", state: stateOf("oa4") },
    },
  ];

  const edges = [
    ["oa1", "oa2", "aplica fuentes sobre target"],
    ["oa2", "oa3", "copia propias enumerables"],
    ["oa3", "oa4", "retorna target mutado"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.assign()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo copia propiedades Object.assign()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.assign() muta y devuelve el objeto target"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN DE TARGET
   ══════════════════════════════════════════════ */
function ObjectAssignDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Copiando…" : "Simular Object.assign(target, source)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 TARGET</span>
            <span className="mut-side-title">{done ? "mutado" : "inicial"}</span>
          </div>
          <div className="mut-array-row">
            <div className={`mut-cell ${done ? "mut-cell-removed" : "mut-cell-frozen"}`} style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "{ a: 1, b: 2 } (mutado)" : "{ a: 1 }"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.assign()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧬 RETORNO" : "⏳ COPIANDO"}
            </span>
            <span className="mut-side-title">mismo target</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "{ a: 1, b: 2 }" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.assign(target, source) para ver que muta y devuelve target."}
        {phase === "running" && "⚙️ Copiando propiedades enumerables propias desde el origen hacia target…"}
        {phase === "done" && "✅ Listo: target fue mutado y devuelto por Object.assign()."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const t = { x: 1 };\nconst r = Object.assign(t, { x: 2, y: 3 });\nconsole.log(r === t, t.x, t.y);",
    question: "⚠️ Caso trampa: ¿qué imprime `console.log` y qué ocurre con `t`?",
    hint: "Object.assign() muta y devuelve el mismo objeto target (r === t es true) y las claves repetidas se sobrescriben.",
    options: [
      { text: "true 2 3", correct: true, feedback: "✅ r es la misma referencia que t (true), t.x queda sobrescrito en 2 y t.y vale 3." },
      { text: "false 1 3", correct: false, feedback: "❌ Object.assign() devuelve el objeto target (r === t es true) y sobrescribe t.x con 2." },
      { text: "true 1 3", correct: false, feedback: "❌ { x: 2 } sobrescribe x en t, por lo que t.x es 2." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ t es un objeto válido, por lo que no lanza TypeError." },
    ],
    explanation: "`Object.assign()` muta y devuelve `target`, sobrescribiendo propiedades con la misma clave en el orden de los argumentos.",
  },
  {
    code: "Object.assign(null, { a: 1 });",
    question: "⚠️ Caso trampa: ¿qué sucede si el objeto destino (`target`) es `null` o `undefined`?",
    hint: "Lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Si target es null o undefined, Object.assign() lanza TypeError." },
      { text: "Devuelve { a: 1 } sin error", correct: false, feedback: "❌ target no puede ser null ni undefined; se lanza TypeError." },
      { text: "Devuelve null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Ignora el primer argumento y usa el segundo como target", correct: false, feedback: "❌ No reemplaza target por el origen; lanza TypeError." },
    ],
    explanation: "`Object.assign()` lanza `TypeError` si `target` es `null` o `undefined`.",
  },
  {
    code: "const res = Object.assign({}, null, { ok: true }, undefined);\nconsole.log(res);",
    question: "¿Qué ocurre cuando `null` o `undefined` aparecen en los objetos de origen (`sources`)?",
    hint: "Se omiten sin error.",
    options: [
      { text: "Se omiten y copia { ok: true } en el nuevo objeto destino", correct: true, feedback: "✅ Los orígenes null o undefined se omiten sin lanzar error; el resultado es { ok: true }." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ null y undefined en sources se omiten; el TypeError ocurre si target es null o undefined." },
      { text: "Copia la clave 'null': null", correct: false, feedback: "❌ No copia propiedades desde null ni undefined." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Devuelve el objeto destino con { ok: true }." },
    ],
    explanation: "Los valores `null` y `undefined` en `sources` son omitidos por `Object.assign()`.",
  },
  {
    code: "// ¿Qué tipo de copia realiza Object.assign()?",
    question: "¿Realiza `Object.assign()` una copia profunda (*deep copy*) o una copia superficial (*shallow copy*)?",
    hint: "Copia superficial: propiedades con valores de objeto mantienen la referencia.",
    options: [
      { text: "Copia superficial (shallow copy)", correct: true, feedback: "✅ Object.assign() realiza una copia superficial; los objetos anidados siguen compartiendo referencia." },
      { text: "Copia profunda (deep copy) recursiva en todos los niveles", correct: false, feedback: "❌ No clona profundamente objetos anidados; copia referencias." },
      { text: "No copia propiedades, solo el prototipo", correct: false, feedback: "❌ Copia propiedades enumerables propias." },
      { text: "Clona únicamente arreglos", correct: false, feedback: "❌ Copia propiedades enumerables propias de objetos." },
    ],
    explanation: "`Object.assign()` hace una copia superficial de las propiedades enumerables propias.",
  },
  {
    code: "const base = { a: 1 };\nconst merged = Object.assign({}, base, { a: 10, b: 20 });\nconsole.log(base.a, merged);",
    question: "¿Qué imprime `console.log` al usar `{}` como primer argumento?",
    hint: "base no se muta porque {} es el target; merged tiene { a: 10, b: 20 }.",
    options: [
      { text: "1 { a: 10, b: 20 }", correct: true, feedback: "✅ base mantiene a: 1 porque {} fue el destino mutado, y merged tiene { a: 10, b: 20 }." },
      { text: "10 { a: 10, b: 20 }", correct: false, feedback: "❌ base no fue pasado como target, por lo que base.a sigue siendo 1." },
      { text: "1 { a: 1, b: 20 }", correct: false, feedback: "❌ { a: 10 } sobrescribe a: 1 en el objeto destino." },
      { text: "undefined { a: 10, b: 20 }", correct: false, feedback: "❌ base.a es 1." },
    ],
    explanation: "Pasar `{}` como `target` muta ese objeto nuevo y deja `base` intacto.",
  },
  {
    code: "// ¿Qué propiedades copia Object.assign() desde cada objeto de origen?",
    question: "¿Qué propiedades se copian desde cada `source`?",
    hint: "Propiedades enumerables propias.",
    options: [
      { text: "Solo propiedades enumerables propias", correct: true, feedback: "✅ Object.assign() copia únicamente propiedades enumerables propias de cada origen." },
      { text: "Todas las propiedades heredadas del prototipo y no enumerables", correct: false, feedback: "❌ No copia propiedades heredadas ni no enumerables." },
      { text: "Solo métodos de instancia", correct: false, feedback: "❌ Copia propiedades enumerables propias (claves y valores/accesores)." },
      { text: "Solo propiedades numéricas", correct: false, feedback: "❌ Copia propiedades enumerables propias (incluidas cadenas y símbolos)." },
    ],
    explanation: "`Object.assign()` copia las propiedades enumerables propias de cada objeto de origen.",
  },
  {
    code: "// ¿Qué ocurre si dos objetos de origen tienen la misma clave?",
    question: "En `Object.assign(target, origen1, origen2)`, si ambos definen la clave `estado`, ¿cuál prevalece?",
    hint: "El orden es de izquierda a derecha: los orígenes posteriores sobrescriben a los anteriores.",
    options: [
      { text: "El valor de origen2 (las fuentes posteriores sobrescriben a las anteriores)", correct: true, feedback: "✅ Las propiedades de orígenes posteriores sobrescriben las de orígenes anteriores." },
      { text: "El valor de origen1 (el primero siempre gana)", correct: false, feedback: "❌ Los orígenes posteriores sobrescriben a los anteriores." },
      { text: "Se combinan en un arreglo", correct: false, feedback: "❌ El valor posterior reemplaza al anterior." },
      { text: "Se ignora la clave y no se copia", correct: false, feedback: "❌ Se copia el valor del origen posterior." },
    ],
    explanation: "Las propiedades se asignan en orden de izquierda a derecha; las posteriores sobrescriben a las anteriores.",
  },
  {
    code: "// ¿Qué devuelve Object.assign(target, ...sources)?",
    question: "¿Cuál es el valor de retorno de `Object.assign()`?",
    hint: "El objeto destino (target).",
    options: [
      { text: "El objeto destino (target)", correct: true, feedback: "✅ Object.assign() muta y devuelve el objeto target." },
      { text: "El último objeto de origen (source)", correct: false, feedback: "❌ Devuelve target, no el último source." },
      { text: "Un boolean indicando si hubo cambios", correct: false, feedback: "❌ Devuelve el objeto target." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el objeto target." },
    ],
    explanation: "`Object.assign()` devuelve el objeto `target` tras aplicar las propiedades de los orígenes.",
  },
  {
    code: "const inner = { count: 1 };\nconst s = { inner };\nconst copy = Object.assign({}, s);\ncopy.inner.count = 99;\nconsole.log(s.inner.count);",
    question: "⚠️ Caso trampa: ¿qué imprime `console.log(s.inner.count)` tras modificar `copy.inner.count`?",
    hint: "Al ser copia superficial, copy.inner y s.inner apuntan al mismo objeto inner.",
    options: [
      { text: "99", correct: true, feedback: "✅ Como Object.assign() hace copia superficial, copy.inner y s.inner referencian el mismo objeto." },
      { text: "1", correct: false, feedback: "❌ s.inner es la misma referencia que copy.inner, por lo que count pasa a 99." },
      { text: "undefined", correct: false, feedback: "❌ s.inner.count es 99." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una mutación válida de la propiedad count." },
    ],
    explanation: "Por tratarse de una copia superficial, mutar una propiedad interna del objeto anidado se refleja en la referencia compartida.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿invoca Object.assign() getters en los orígenes y setters en el destino?",
    question: "¿Qué ocurre con *getters* en los orígenes y *setters* en el destino al ejecutar `Object.assign()`?",
    hint: "Usa [[Get]] en los orígenes y [[Set]] en el destino.",
    options: [
      { text: "Invoca los getters en los orígenes y los setters en el destino", correct: true, feedback: "✅ Object.assign() lee con [[Get]] en los orígenes (invocando getters) y asigna con [[Set]] en el destino (invocando setters)." },
      { text: "Copia los descriptores de acceso sin ejecutar getters ni setters", correct: false, feedback: "❌ Lee el valor resultante del getter y lo asigna mediante [[Set]] en el destino." },
      { text: "Ignora getters y setters por completo", correct: false, feedback: "❌ Sí invoca getters en orígenes y setters en el destino." },
      { text: "Solo funciona con propiedades de datos simples", correct: false, feedback: "❌ También interactúa con getters y setters mediante [[Get]] y [[Set]]." },
    ],
    explanation: "`Object.assign()` utiliza `[[Get]]` en los orígenes y `[[Set]]` en el destino.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.assign(): mutación y retorno de target, orden de sobrescritura, copia superficial, null/undefined y getters/setters." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de target null/undefined, copia superficial o sobrescritura que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.assign(target, ...sources) muta y devuelve target haciendo copia superficial, y lanza TypeError si target es null o undefined." };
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

function ObjectAssignChallenge() {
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
  objectAssign: {
    emoji: "🧬",
    title: "Object.assign()",
    desc: "copia propiedades enumerables propias de fuentes a target; muta y devuelve target (copia superficial)",
    color: "#38bdf8",
    code: "const res = Object.assign({ a: 1 }, { b: 2 }); // { a: 1, b: 2 }",
    role: "Centro de esta página: método estático de Object para copiar y fusionar propiedades enumerables propias sobre un destino.",
    extremo: "FUSIÓN / COPIA",
    accion: "COPIA PROPIAS A TARGET",
    retorno: "objeto target",
    muta: "SÍ (target)",
    costo: "O(propiedades)",
  },
  spreadSyntaxComp: {
    emoji: "✨",
    title: "Sintaxis spread ({ ...a, ...b })",
    desc: "crea un nuevo objeto copiando propiedades enumerables propias sin mutar objetos existentes",
    color: "#4ade80",
    code: "const combinado = { ...base, ...overrides };",
    role: "Alternativa habitual para combinar o clonar superficialmente en un nuevo objeto literal sin mutar un destino previo.",
    extremo: "NUEVO OBJETO LITERAL",
    accion: "CLONA SUPERFICIALMENTE",
    retorno: "nuevo objeto",
    muta: "NO (crea nuevo)",
    costo: "O(propiedades)",
  },
  shallowCopyComp: {
    emoji: "🪞",
    title: "Copia superficial",
    desc: "copia valores directos; referencias internas siguen compartidas",
    color: "#fbbf24",
    code: "const clon = Object.assign({}, original);",
    role: "Comportamiento clave de Object.assign(): no clona en profundidad objetos anidados.",
    extremo: "NIVEL DE COPIA",
    accion: "COPIA REFERENCIAS",
    retorno: "superficial",
    muta: "Según target",
    costo: "O(propiedades)",
  },
  hasOwnComp: {
    emoji: "🔑",
    title: "Object.hasOwn()",
    desc: "verifica si una clave es propiedad propia sin copiar ni mutar",
    color: "#c084fc",
    code: 'Object.hasOwn(obj, "clave");',
    role: "Se relaciona con la distinción entre propiedades propias y propiedades heredadas.",
    extremo: "CONSULTA PROPIA",
    accion: "VERIFICA CLAVE PROPIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectAssignConceptMap() {
  const [selected, setSelected] = useState("objectAssign");

  const positions = {
    objectAssign: { x: 330, y: 170 },
    spreadSyntaxComp: { x: 40, y: 20 },
    shallowCopyComp: { x: 620, y: 20 },
    hasOwnComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "oaConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sp", target: "spreadSyntaxComp", sh: "l", th: "b", label: "alternativa de fusión", color: "#4ade80", animated: true },
    { id: "e-sc", target: "shallowCopyComp", sh: "r", th: "b", label: "alcance de copia", color: "#fbbf24" },
    { id: "e-ho", target: "hasOwnComp", sh: "b", th: "t", label: "propiedades propias", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectAssign",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectAssign" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-assign") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-assign", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.assign() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectAssignPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧬</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.assign()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.assign()</code> copia todas las propiedades enumerables propias de uno o más objetos de origen a un objeto de destino. Devuelve el objeto de destino modificado.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que asigna propiedades enumerables propias desde uno o más objetos fuente (<code>sources</code>) sobre un objeto destino (<code>target</code>), mutando y devolviendo <code>target</code>.
        </p>
        <CodeBlock code={"const destino = { a: 1 };\nconst resultado = Object.assign(destino, { b: 2 }, { a: 3 });\nconsole.log(resultado); // { a: 3, b: 2 }"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Combinar o fusionar propiedades de varios objetos en un objeto destino en orden de izquierda a derecha</li>
          <li>Aplicar sobrescrituras o valores por defecto sobre un objeto destino</li>
          <li>Crear una copia superficial de propiedades enumerables propias pasando <code>&#123;&#125;</code> como destino</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>target</code> y cero o más objetos de origen (<code>...sources</code>). Si <code>target</code> es <code>null</code> o <code>undefined</code>, lanza <code>TypeError</code>; si algún origen es <code>null</code> o <code>undefined</code>, se omite. Para cada origen, recorre sus propiedades enumerables propias (de cadena y de símbolo), lee su valor en el origen (invocando <em>getters</em> si los hay) y lo asigna en <code>target</code> (invocando <em>setters</em> si los hay), realizando una copia superficial y devolviendo <code>target</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>target</code>, <code>...sources</code></p>
            <p className="param-note">
              Objeto destino (no puede ser <code>null</code> ni <code>undefined</code>) seguido de uno o más objetos de origen.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>target</code> (objeto mutado)</p>
            <p className="param-note">
              Devuelve el mismo objeto <code>target</code> tras copiar las propiedades enumerables propias de los orígenes.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.assign()</code> con fusión y sobrescritura, copia superficial, orígenes <code>null</code>/<code>undefined</code> y el caso trampa con <code>target</code> en <code>null</code>.
        </p>
        <ObjectAssignSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectAssignExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación de target</h3>
        <ObjectAssignDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Fusionar y sobrescribir propiedades en target</h4>
            <CodeBlock code={'const config = { tema: "oscuro", reintentos: 3 };\nObject.assign(config, { reintentos: 5, idioma: "es" });\nconsole.log(config); // { tema: "oscuro", reintentos: 5, idioma: "es" }'} />
          </div>
          <div className="example-item">
            <h4>2. Clonar superficialmente en un nuevo objeto vacío</h4>
            <CodeBlock code={"const original = { nombre: 'Item', stock: 10 };\nconst copia = Object.assign({}, original);\nconsole.log(copia); // { nombre: 'Item', stock: 10 }"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: target null/undefined o copia superficial en objetos anidados</h4>
            <CodeBlock code={"// Object.assign(null, { a: 1 }); // TypeError\nconst nested = { meta: { v: 1 } };\nconst shallow = Object.assign({}, nested);\nconsole.log(shallow.meta === nested.meta); // true"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que muta el objeto destino (target)</strong>
              <code>Object.assign(target, src)</code> modifica <code>target</code>; si querés conservar <code>target</code> intacto, usá <code>&#123;&#125;</code> como destino.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar copia profunda en objetos anidados</strong>
              <code>Object.assign()</code> copia de forma superficial: las referencias internas siguen compartidas.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar null o undefined como target</strong>
              Mientras que <code>null</code> o <code>undefined</code> en <code>sources</code> se omiten, un <code>target</code> en <code>null</code> o <code>undefined</code> lanza <code>TypeError</code>.
            </div>
          </div>
        </div>

        <ObjectAssignChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Actualización parcial de estado u opciones:</strong> aplicar cambios sobre un objeto de configuración o registro existente.</li>
          <li><Briefcase size={14} /> <strong>Combinación de opciones por defecto y personalizadas:</strong> fusionar bloques de propiedades en orden de prioridad.</li>
          <li><Briefcase size={14} /> <strong>Duplicación superficial de objetos:</strong> copiar propiedades enumerables propias hacia un objeto nuevo <code>&#123;&#125;</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectAssignConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.assign(target, ...sources)</code> es como <strong>rellenar una ficha destino (<code>target</code>) pegando las etiquetas visibles de una o más fichas origen</strong> en orden: si dos fichas traen la misma etiqueta, gana la última pegada, y las cajas internas pegadas siguen siendo la misma referencia.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/assign" target="_blank" rel="noreferrer">
              Object.assign()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.assign)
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