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
import "./DateSetMinutesPage.css";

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
function SetMinutesFlowNode({ data }) {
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

function SetMinutesConceptNode({ data }) {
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

const nodeTypes = { smFlow: SetMinutesFlowNode, smConcept: SetMinutesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const SET_MINUTE_CASES = [
  {
    id: "MIN_45",
    tag: "SOLO MINUTOS (1 ARG)",
    title: "d.setMinutes(45)",
    code: "const d = new Date(2027, 0, 1, 10, 5, 20);\nconst ms = d.setMinutes(45);\n// Minutos = 45; conserva hora (10) y segundos (20)",
    run: () => {
      const d = new Date(2027, 0, 1, 10, 5, 20);
      const ms = d.setMinutes(45);
      return { ms, h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), msPart: d.getMilliseconds() };
    },
    note: "Muta la instancia Date en hora local y devuelve el nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC.",
  },
  {
    id: "MIN_SEC_MS",
    tag: "MIN + SEG + MS",
    title: "d.setMinutes(15, 30, 500)",
    code: "const d = new Date(2027, 0, 1, 10, 5, 20);\nconst ms = d.setMinutes(15, 30, 500);\n// Actualiza minutos (15), segundos (30) y milisegundos (500)",
    run: () => {
      const d = new Date(2027, 0, 1, 10, 5, 20);
      const ms = d.setMinutes(15, 30, 500);
      return { ms, h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), msPart: d.getMilliseconds() };
    },
    note: "Podés pasar secondsValue y msValue como argumentos opcionales.",
  },
  {
    id: "OVERFLOW_60",
    tag: "DESBORDE DE MINUTO (60)",
    title: "d.setMinutes(60)",
    code: "const d = new Date(2027, 0, 1, 10, 15, 0);\nconst ms = d.setMinutes(60);\n// 60 min avanza a la hora 11 con minutos en 0",
    run: () => {
      const d = new Date(2027, 0, 1, 10, 15, 0);
      const ms = d.setMinutes(60);
      return { ms, h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), msPart: d.getMilliseconds() };
    },
    note: "Caso trampa: pasar 60 o más normaliza y avanza a la siguiente hora en hora local.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("invalida").setMinutes(30)',
    code: 'const d = new Date("invalida");\nconst ms = d.setMinutes(30); // NaN',
    run: () => {
      const d = new Date("invalida");
      const ms = d.setMinutes(30);
      return { ms, h: d.getHours(), m: d.getMinutes(), s: d.getSeconds(), msPart: d.getMilliseconds() };
    },
    note: "Si la instancia de Date es inválida (Invalid Date), setMinutes() devuelve NaN.",
  },
];

