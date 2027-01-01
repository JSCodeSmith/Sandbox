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
import "./DateSetDatePage.css";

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
function SetDateFlowNode({ data }) {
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

function SetDateConceptNode({ data }) {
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

const nodeTypes = { sdFlow: SetDateFlowNode, sdConcept: SetDateConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const DATE_CASES = [
  {
    id: "DAY_23",
    tag: "DÍA NORMAL (1–31)",
    title: "d.setDate(23)",
    code: "const d = new Date(2027, 4, 1, 14, 0, 0); // 1 de mayo de 2027\nconst ms = d.setDate(23);\n// d ahora es 23 de mayo de 2027; ms = nuevo timestamp",
    run: () => {
      const d = new Date(2027, 4, 1, 14, 0, 0);
      const ms = d.setDate(23);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Muta la instancia Date cambiando el día del mes según la hora local y devuelve el nuevo timestamp en milisegundos.",
  },
  {
    id: "DAY_ZERO",
    tag: "DÍA 0 = ÚLTIMO DÍA PREVIO",
    title: "d.setDate(0)",
    code: "const d = new Date(2027, 2, 15); // marzo (mes 2)\nconst ms = d.setDate(0);\n// Día 0 retrocede al último día de febrero (mes 1, día 28 en 2027)",
    run: () => {
      const d = new Date(2027, 2, 15);
      const ms = d.setDate(0);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Caso trampa: pasar 0 retrocede al último día del mes anterior según la hora local.",
  },
  {
    id: "DAY_OVERFLOW_32",
    tag: "DESBORDE DE MES (32)",
    title: "d.setDate(32)",
    code: "const d = new Date(2027, 0, 10); // enero (31 días)\nconst ms = d.setDate(32);\n// Día 32 desborda 1 día sobre enero -> 1 de febrero (mes 1, día 1)",
    run: () => {
      const d = new Date(2027, 0, 10);
      const ms = d.setDate(32);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Si el día excede los días del mes actual, Date normaliza y avanza al mes siguiente.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("invalida").setDate(15)',
    code: 'const d = new Date("invalida");\nconst ms = d.setDate(15); // NaN',
    run: () => {
      const d = new Date("invalida");
      const ms = d.setDate(15);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Si la instancia de Date es inválida (Invalid Date), setDate() devuelve NaN.",
  },
];

function DateSetDateSimulator() {
  const [selectedId, setSelectedId] = useState("DAY_23");
  const [simResult, setSimResult] = useState(() => DATE_CASES[0].run());

  const current = DATE_CASES.find((c) => c.id === selectedId) || DATE_CASES[0];

  const pickCase = (id) => {
    const found = DATE_CASES.find((c) => c.id === id) || DATE_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("DAY_23");
  };

  const isNaNResult = Number.isNaN(simResult.ms);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {DATE_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.setDate(dayValue)</code>:
          </div>

          <div className="dsd-cases-grid">
            {DATE_CASES.map((c) => {
              const preview = c.run();
              const bad = Number.isNaN(preview.ms);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dsd-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dsd-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "MUTA"}</span>
                  </div>
                  <div className="dsd-case-key">{c.title}</div>
                  <div className="dsd-case-val">
                    {bad
                      ? "retorno → NaN"
                      : `año: ${preview.year} · mes: ${preview.month} · día: ${preview.date}`}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Retorno (ms): ${String(simResult.ms)} | getFullYear(): ${String(simResult.year)} | getMonth(): ${String(simResult.month)} | getDate(): ${String(simResult.date)}`}
            />
          </div>

          <div className="dsd-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.setDate()</div>
          <div className="pop-return-value">{String(simResult.ms)}</div>
          <div className="pop-return-type">
            Muta la instancia <code>Date</code> según la hora local y devuelve el nuevo <code>timestamp</code> en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si es inválida).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .setDate()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>timestamp ms</span>
          <span className="state-desc">O NaN si inválida.</span>
        </div>
        <div className="state-card">
          <span className="state-label">arg</span>
          <span className="state-value" style={{ fontSize: 10 }}>dayValue</span>
          <span className="state-desc">Entero (normaliza).</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dsd-nan" : "dsd-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : `día ${simResult.date}`}
          </motion.span>
          <span className="state-desc">Hora local.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>SÍ</span>
          <span className="state-desc">Modifica la Date.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · tener una instancia Date mutable", line: "const fecha = new Date(2027, 4, 10, 9, 0, 0);" },
  { tag: "paso 2 · invocar setDate(dayValue) en hora local", line: "const nuevoMs = fecha.setDate(25);" },
  { tag: "paso 3 · actualizar el día y normalizar si desborda", line: "// 0 -> último día del mes anterior | > días del mes -> mes siguiente" },
  { tag: "paso 4 · retorna el nuevo timestamp en ms", line: "// nuevoMs === fecha.getTime() (o NaN si la fecha es inválida)" },
];

function DateSetDateExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sd1", "sd2", "sd3", "sd4"];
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
      id: "sd1", type: "sdFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante actual", color: "#38bdf8", state: stateOf("sd1") },
    },
    {
      id: "sd2", type: "sdFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · MUTACIÓN LOCAL", title: "setDate(dayValue)", desc: "Cambia el día del mes en hora local", color: "#fbbf24", state: stateOf("sd2") },
    },
    {
      id: "sd3", type: "sdFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO EN MS", title: "Nuevo timestamp", desc: "Devuelve ms desde 1970-01-01 UTC", color: "#4ade80", state: stateOf("sd3") },
    },
    {
      id: "sd4", type: "sdFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "setUTCDate()", desc: "Si querés mutar el día según UTC", color: "#c084fc", state: stateOf("sd4") },
    },
  ];

  const edges = [
    ["sd1", "sd2", "invoca .setDate()"],
    ["sd2", "sd3", "muta y retorna ms"],
    ["sd3", "sd4", "o UTC con setUTCDate()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.setDate()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo muta el día setDate()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · setDate() muta el día en hora local y devuelve el nuevo timestamp en ms (o NaN)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN EN HORA LOCAL
   ══════════════════════════════════════════════ */
function DateSetDateDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Mutando día…" : "Simular date.setDate(20)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🕒 INSTANCIA</span>
            <span className="mut-side-title">date (mutada)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "Día actualizado (hora local)" : "Día anterior (hora local)"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.setDate()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔢 NUEVO MS" : "⏳ CALCULANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "timestamp (ms) o NaN" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.setDate(20) para ver la mutación y el retorno."}
        {phase === "running" && "⚙️ Actualizando el día del mes en hora local y recalculando milisegundos…"}
        {phase === "done" && "✅ Mutado: la instancia Date cambió su día en hora local y setDate() devolvió el nuevo timestamp en ms."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2027, 4, 1);\nconst ret = d.setDate(15);\nconsole.log(d.getDate(), ret === d.getTime());",
    question: "¿Qué muestra `console.log` luego de ejecutar `d.setDate(15)`?",
    hint: "setDate() muta d (día 15) y devuelve el nuevo timestamp en milisegundos (igual a d.getTime()).",
    options: [
      { text: "15 true", correct: true, feedback: "✅ d ahora tiene día 15 y setDate() retorna el nuevo timestamp en ms, coincidiendo con d.getTime()." },
      { text: "15 false", correct: false, feedback: "❌ setDate() devuelve el nuevo valor de timestamp en ms, que coincide con d.getTime()." },
      { text: "1 true", correct: false, feedback: "❌ setDate() muta la instancia Date en lugar de dejarla sin cambios." },
      { text: "NaN false", correct: false, feedback: "❌ 15 es un día válido." },
    ],
    explanation: "`setDate()` modifica el día del mes en la instancia `Date` y devuelve el nuevo timestamp en milisegundos.",
  },
  {
    code: "const d = new Date(2027, 2, 10); // marzo (mes 2)\nd.setDate(0);\nconsole.log(d.getMonth(), d.getDate());",
    question: "⚠️ Caso trampa: ¿qué muestran `d.getMonth()` y `d.getDate()` tras llamar `d.setDate(0)` sobre una fecha de marzo?",
    hint: "El día 0 retrocede al último día del mes anterior: febrero (mes 1) de 2027 tiene 28 días.",
    options: [
      { text: "1 28", correct: true, feedback: "✅ El día 0 retrocede al último día de febrero (mes 1, día 28 en 2027)." },
      { text: "2 0", correct: false, feedback: "❌ Los días del mes comienzan en 1; el día 0 retrocede al mes anterior." },
      { text: "1 30", correct: false, feedback: "❌ Febrero de 2027 tiene 28 días, no 30." },
      { text: "NaN NaN", correct: false, feedback: "❌ setDate(0) produce una fecha válida en el mes anterior." },
    ],
    explanation: "Pasar `0` a `setDate()` retrocede al último día del mes anterior según la hora local.",
  },
  {
    code: "// ¿Qué devuelve Date.prototype.setDate()?",
    question: "¿Cuál es el valor de retorno de `date.setDate(dayValue)`?",
    hint: "El nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o NaN si es inválida).",
    options: [
      { text: "El nuevo timestamp en milisegundos desde 1970-01-01T00:00:00 UTC (o NaN)", correct: true, feedback: "✅ setDate() devuelve el nuevo valor de timestamp en milisegundos (o NaN si la fecha es inválida)." },
      { text: "El nuevo número de día del mes", correct: false, feedback: "❌ No devuelve el día; devuelve el nuevo timestamp en milisegundos." },
      { text: "La misma instancia Date", correct: false, feedback: "❌ Muta la instancia Date, pero devuelve el timestamp numérico en ms." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un número (timestamp en ms o NaN)." },
    ],
    explanation: "`setDate()` muta la instancia `Date` y retorna el nuevo timestamp en milisegundos.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date o crea una nueva?",
    question: "¿`Date.prototype.setDate()` modifica la instancia original de `Date`?",
    hint: "Sí, muta la instancia Date in place.",
    options: [
      { text: "Sí, muta la instancia Date en su lugar", correct: true, feedback: "✅ setDate() modifica la instancia Date directamente según la hora local." },
      { text: "No, devuelve una copia nueva sin modificar la original", correct: false, feedback: "❌ setDate() muta la instancia Date original." },
      { text: "Solo si el día desborda el mes", correct: false, feedback: "❌ Siempre muta la instancia Date (si es válida)." },
      { text: "Solo si se pasa un número negativo", correct: false, feedback: "❌ Siempre muta la instancia Date." },
    ],
    explanation: "`setDate()` es un método mutador de la instancia `Date`.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.setDate(10)));",
    question: "⚠️ Caso trampa: ¿qué devuelve `setDate(10)` sobre una instancia `Invalid Date`?",
    hint: "NaN.",
    options: [
      { text: "true (devuelve NaN)", correct: true, feedback: "✅ Si la fecha es inválida, setDate() devuelve NaN." },
      { text: "false (devuelve un timestamp válido)", correct: false, feedback: "❌ Una fecha inválida sigue inválida y setDate() retorna NaN." },
      { text: "Lanza un Error", correct: false, feedback: "❌ No lanza error; devuelve NaN." },
      { text: "Devuelve 10", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Invocar `setDate()` sobre una fecha inválida devuelve `NaN`.",
  },
  {
    code: "const d = new Date(2027, 0, 10); // enero (31 días)\nd.setDate(32);\nconsole.log(d.getMonth(), d.getDate());",
    question: "¿Qué muestran `d.getMonth()` y `d.getDate()` tras llamar `d.setDate(32)` en enero?",
    hint: "Enero tiene 31 días; el día 32 equivale a 1 día después del 31 de enero -> 1 de febrero (mes 1, día 1).",
    options: [
      { text: "1 1", correct: true, feedback: "✅ Como enero tiene 31 días, el día 32 avanza al 1 de febrero (getMonth() === 1, getDate() === 1)." },
      { text: "0 32", correct: false, feedback: "❌ Date normaliza los días que exceden la longitud del mes." },
      { text: "0 31", correct: false, feedback: "❌ Avanza al mes siguiente en lugar de toparse en 31." },
      { text: "NaN NaN", correct: false, feedback: "❌ Es una fecha válida normalizada." },
    ],
    explanation: "Cuando `dayValue` supera la cantidad de días del mes, `Date` ajusta automáticamente el mes y el día.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.setDate()?",
    question: "¿Según qué zona horaria modifica el día `Date.prototype.setDate()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ setDate() modifica el día del mes según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para modificar el día según UTC existe setUTCDate()." },
      { text: "Según GMT-0", correct: false, feedback: "❌ Opera según la hora local." },
      { text: "No depende de zona horaria", correct: false, feedback: "❌ Depende de la hora local; para UTC existe setUTCDate()." },
    ],
    explanation: "`setDate()` modifica el día en hora local; `setUTCDate()` lo hace en UTC.",
  },
  {
    code: "// ¿Cuál es el método para establecer el día del mes según UTC?",
    question: "¿Qué método muta una instancia `Date` estableciendo el día del mes según UTC?",
    hint: "Date.prototype.setUTCDate().",
    options: [
      { text: "Date.prototype.setUTCDate()", correct: true, feedback: "✅ setUTCDate() establece el día del mes según UTC." },
      { text: "Date.prototype.setDateUTC()", correct: false, feedback: "❌ El método estándar es setUTCDate()." },
      { text: "Date.prototype.getDate()", correct: false, feedback: "❌ getDate() lee el día del mes (1–31); no modifica la fecha." },
      { text: "Date.prototype.getDay()", correct: false, feedback: "❌ getDay() lee el día de la semana (0–6)." },
    ],
    explanation: "`Date.prototype.setUTCDate()` muta el día del mes según UTC.",
  },
  {
    code: "const d = new Date(2027, 3, 5, 18, 45, 30);\nd.setDate(12);\nconsole.log(d.getHours(), d.getMinutes(), d.getSeconds());",
    question: "¿Qué ocurre con las horas, minutos y segundos al ejecutar `d.setDate(12)`?",
    hint: "Se conservan las horas, minutos y segundos existentes (18, 45, 30).",
    options: [
      { text: "18 45 30", correct: true, feedback: "✅ setDate() modifica el día del mes y conserva horas, minutos y segundos." },
      { text: "0 0 0", correct: false, feedback: "❌ No reinicia la hora a 00:00:00." },
      { text: "Se borran", correct: false, feedback: "❌ La instancia Date conserva su hora, minutos y segundos." },
      { text: "NaN NaN NaN", correct: false, feedback: "❌ Sigue siendo una fecha válida." },
    ],
    explanation: "`setDate()` solo cambia el día del mes (y el mes/año si desborda) manteniendo la hora existente.",
  },
  {
    code: "// ¿Cómo sumar 7 días a una fecha sin mutar el Date original?",
    question: "¿Qué patrón evita mutar la instancia `Date` original al sumar 7 días?",
    hint: "Clonar primero con new Date(fecha.getTime()) y luego llamar setDate(copia.getDate() + 7).",
    options: [
      { text: "const copia = new Date(fecha.getTime()); copia.setDate(copia.getDate() + 7);", correct: true, feedback: "✅ Clonar primero evita mutar la instancia original y permite sumar días con seguridad." },
      { text: "fecha.getDate() + 7", correct: false, feedback: "❌ Eso solo suma el número del día, no actualiza la fecha." },
      { text: "Date.setDate(fecha, 7)", correct: false, feedback: "❌ setDate es un método de instancia en Date.prototype, no estático en Date." },
      { text: "fecha.setDate(+7)", correct: false, feedback: "❌ +7 establece el día del mes en 7, no suma 7 días al día actual." },
    ],
    explanation: "Clonar la instancia antes de invocar `setDate()` preserva la fecha original intacta.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.setDate(): mutación en hora local, retorno en ms, día 0 y desbordes, NaN y setUTCDate()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de día 0, desborde de mes, retorno en ms o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: setDate() muta el día en hora local y devuelve el nuevo timestamp en milisegundos (o NaN si es inválida)." };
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

function DateSetDateChallenge() {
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
  setDate: {
    emoji: "📌",
    title: "Date.prototype.setDate()",
    desc: "establece el día del mes en hora local (normalizando si desborda); devuelve el nuevo timestamp en ms",
    color: "#38bdf8",
    code: "const d = new Date();\nconst ms = d.setDate(15);",
    role: "Centro de esta página: método mutador de instancia de Date que cambia el día del mes en hora local y devuelve el nuevo timestamp en ms.",
    extremo: "ESCRITURA DE DÍA",
    accion: "MUTA DÍA DEL MES",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getDateComp: {
    emoji: "📍",
    title: "getDate()",
    desc: "lee el día del mes (1–31) según la hora local sin mutar",
    color: "#4ade80",
    code: "const dia = d.getDate(); // 1..31",
    role: "Permite leer el día del mes resultante de la instancia Date sin modificarla.",
    extremo: "LECTURA DE DÍA",
    accion: "LEE DÍA 1–31",
    retorno: "number (1–31 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setUTCDateComp: {
    emoji: "🌐",
    title: "setUTCDate()",
    desc: "establece el día del mes según la hora universal coordinada (UTC)",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setUTCDate(15);",
    role: "Alternativa para modificar el día del mes según UTC en lugar de la hora local.",
    extremo: "ZONA UTC",
    accion: "MUTA DÍA UTC",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getTimeComp: {
    emoji: "🔢",
    title: "getTime()",
    desc: "devuelve el timestamp en milisegundos desde 1970-01-01T00:00:00 UTC",
    color: "#c084fc",
    code: "const ms = d.getTime(); // igual al retorno de setDate",
    role: "Coincide con el valor numérico retornado por setDate() tras actualizar el día.",
    extremo: "TIMESTAMP UTC",
    accion: "LEE MILISEGUNDOS",
    retorno: "number (ms o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateSetDateConceptMap() {
  const [selected, setSelected] = useState("setDate");

  const positions = {
    setDate: { x: 330, y: 170 },
    getDateComp: { x: 40, y: 20 },
    setUTCDateComp: { x: 620, y: 20 },
    getTimeComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "sdConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-gd", target: "getDateComp", sh: "l", th: "b", label: "lee con getDate()", color: "#4ade80", animated: true },
    { id: "e-ud", target: "setUTCDateComp", sh: "r", th: "b", label: "hora local vs UTC", color: "#fbbf24" },
    { id: "e-gt", target: "getTimeComp", sh: "b", th: "t", label: "retorna timestamp ms", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "setDate",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "setDate" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-setdate") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-setdate", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.setDate() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateSetDatePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📌</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.setDate()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>setDate()</code> de las instancias de <code>Date</code> establece el día del mes para una fecha dada según la hora local, mutando la instancia y devolviendo el nuevo valor de timestamp en milisegundos (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método mutador de instancia de <code>Date</code> para cambiar el día del mes según la hora local, ajustando automáticamente el mes o año si el valor queda fuera del rango normal del mes.
        </p>
        <CodeBlock code={'const fecha = new Date(2027, 4, 1);\nconst nuevoMs = fecha.setDate(23);\nconsole.log(fecha.getDate(), nuevoMs === fecha.getTime()); // 23 true'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Cambiar el día del mes de una instancia <code>Date</code> existente según la hora local</li>
          <li>Desplazar fechas hacia adelante o atrás normalizando meses (incluyendo día <code>0</code>)</li>
          <li>Obtener el nuevo timestamp en milisegundos tras modificar el día</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>dayValue</code> (un número entero que representa el día del mes). Modifica la instancia de <code>Date</code> según la hora local, normalizando automáticamente si el valor es menor que 1 (por ejemplo <code>0</code> retrocede al último día del mes anterior) o mayor que los días del mes (avanzando al mes siguiente), y devuelve el nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si es inválida). Si necesitás operar en UTC, usá <code>setUTCDate()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>dayValue</code></p>
            <p className="param-note">
              Entero que representa el día del mes; si queda fuera de rango, <code>Date</code> normaliza el mes/año en hora local.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              El nuevo <code>timestamp</code> en milisegundos desde el 1 de enero de 1970 00:00:00 UTC, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.setDate()</code> con un día normal, con <code>0</code> (último día del mes anterior), con <code>32</code> (desborde) o en una fecha inválida (<code>NaN</code>).
        </p>
        <DateSetDateSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateSetDateExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación en hora local</h3>
        <DateSetDateDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Cambiar el día del mes en hora local</h4>
            <CodeBlock code={'const d = new Date(2027, 4, 1);\nd.setDate(20);\nconsole.log(d.getDate()); // 20'} />
          </div>
          <div className="example-item">
            <h4>2. Obtener el último día del mes anterior usando setDate(0)</h4>
            <CodeBlock code={'// 1 de marzo de 2027 -> setDate(0) retrocede al último día de febrero de 2027:\nconst finFeb = new Date(2027, 2, 1);\nfinFeb.setDate(0);\nconsole.log(finFeb.getMonth(), finFeb.getDate()); // 1 28'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: mutar sin clonar o no prever NaN</h4>
            <CodeBlock code={'const original = new Date(2027, 4, 10);\nconst copia = new Date(original.getTime());\ncopia.setDate(25);\nconsole.log(original.getDate(), copia.getDate()); // 10 25\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").setDate(10)); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que setDate(0) retrocede al mes anterior</strong>
              Como los días del mes empiezan en <code>1</code>, pasar <code>0</code> ajusta la fecha al último día del mes previo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Mutar una instancia Date compartida sin clonarla</strong>
              <code>setDate()</code> modifica la instancia en su lugar y retorna el nuevo timestamp en milisegundos; si necesitás conservar el original, cloná primero con <code>new Date(fecha.getTime())</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>setDate()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateSetDateChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Cierres de mes y vencimientos:</strong> mover fechas a un día específico o calcular el último día del mes anterior con <code>setDate(0)</code>.</li>
          <li><Briefcase size={14} /> <strong>Cálculo de plazos y calendarios:</strong> sumar o restar días normalizando meses y años automáticamente.</li>
          <li><Briefcase size={14} /> <strong>Actualización de marcas temporales:</strong> obtener el nuevo timestamp en milisegundos tras cambiar el día.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateSetDateConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.setDate()</code> es como <strong>mover el marcador del día en un calendario de pared</strong>: si lo pasás del último día del mes salta al mes siguiente, y si lo ponés en <code>0</code> retrocede al último día del mes anterior.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setDate" target="_blank" rel="noreferrer">
              Date.prototype.setDate()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.setdate)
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