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
import "./DateSetHoursPage.css";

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
function SetHoursFlowNode({ data }) {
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

function SetHoursConceptNode({ data }) {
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

const nodeTypes = { shFlow: SetHoursFlowNode, shConcept: SetHoursConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const SET_HOUR_CASES = [
  {
    id: "HOUR_18",
    tag: "SOLO HORA (1 ARG)",
    title: "d.setHours(18)",
    code: "const d = new Date(2027, 0, 1, 8, 20, 10);\nconst ms = d.setHours(18);\n// Hora = 18; conserva minutos (20) y segundos (10)",
    run: () => {
      const d = new Date(2027, 0, 1, 8, 20, 10);
      const ms = d.setHours(18);
      return { ms, date: d.getDate(), h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    },
    note: "Muta la instancia Date en hora local y devuelve el nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC.",
  },
  {
    id: "HMS_ARGS",
    tag: "HORA + MIN + SEG",
    title: "d.setHours(9, 30, 15)",
    code: "const d = new Date(2027, 0, 1, 20, 45, 50);\nconst ms = d.setHours(9, 30, 15);\n// Actualiza hora (9), minutos (30) y segundos (15)",
    run: () => {
      const d = new Date(2027, 0, 1, 20, 45, 50);
      const ms = d.setHours(9, 30, 15);
      return { ms, date: d.getDate(), h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    },
    note: "Podés pasar minutesValue, secondsValue y msValue como argumentos opcionales.",
  },
  {
    id: "OVERFLOW_24",
    tag: "DESBORDE DE HORA (24)",
    title: "d.setHours(24)",
    code: "const d = new Date(2027, 0, 10, 12, 0, 0);\nconst ms = d.setHours(24);\n// 24h avanza al día siguiente (día 11) con hora 0",
    run: () => {
      const d = new Date(2027, 0, 10, 12, 0, 0);
      const ms = d.setHours(24);
      return { ms, date: d.getDate(), h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    },
    note: "Caso trampa: pasar 24 o más normaliza y avanza al día siguiente en hora local.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("invalida").setHours(10)',
    code: 'const d = new Date("invalida");\nconst ms = d.setHours(10); // NaN',
    run: () => {
      const d = new Date("invalida");
      const ms = d.setHours(10);
      return { ms, date: d.getDate(), h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    },
    note: "Si la instancia de Date es inválida (Invalid Date), setHours() devuelve NaN.",
  },
];

function DateSetHoursSimulator() {
  const [selectedId, setSelectedId] = useState("HOUR_18");
  const [simResult, setSimResult] = useState(() => SET_HOUR_CASES[0].run());

  const current = SET_HOUR_CASES.find((c) => c.id === selectedId) || SET_HOUR_CASES[0];

  const pickCase = (id) => {
    const found = SET_HOUR_CASES.find((c) => c.id === id) || SET_HOUR_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("HOUR_18");
  };

  const isNaNResult = Number.isNaN(simResult.ms);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {SET_HOUR_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.setHours()</code>:
          </div>

          <div className="dsh-cases-grid">
            {SET_HOUR_CASES.map((c) => {
              const preview = c.run();
              const bad = Number.isNaN(preview.ms);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dsh-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dsh-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "MUTA"}</span>
                  </div>
                  <div className="dsh-case-key">{c.title}</div>
                  <div className="dsh-case-val">
                    {bad
                      ? "retorno → NaN"
                      : `día ${preview.date} · ${preview.h}:${String(preview.m).padStart(2, "0")}:${String(preview.s).padStart(2, "0")}`}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Retorno (ms): ${String(simResult.ms)} | día: ${String(simResult.date)} | hora: ${String(simResult.h)} | min: ${String(simResult.m)} | seg: ${String(simResult.s)}`}
            />
          </div>

          <div className="dsh-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.setHours()</div>
          <div className="pop-return-value">{String(simResult.ms)}</div>
          <div className="pop-return-type">
            Muta la instancia <code>Date</code> según la hora local y devuelve el nuevo <code>timestamp</code> en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si es inválida).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .setHours()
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
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(h, m?, s?, ms?)</span>
          <span className="state-desc">Hora local.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dsh-nan" : "dsh-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : `${simResult.h}h`}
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
  { tag: "paso 1 · tener una instancia Date mutable", line: "const fecha = new Date(2027, 4, 23, 8, 0, 0);" },
  { tag: "paso 2 · invocar setHours(h, m?, s?, ms?)", line: "const nuevoMs = fecha.setHours(15, 30, 0, 0);" },
  { tag: "paso 3 · mutación en hora local y normalización", line: "// Actualiza la hora (y subcomponentes opcionales) según la hora local" },
  { tag: "paso 4 · retorna el nuevo timestamp en ms", line: "// nuevoMs === fecha.getTime() (o NaN si la fecha es inválida)" },
];

function DateSetHoursExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sh1", "sh2", "sh3", "sh4"];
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
      id: "sh1", type: "shFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante actual", color: "#38bdf8", state: stateOf("sh1") },
    },
    {
      id: "sh2", type: "shFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · MUTACIÓN LOCAL", title: "setHours(h, m?, s?, ms?)", desc: "Cambia hora (y min/seg/ms opcionales)", color: "#fbbf24", state: stateOf("sh2") },
    },
    {
      id: "sh3", type: "shFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO EN MS", title: "Nuevo timestamp", desc: "Devuelve ms desde 1970-01-01 UTC", color: "#4ade80", state: stateOf("sh3") },
    },
    {
      id: "sh4", type: "shFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "setUTCHours()", desc: "Si querés mutar la hora según UTC", color: "#c084fc", state: stateOf("sh4") },
    },
  ];

  const edges = [
    ["sh1", "sh2", "invoca .setHours()"],
    ["sh2", "sh3", "muta y retorna ms"],
    ["sh3", "sh4", "o UTC con setUTCHours()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.setHours()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo muta la hora setHours()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · setHours() muta la hora en hora local y devuelve el nuevo timestamp en ms (o NaN)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN EN HORA LOCAL
   ══════════════════════════════════════════════ */
function DateSetHoursDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Mutando hora…" : "Simular date.setHours(18)"}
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
                {done ? "Hora actualizada (hora local)" : "Hora anterior (hora local)"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.setHours()</span>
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.setHours(18) para ver la mutación y el retorno."}
        {phase === "running" && "⚙️ Actualizando la hora en hora local y recalculando milisegundos…"}
        {phase === "done" && "✅ Mutado: la instancia Date cambió su hora en hora local y setHours() devolvió el nuevo timestamp en ms."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2027, 0, 1, 8, 15, 0);\nconst ret = d.setHours(17);\nconsole.log(d.getHours(), d.getMinutes(), ret === d.getTime());",
    question: "¿Qué muestra `console.log` luego de ejecutar `d.setHours(17)`?",
    hint: "setHours(17) actualiza la hora a 17, mantiene los minutos (15) y devuelve el nuevo timestamp en ms.",
    options: [
      { text: "17 15 true", correct: true, feedback: "✅ d ahora tiene hora 17 y minutos 15, y setHours() devuelve el nuevo timestamp en ms (igual a d.getTime())." },
      { text: "17 0 true", correct: false, feedback: "❌ Pasar solo hoursValue conserva los minutos existentes (15)." },
      { text: "8 15 true", correct: false, feedback: "❌ setHours() muta la instancia Date actualizando la hora a 17." },
      { text: "NaN 15 false", correct: false, feedback: "❌ 17 es una hora válida." },
    ],
    explanation: "`setHours()` modifica la hora según la hora local y devuelve el nuevo timestamp en milisegundos.",
  },
  {
    code: "// ¿Qué devuelve Date.prototype.setHours()?",
    question: "¿Cuál es el valor de retorno de `date.setHours(hoursValue)`?",
    hint: "El nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o NaN si es inválida).",
    options: [
      { text: "El nuevo timestamp en milisegundos desde 1970-01-01T00:00:00 UTC (o NaN)", correct: true, feedback: "✅ setHours() devuelve el nuevo valor de timestamp en milisegundos (o NaN si la fecha es inválida)." },
      { text: "El nuevo valor de la hora (0–23)", correct: false, feedback: "❌ No devuelve la hora; devuelve el nuevo timestamp en milisegundos." },
      { text: "La misma instancia Date", correct: false, feedback: "❌ Muta la instancia Date, pero devuelve el timestamp numérico en ms." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un número (timestamp en ms o NaN)." },
    ],
    explanation: "`setHours()` muta la instancia `Date` y retorna el nuevo timestamp en milisegundos.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date o crea una copia nueva?",
    question: "¿`Date.prototype.setHours()` modifica la instancia original de `Date`?",
    hint: "Sí, muta la instancia Date in place.",
    options: [
      { text: "Sí, muta la instancia Date en su lugar", correct: true, feedback: "✅ setHours() modifica la instancia Date directamente según la hora local." },
      { text: "No, devuelve una copia nueva sin modificar la original", correct: false, feedback: "❌ setHours() muta la instancia Date original." },
      { text: "Solo si se pasan minutos y segundos", correct: false, feedback: "❌ Siempre muta la instancia Date (si es válida)." },
      { text: "Solo en UTC", correct: false, feedback: "❌ Opera según la hora local; para UTC existe setUTCHours()." },
    ],
    explanation: "`setHours()` es un método mutador de la instancia `Date`.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.setHours(12)));",
    question: "⚠️ Caso trampa: ¿qué devuelve `setHours(12)` sobre una instancia `Invalid Date`?",
    hint: "NaN.",
    options: [
      { text: "true (devuelve NaN)", correct: true, feedback: "✅ Si la fecha es inválida, setHours() devuelve NaN." },
      { text: "false (devuelve un timestamp válido)", correct: false, feedback: "❌ Una fecha inválida sigue inválida y setHours() retorna NaN." },
      { text: "Lanza un TypeError", correct: false, feedback: "❌ No lanza error; devuelve NaN." },
      { text: "Devuelve 12", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Invocar `setHours()` sobre una fecha inválida devuelve `NaN`.",
  },
  {
    code: "const d = new Date(2027, 0, 10, 15, 0, 0);\nd.setHours(24);\nconsole.log(d.getDate(), d.getHours());",
    question: "⚠️ Caso trampa: ¿qué muestran `d.getDate()` y `d.getHours()` tras llamar `d.setHours(24)`?",
    hint: "24 horas equivalen a 1 día completo: avanza del día 10 al día 11 y la hora queda en 0.",
    options: [
      { text: "11 0", correct: true, feedback: "✅ 24 horas desbordan al día siguiente (día 11) con hora 0." },
      { text: "10 24", correct: false, feedback: "❌ getHours() devuelve 0..23; Date normaliza las 24h al día siguiente." },
      { text: "10 0", correct: false, feedback: "❌ No queda en el día 10; avanza al día 11." },
      { text: "NaN NaN", correct: false, feedback: "❌ Es una fecha válida normalizada." },
    ],
    explanation: "Cuando `hoursValue` está fuera de `0..23`, `Date` normaliza y ajusta el día en consecuencia.",
  },
  {
    code: "// ¿Qué parámetros acepta Date.prototype.setHours()?",
    question: "¿Qué argumentos acepta `date.setHours(hoursValue, minutesValue, secondsValue, msValue)`?",
    hint: "hoursValue (obligatorio), y opcionalmente minutesValue, secondsValue y msValue.",
    options: [
      { text: "hoursValue, y opcionalmente minutesValue, secondsValue y msValue", correct: true, feedback: "✅ setHours() acepta hoursValue y opcionalmente minutos, segundos y milisegundos." },
      { text: "Solo hoursValue", correct: false, feedback: "❌ También acepta opcionalmente minutos, segundos y milisegundos." },
      { text: "hoursValue y zona horaria", correct: false, feedback: "❌ Opera según la hora local." },
      { text: "hoursValue y AM/PM", correct: false, feedback: "❌ Usa formato de 24 horas en hora local." },
    ],
    explanation: "`setHours(hoursValue, minutesValue, secondsValue, msValue)` permite ajustar la hora y sus subcomponentes en una sola llamada.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.setHours()?",
    question: "¿Según qué zona horaria modifica la hora `Date.prototype.setHours()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ setHours() modifica la hora según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para modificar la hora según UTC existe setUTCHours()." },
      { text: "Según UTC-5", correct: false, feedback: "❌ Usa la hora local del entorno donde se ejecuta." },
      { text: "No depende de zona horaria", correct: false, feedback: "❌ Depende de la hora local; para UTC existe setUTCHours()." },
    ],
    explanation: "`setHours()` opera según la hora local; `setUTCHours()` opera según UTC.",
  },
  {
    code: "// ¿Cuál es el método para establecer la hora según UTC?",
    question: "¿Qué método muta una instancia `Date` estableciendo la hora según UTC?",
    hint: "Date.prototype.setUTCHours().",
    options: [
      { text: "Date.prototype.setUTCHours()", correct: true, feedback: "✅ setUTCHours() establece la hora (y opcionalmente min/seg/ms) según UTC." },
      { text: "Date.prototype.setHoursUTC()", correct: false, feedback: "❌ El método estándar es setUTCHours()." },
      { text: "Date.prototype.getHours()", correct: false, feedback: "❌ getHours() lee la hora en hora local; no modifica la fecha." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() es estático y devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.setUTCHours()` actualiza la hora según la hora universal coordinada (UTC).",
  },
  {
    code: "const d = new Date(2027, 4, 23, 19, 40, 25);\nd.setHours(10, 5);\nconsole.log(d.getHours(), d.getMinutes(), d.getSeconds());",
    question: "¿Qué muestran `d.getHours()`, `d.getMinutes()` y `d.getSeconds()` tras `d.setHours(10, 5)`?",
    hint: "Se actualizan hora (10) y minutos (5); como no se pasó secondsValue, conserva los segundos (25).",
    options: [
      { text: "10 5 25", correct: true, feedback: "✅ Actualiza hora a 10 y minutos a 5, conservando los segundos existentes (25)." },
      { text: "10 5 0", correct: false, feedback: "❌ Si omitís secondsValue, no se resetean a 0: se conservan los 25 segundos." },
      { text: "10 40 25", correct: false, feedback: "❌ Como pasaste minutesValue = 5, los minutos pasan a ser 5." },
      { text: "NaN NaN NaN", correct: false, feedback: "❌ Es una fecha válida." },
    ],
    explanation: "`setHours()` solo sobrescribe los argumentos que le pasás; los argumentos omitidos conservan su valor anterior.",
  },
  {
    code: "const d = new Date(2027, 0, 1);\nconst res = d.setHours(14);\nconsole.log(typeof res);",
    question: "¿Qué devuelve `typeof res` donde `res` es el retorno de `d.setHours(14)`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ setHours() retorna un número (el nuevo timestamp en milisegundos, o NaN)." },
      { text: '"object"', correct: false, feedback: "❌ No devuelve la instancia Date, sino el nuevo timestamp en ms." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number." },
    ],
    explanation: "`Date.prototype.setHours()` devuelve un `number` (el nuevo timestamp en ms, o `NaN`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.setHours(): mutación en hora local, retorno en ms, desbordes de 24h, parámetros opcionales, NaN y setUTCHours()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de desborde, argumentos opcionales, retorno en ms o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: setHours() muta la hora en hora local y devuelve el nuevo timestamp en milisegundos (o NaN si es inválida)." };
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

function DateSetHoursChallenge() {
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
  setHours: {
    emoji: "🎚️",
    title: "Date.prototype.setHours()",
    desc: "establece las horas (y opcionalmente min, seg, ms) en hora local; devuelve el nuevo timestamp en ms",
    color: "#38bdf8",
    code: "const d = new Date();\nconst ms = d.setHours(18, 0, 0, 0);",
    role: "Centro de esta página: método mutador de instancia de Date que actualiza la hora en hora local y devuelve el nuevo timestamp en ms.",
    extremo: "ESCRITURA DE HORA",
    accion: "MUTA HORA LOCAL",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getHoursComp: {
    emoji: "⏰",
    title: "getHours()",
    desc: "lee la hora (0–23) según la hora local sin mutar",
    color: "#4ade80",
    code: "const hora = d.getHours(); // 0..23",
    role: "Permite leer la hora resultante de la instancia Date sin modificarla.",
    extremo: "LECTURA DE HORA",
    accion: "LEE HORA 0–23",
    retorno: "number (0–23 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setUTCHoursComp: {
    emoji: "🌐",
    title: "setUTCHours()",
    desc: "establece las horas (y opcionalmente min, seg, ms) según UTC",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setUTCHours(18);",
    role: "Alternativa para modificar la hora según la hora universal coordinada (UTC).",
    extremo: "ZONA UTC",
    accion: "MUTA HORA UTC",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getTimeComp: {
    emoji: "🔢",
    title: "getTime()",
    desc: "devuelve el timestamp en milisegundos desde 1970-01-01T00:00:00 UTC",
    color: "#c084fc",
    code: "const ms = d.getTime(); // igual al retorno de setHours",
    role: "Coincide con el valor numérico retornado por setHours() tras actualizar la hora.",
    extremo: "TIMESTAMP UTC",
    accion: "LEE MILISEGUNDOS",
    retorno: "number (ms o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateSetHoursConceptMap() {
  const [selected, setSelected] = useState("setHours");

  const positions = {
    setHours: { x: 330, y: 170 },
    getHoursComp: { x: 40, y: 20 },
    setUTCHoursComp: { x: 620, y: 20 },
    getTimeComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "shConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-gh", target: "getHoursComp", sh: "l", th: "b", label: "lee con getHours()", color: "#4ade80", animated: true },
    { id: "e-uh", target: "setUTCHoursComp", sh: "r", th: "b", label: "hora local vs UTC", color: "#fbbf24" },
    { id: "e-gt", target: "getTimeComp", sh: "b", th: "t", label: "retorna timestamp ms", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "setHours",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "setHours" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-sethours") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-sethours", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.setHours() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateSetHoursPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🎚️</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.setHours()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>setHours()</code> de las instancias de <code>Date</code> establece las horas (y opcionalmente los minutos, segundos y milisegundos) para una fecha dada según la hora local, mutando la instancia y devolviendo el nuevo valor de timestamp en milisegundos (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método mutador de instancia de <code>Date</code> para ajustar la hora del día (y sus subcomponentes opcionales) según la hora local, normalizando automáticamente los valores que excedan su rango.
        </p>
        <CodeBlock code={'const fecha = new Date(2027, 4, 23, 8, 0, 0);\nconst nuevoMs = fecha.setHours(15, 30, 0);\nconsole.log(fecha.getHours(), fecha.getMinutes(), nuevoMs === fecha.getTime()); // 15 30 true'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Establecer una hora específica (y opcionalmente minutos, segundos y milisegundos) en hora local</li>
          <li>Normalizar marcas de tiempo (por ejemplo, fijar inicio o cierre de jornada a las <code>00:00:00</code> o <code>23:59:59</code>)</li>
          <li>Obtener el nuevo timestamp en milisegundos tras modificar la hora</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>hoursValue</code> y, de forma opcional, <code>minutesValue</code>, <code>secondsValue</code> y <code>msValue</code>. Modifica la instancia de <code>Date</code> según la hora local (conservando los componentes no especificados o normalizando si algún valor desborda, como <code>24</code> horas que avanza al día siguiente), y devuelve el nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si es inválida). Si necesitás operar en UTC, usá <code>setUTCHours()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>hoursValue</code>, <code>minutesValue?</code>, <code>secondsValue?</code>, <code>msValue?</code></p>
            <p className="param-note">
              <code>hoursValue</code> es obligatorio; minutos, segundos y milisegundos son opcionales.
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
          Probá <code>.setHours()</code> con una hora, con hora/minutos/segundos, ante un desborde de 24h o en una fecha inválida (<code>NaN</code>).
        </p>
        <DateSetHoursSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateSetHoursExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación en hora local</h3>
        <DateSetHoursDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Establecer hora, minutos, segundos y milisegundos</h4>
            <CodeBlock code={'const d = new Date(2027, 4, 23, 12, 0, 0);\nd.setHours(0, 0, 0, 0);\nconsole.log(d.getHours(), d.getMinutes(), d.getSeconds()); // 0 0 0'} />
          </div>
          <div className="example-item">
            <h4>2. Cambiar solo la hora conservando minutos y segundos</h4>
            <CodeBlock code={'const d = new Date(2027, 4, 23, 9, 25, 10);\nd.setHours(16);\nconsole.log(d.getHours(), d.getMinutes(), d.getSeconds()); // 16 25 10'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: desborde de 24 horas o fecha inválida (NaN)</h4>
            <CodeBlock code={'const d = new Date(2027, 4, 10, 14, 0);\nd.setHours(24);\nconsole.log(d.getDate(), d.getHours()); // 11 0\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").setHours(10)); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No prever el avance de día al pasar 24 o más horas</strong>
              <code>setHours(24)</code> normaliza la hora y avanza al día siguiente en hora local.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que devuelve el objeto Date en lugar del timestamp en ms</strong>
              <code>setHours()</code> muta la instancia <code>Date</code> y retorna el nuevo timestamp en milisegundos (o <code>NaN</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>setHours()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateSetHoursChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Cortes diarios y ventanas de tiempo:</strong> fijar límites horarios de inicio o fin del día en hora local.</li>
          <li><Briefcase size={14} /> <strong>Programación de recordatorios o turnos:</strong> ajustar la hora de una fecha conservando el día.</li>
          <li><Briefcase size={14} /> <strong>Cálculo de marcas temporales:</strong> obtener el nuevo timestamp en milisegundos tras mutar la hora.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateSetHoursConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.setHours()</code> es como <strong>mover manualmente la aguja de las horas de tu reloj local</strong>: si la pasás más allá de las 23h, hace girar el calendario al día siguiente y te devuelve la nueva lectura en milisegundos.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setHours" target="_blank" rel="noreferrer">
              Date.prototype.setHours()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.sethours)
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