function DateSetMinutesSimulator() {
  const [selectedId, setSelectedId] = useState("MIN_45");
  const [simResult, setSimResult] = useState(() => SET_MINUTE_CASES[0].run());

  const current = SET_MINUTE_CASES.find((c) => c.id === selectedId) || SET_MINUTE_CASES[0];

  const pickCase = (id) => {
    const found = SET_MINUTE_CASES.find((c) => c.id === id) || SET_MINUTE_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("MIN_45");
  };

  const isNaNResult = Number.isNaN(simResult.ms);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {SET_MINUTE_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.setMinutes()</code>:
          </div>

          <div className="dsm-cases-grid">
            {SET_MINUTE_CASES.map((c) => {
              const preview = c.run();
              const bad = Number.isNaN(preview.ms);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dsm-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dsm-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "MUTA"}</span>
                  </div>
                  <div className="dsm-case-key">{c.title}</div>
                  <div className="dsm-case-val">
                    {bad
                      ? "retorno → NaN"
                      : `${String(preview.h).padStart(2, "0")}:${String(preview.m).padStart(2, "0")}:${String(preview.s).padStart(2, "0")}`}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Retorno (ms): ${String(simResult.ms)} | hora: ${String(simResult.h)} | min: ${String(simResult.m)} | seg: ${String(simResult.s)} | msPart: ${String(simResult.msPart)}`}
            />
          </div>

          <div className="dsm-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.setMinutes()</div>
          <div className="pop-return-value">{String(simResult.ms)}</div>
          <div className="pop-return-type">
            Muta la instancia <code>Date</code> según la hora local y devuelve el nuevo <code>timestamp</code> en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si es inválida).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .setMinutes()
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
          <span className="state-value" style={{ fontSize: 10 }}>(m, s?, ms?)</span>
          <span className="state-desc">Hora local.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dsm-nan" : "dsm-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : `${simResult.m}m`}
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
  { tag: "paso 1 · tener una instancia Date mutable", line: "const fecha = new Date(2027, 4, 23, 14, 10, 0);" },
  { tag: "paso 2 · invocar setMinutes(m, s?, ms?)", line: "const nuevoMs = fecha.setMinutes(45, 0, 0);" },
  { tag: "paso 3 · mutación en hora local y normalización", line: "// Actualiza minutos (y seg/ms opcionales) según la hora local" },
  { tag: "paso 4 · retorna el nuevo timestamp en ms", line: "// nuevoMs === fecha.getTime() (o NaN si la fecha es inválida)" },
];

function DateSetMinutesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sm1", "sm2", "sm3", "sm4"];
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
      id: "sm1", type: "smFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante actual", color: "#38bdf8", state: stateOf("sm1") },
    },
    {
      id: "sm2", type: "smFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · MUTACIÓN LOCAL", title: "setMinutes(m, s?, ms?)", desc: "Cambia minutos (y seg/ms opcionales)", color: "#fbbf24", state: stateOf("sm2") },
    },
    {
      id: "sm3", type: "smFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO EN MS", title: "Nuevo timestamp", desc: "Devuelve ms desde 1970-01-01 UTC", color: "#4ade80", state: stateOf("sm3") },
    },
    {
      id: "sm4", type: "smFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "setUTCMinutes()", desc: "Si querés mutar los minutos según UTC", color: "#c084fc", state: stateOf("sm4") },
    },
  ];

  const edges = [
    ["sm1", "sm2", "invoca .setMinutes()"],
    ["sm2", "sm3", "muta y retorna ms"],
    ["sm3", "sm4", "o UTC con setUTCMinutes()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.setMinutes()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo mutan los minutos setMinutes()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · setMinutes() muta los minutos en hora local y devuelve el nuevo timestamp en ms (o NaN)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN EN HORA LOCAL
   ══════════════════════════════════════════════ */
function DateSetMinutesDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Mutando minutos…" : "Simular date.setMinutes(45)"}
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
                {done ? "Minutos actualizados (hora local)" : "Minutos anteriores (hora local)"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.setMinutes()</span>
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.setMinutes(45) para ver la mutación y el retorno."}
        {phase === "running" && "⚙️ Actualizando los minutos en hora local y recalculando milisegundos…"}
        {phase === "done" && "✅ Mutado: la instancia Date cambió sus minutos en hora local y setMinutes() devolvió el nuevo timestamp en ms."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2027, 0, 1, 10, 5, 30);\nconst ret = d.setMinutes(25);\nconsole.log(d.getHours(), d.getMinutes(), ret === d.getTime());",
    question: "¿Qué muestra `console.log` luego de ejecutar `d.setMinutes(25)`?",
    hint: "setMinutes(25) actualiza los minutos a 25, conserva la hora (10) y devuelve el nuevo timestamp en ms.",
    options: [
      { text: "10 25 true", correct: true, feedback: "✅ d ahora tiene hora 10 y minutos 25, y setMinutes() devuelve el nuevo timestamp en ms (igual a d.getTime())." },
      { text: "10 5 true", correct: false, feedback: "❌ setMinutes() muta la instancia Date actualizando los minutos a 25." },
      { text: "11 25 true", correct: false, feedback: "❌ 25 está dentro de 0..59; no desborda a la siguiente hora." },
      { text: "NaN 25 false", correct: false, feedback: "❌ 25 es un valor de minutos válido." },
    ],
    explanation: "`setMinutes()` modifica los minutos según la hora local y devuelve el nuevo timestamp en milisegundos.",
  },
  {
    code: "// ¿Qué devuelve Date.prototype.setMinutes()?",
    question: "¿Cuál es el valor de retorno de `date.setMinutes(minutesValue)`?",
    hint: "El nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o NaN si es inválida).",
    options: [
      { text: "El nuevo timestamp en milisegundos desde 1970-01-01T00:00:00 UTC (o NaN)", correct: true, feedback: "✅ setMinutes() devuelve el nuevo valor de timestamp en milisegundos (o NaN si la fecha es inválida)." },
      { text: "El nuevo valor de los minutos (0–59)", correct: false, feedback: "❌ No devuelve los minutos; devuelve el nuevo timestamp en milisegundos." },
      { text: "La misma instancia Date", correct: false, feedback: "❌ Muta la instancia Date, pero devuelve el timestamp numérico en ms." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un número (timestamp en ms o NaN)." },
    ],
    explanation: "`setMinutes()` muta la instancia `Date` y retorna el nuevo timestamp en milisegundos.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date o crea una copia nueva?",
    question: "¿`Date.prototype.setMinutes()` modifica la instancia original de `Date`?",
    hint: "Sí, muta la instancia Date in place.",
    options: [
      { text: "Sí, muta la instancia Date en su lugar", correct: true, feedback: "✅ setMinutes() modifica la instancia Date directamente según la hora local." },
      { text: "No, devuelve una copia nueva sin modificar la original", correct: false, feedback: "❌ setMinutes() muta la instancia Date original." },
      { text: "Solo si se pasan segundos y milisegundos", correct: false, feedback: "❌ Siempre muta la instancia Date (si es válida)." },
      { text: "Solo en UTC", correct: false, feedback: "❌ Opera según la hora local; para UTC existe setUTCMinutes()." },
    ],
    explanation: "`setMinutes()` es un método mutador de la instancia `Date`.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.setMinutes(15)));",
    question: "⚠️ Caso trampa: ¿qué devuelve `setMinutes(15)` sobre una instancia `Invalid Date`?",
    hint: "NaN.",
    options: [
      { text: "true (devuelve NaN)", correct: true, feedback: "✅ Si la fecha es inválida, setMinutes() devuelve NaN." },
      { text: "false (devuelve un timestamp válido)", correct: false, feedback: "❌ Una fecha inválida sigue inválida y setMinutes() retorna NaN." },
      { text: "Lanza un Error", correct: false, feedback: "❌ No lanza error; devuelve NaN." },
      { text: "Devuelve 15", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Invocar `setMinutes()` sobre una fecha inválida devuelve `NaN`.",
  },
  {
    code: "const d = new Date(2027, 0, 10, 14, 20, 0);\nd.setMinutes(60);\nconsole.log(d.getHours(), d.getMinutes());",
    question: "⚠️ Caso trampa: ¿qué muestran `d.getHours()` y `d.getMinutes()` tras llamar `d.setMinutes(60)`?",
    hint: "60 minutos equivalen a 1 hora completa: avanza de la hora 14 a la 15 y los minutos quedan en 0.",
    options: [
      { text: "15 0", correct: true, feedback: "✅ 60 minutos desbordan a la siguiente hora (hora 15) con minutos en 0." },
      { text: "14 60", correct: false, feedback: "❌ getMinutes() devuelve 0..59; Date normaliza los 60 minutos a la siguiente hora." },
      { text: "14 0", correct: false, feedback: "❌ No permanece en la hora 14; avanza a la hora 15." },
      { text: "NaN NaN", correct: false, feedback: "❌ Es una fecha válida normalizada." },
    ],
    explanation: "Cuando `minutesValue` está fuera de `0..59`, `Date` normaliza y ajusta la hora en consecuencia.",
  },
  {
    code: "// ¿Qué parámetros acepta Date.prototype.setMinutes()?",
    question: "¿Qué argumentos acepta `date.setMinutes(minutesValue, secondsValue, msValue)`?",
    hint: "minutesValue (obligatorio), y opcionalmente secondsValue y msValue.",
    options: [
      { text: "minutesValue, y opcionalmente secondsValue y msValue", correct: true, feedback: "✅ setMinutes() acepta minutesValue y opcionalmente segundos y milisegundos." },
      { text: "Solo minutesValue", correct: false, feedback: "❌ También acepta opcionalmente segundos y milisegundos." },
      { text: "hoursValue y minutesValue", correct: false, feedback: "❌ El primer argumento es minutesValue; para la hora se usa setHours()." },
      { text: "minutesValue y zona horaria", correct: false, feedback: "❌ Opera según la hora local." },
    ],
    explanation: "`setMinutes(minutesValue, secondsValue, msValue)` permite fijar los minutos y, opcionalmente, segundos y milisegundos.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.setMinutes()?",
    question: "¿Según qué zona horaria modifica los minutos `Date.prototype.setMinutes()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ setMinutes() modifica los minutos según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para modificar los minutos según UTC existe setUTCMinutes()." },
      { text: "Según UTC+0", correct: false, feedback: "❌ Usa la hora local del entorno de ejecución." },
      { text: "No depende de zona horaria", correct: false, feedback: "❌ Depende de la hora local; para UTC existe setUTCMinutes()." },
    ],
    explanation: "`setMinutes()` opera según la hora local; `setUTCMinutes()` opera según UTC.",
  },
  {
    code: "// ¿Cuál es el método para establecer los minutos según UTC?",
    question: "¿Qué método muta una instancia `Date` estableciendo los minutos según UTC?",
    hint: "Date.prototype.setUTCMinutes().",
    options: [
      { text: "Date.prototype.setUTCMinutes()", correct: true, feedback: "✅ setUTCMinutes() establece los minutos (y opcionalmente seg y ms) según UTC." },
      { text: "Date.prototype.setMinutesUTC()", correct: false, feedback: "❌ El método estándar es setUTCMinutes()." },
      { text: "Date.prototype.getMinutes()", correct: false, feedback: "❌ getMinutes() lee los minutos en hora local; no modifica la fecha." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() es estático y devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.setUTCMinutes()` actualiza los minutos según la hora universal coordinada (UTC).",
  },
  {
    code: "const d = new Date(2027, 4, 23, 19, 10, 45);\nd.setMinutes(30, 0);\nconsole.log(d.getMinutes(), d.getSeconds());",
    question: "¿Qué muestran `d.getMinutes()` y `d.getSeconds()` tras `d.setMinutes(30, 0)`?",
    hint: "Se actualizan minutos a 30 y segundos a 0.",
    options: [
      { text: "30 0", correct: true, feedback: "✅ Actualiza los minutos a 30 y los segundos a 0." },
      { text: "30 45", correct: false, feedback: "❌ Como pasaste secondsValue = 0, los segundos pasan a ser 0." },
      { text: "10 0", correct: false, feedback: "❌ Los minutos pasan a ser 30." },
      { text: "NaN NaN", correct: false, feedback: "❌ Es una fecha válida." },
    ],
    explanation: "`setMinutes(30, 0)` establece los minutos en `30` y los segundos en `0`.",
  },
  {
    code: "const d = new Date(2027, 0, 1);\nconst res = d.setMinutes(50);\nconsole.log(typeof res);",
    question: "¿Qué devuelve `typeof res` donde `res` es el retorno de `d.setMinutes(50)`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ setMinutes() retorna un número (el nuevo timestamp en milisegundos, o NaN)." },
      { text: '"object"', correct: false, feedback: "❌ No devuelve la instancia Date, sino el nuevo timestamp en ms." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number." },
    ],
    explanation: "`Date.prototype.setMinutes()` devuelve un `number` (el nuevo timestamp en ms, o `NaN`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.setMinutes(): mutación en hora local, retorno en ms, desbordes de 60m, parámetros opcionales, NaN y setUTCMinutes()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de desborde, argumentos opcionales, retorno en ms o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: setMinutes() muta los minutos en hora local y devuelve el nuevo timestamp en milisegundos (o NaN si es inválida)." };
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

function DateSetMinutesChallenge() {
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
  setMinutes: {
    emoji: "⏳",
    title: "Date.prototype.setMinutes()",
    desc: "establece los minutos (y opcionalmente seg, ms) en hora local; devuelve el nuevo timestamp en ms",
    color: "#38bdf8",
    code: "const d = new Date();\nconst ms = d.setMinutes(30, 0, 0);",
    role: "Centro de esta página: método mutador de instancia de Date que actualiza los minutos en hora local y devuelve el nuevo timestamp en ms.",
    extremo: "ESCRITURA DE MINUTOS",
    accion: "MUTA MINUTOS LOCAL",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getMinutesComp: {
    emoji: "⏱️",
    title: "getMinutes()",
    desc: "lee los minutos (0–59) según la hora local sin mutar",
    color: "#4ade80",
    code: "const mins = d.getMinutes(); // 0..59",
    role: "Permite leer los minutos resultantes de la instancia Date sin modificarla.",
    extremo: "LECTURA DE MINUTOS",
    accion: "LEE MINUTOS 0–59",
    retorno: "number (0–59 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setUTCMinutesComp: {
    emoji: "🌐",
    title: "setUTCMinutes()",
    desc: "establece los minutos (y opcionalmente seg, ms) según UTC",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setUTCMinutes(30);",
    role: "Alternativa para modificar los minutos según la hora universal coordinada (UTC).",
    extremo: "ZONA UTC",
    accion: "MUTA MINUTOS UTC",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getTimeComp: {
    emoji: "🔢",
    title: "getTime()",
    desc: "devuelve el timestamp en milisegundos desde 1970-01-01T00:00:00 UTC",
    color: "#c084fc",
    code: "const ms = d.getTime(); // igual al retorno de setMinutes",
    role: "Coincide con el valor numérico retornado por setMinutes() tras actualizar los minutos.",
    extremo: "TIMESTAMP UTC",
    accion: "LEE MILISEGUNDOS",
    retorno: "number (ms o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateSetMinutesConceptMap() {
  const [selected, setSelected] = useState("setMinutes");

  const positions = {
    setMinutes: { x: 330, y: 170 },
    getMinutesComp: { x: 40, y: 20 },
    setUTCMinutesComp: { x: 620, y: 20 },
    getTimeComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "smConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-gm", target: "getMinutesComp", sh: "l", th: "b", label: "lee con getMinutes()", color: "#4ade80", animated: true },
    { id: "e-um", target: "setUTCMinutesComp", sh: "r", th: "b", label: "hora local vs UTC", color: "#fbbf24" },
    { id: "e-gt", target: "getTimeComp", sh: "b", th: "t", label: "retorna timestamp ms", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "setMinutes",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "setMinutes" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-setminutes") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-setminutes", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.setMinutes() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateSetMinutesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⏳</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.setMinutes()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>setMinutes()</code> de las instancias de <code>Date</code> establece los minutos (y opcionalmente los segundos y milisegundos) para una fecha dada según la hora local, mutando la instancia y devolviendo el nuevo valor de timestamp en milisegundos (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método mutador de instancia de <code>Date</code> para cambiar los minutos (y opcionalmente segundos y milisegundos) según la hora local, normalizando automáticamente los valores que excedan su rango.
        </p>
        <CodeBlock code={'const fecha = new Date(2027, 4, 23, 10, 5, 0);\nconst nuevoMs = fecha.setMinutes(45);\nconsole.log(fecha.getHours(), fecha.getMinutes(), nuevoMs === fecha.getTime()); // 10 45 true'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Establecer los minutos (y opcionalmente segundos y milisegundos) de una fecha en hora local</li>
          <li>Redondear o alinear marcas de tiempo a minutos exactos (por ejemplo, <code>d.setMinutes(0, 0, 0)</code>)</li>
          <li>Obtener el nuevo timestamp en milisegundos tras modificar los minutos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>minutesValue</code> y, de forma opcional, <code>secondsValue</code> y <code>msValue</code>. Modifica la instancia de <code>Date</code> según la hora local (conservando los componentes no especificados o normalizando si algún valor desborda, como <code>60</code> minutos que avanza a la siguiente hora), y devuelve el nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si es inválida). Si necesitás operar en UTC, usá <code>setUTCMinutes()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>minutesValue</code>, <code>secondsValue?</code>, <code>msValue?</code></p>
            <p className="param-note">
              <code>minutesValue</code> es obligatorio; segundos y milisegundos son opcionales.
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
          Probá <code>.setMinutes()</code> con un valor de minutos, con minutos/segundos/milisegundos, ante un desborde de 60m o en una fecha inválida (<code>NaN</code>).
        </p>
        <DateSetMinutesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateSetMinutesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación en hora local</h3>
        <DateSetMinutesDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Establecer minutos, segundos y milisegundos</h4>
            <CodeBlock code={'const d = new Date(2027, 4, 23, 14, 37, 22);\nd.setMinutes(0, 0, 0);\nconsole.log(d.getMinutes(), d.getSeconds(), d.getMilliseconds()); // 0 0 0'} />
          </div>
          <div className="example-item">
            <h4>2. Cambiar solo los minutos conservando hora y segundos</h4>
            <CodeBlock code={'const d = new Date(2027, 4, 23, 9, 10, 45);\nd.setMinutes(50);\nconsole.log(d.getHours(), d.getMinutes(), d.getSeconds()); // 9 50 45'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: desborde de 60 minutos o fecha inválida (NaN)</h4>
            <CodeBlock code={'const d = new Date(2027, 4, 10, 14, 10);\nd.setMinutes(60);\nconsole.log(d.getHours(), d.getMinutes()); // 15 0\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").setMinutes(15)); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No prever el avance de hora al pasar 60 o más minutos</strong>
              <code>setMinutes(60)</code> normaliza los minutos y avanza a la siguiente hora en hora local.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que devuelve el objeto Date en lugar del timestamp en ms</strong>
              <code>setMinutes()</code> muta la instancia <code>Date</code> y retorna el nuevo timestamp en milisegundos (o <code>NaN</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>setMinutes()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateSetMinutesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Alineación de intervalos:</strong> ajustar minutos, segundos y milisegundos para marcar inicios de bloque horario.</li>
          <li><Briefcase size={14} /> <strong>Ajuste de turnos o recordatorios:</strong> modificar los minutos manteniendo el día y la hora.</li>
          <li><Briefcase size={14} /> <strong>Cálculo de marcas temporales:</strong> obtener el nuevo timestamp en milisegundos tras mutar los minutos.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateSetMinutesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.setMinutes()</code> es como <strong>ajustar el minutero de tu reloj local</strong>: si lo pasás de 59, hace avanzar la aguja de las horas al siguiente número y te devuelve el nuevo valor de tiempo en milisegundos.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setMinutes" target="_blank" rel="noreferrer">
              Date.prototype.setMinutes()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.setminutes)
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