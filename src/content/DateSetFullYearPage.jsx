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
import "./DateSetFullYearPage.css";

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
function SetFullYearFlowNode({ data }) {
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

function SetFullYearConceptNode({ data }) {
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

const nodeTypes = { sfyFlow: SetFullYearFlowNode, sfyConcept: SetFullYearConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const YEAR_CASES = [
  {
    id: "YEAR_ONLY",
    tag: "SOLO AÑO (1 ARG)",
    title: "d.setFullYear(2030)",
    code: "const d = new Date(2027, 0, 1, 12, 0, 0);\nconst ms = d.setFullYear(2030);\n// d ahora tiene año 2030; ms = nuevo timestamp",
    run: () => {
      const d = new Date(2027, 0, 1, 12, 0, 0);
      const ms = d.setFullYear(2030);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Muta la instancia Date en hora local y devuelve el nuevo valor de timestamp en milisegundos (d.getTime()).",
  },
  {
    id: "YEAR_MONTH_DAY",
    tag: "AÑO + MES + DÍA",
    title: "d.setFullYear(2028, 1, 29)",
    code: "const d = new Date(2027, 0, 1);\nconst ms = d.setFullYear(2028, 1, 29);\n// 2028 es bisiesto: mes 1 (feb) + día 29 -> válido",
    run: () => {
      const d = new Date(2027, 0, 1);
      const ms = d.setFullYear(2028, 1, 29);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Si pasás monthValue y dayValue, actualizan el mes (0–11) y el día del mes junto con el año según la hora local.",
  },
  {
    id: "OVERFLOW_FEB29",
    tag: "DESBORDE DE DÍA",
    title: "d.setFullYear(2027, 1, 29)",
    code: "const d = new Date(2028, 1, 29);\nconst ms = d.setFullYear(2027, 1, 29);\n// 2027 no es bisiesto: desborda a marzo (getMonth() === 2, getDate() === 1)",
    run: () => {
      const d = new Date(2028, 1, 29);
      const ms = d.setFullYear(2027, 1, 29);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Caso trampa: si el día excede los días del mes en ese año (ej. 29 de feb en 2027), Date normaliza y avanza al mes siguiente.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("invalida").setFullYear(2027)',
    code: 'const d = new Date("invalida");\nconst ms = d.setFullYear(2027); // NaN',
    run: () => {
      const d = new Date("invalida");
      const ms = d.setFullYear(2027);
      return { ms, year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
    },
    note: "Si la instancia de Date es inválida (Invalid Date), setFullYear() devuelve NaN y la fecha sigue inválida.",
  },
];

function DateSetFullYearSimulator() {
  const [selectedId, setSelectedId] = useState("YEAR_ONLY");
  const [simResult, setSimResult] = useState(() => YEAR_CASES[0].run());

  const current = YEAR_CASES.find((c) => c.id === selectedId) || YEAR_CASES[0];

  const pickCase = (id) => {
    const found = YEAR_CASES.find((c) => c.id === id) || YEAR_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("YEAR_ONLY");
  };

  const isNaNResult = Number.isNaN(simResult.ms);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {YEAR_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.setFullYear()</code>:
          </div>

          <div className="dsfy-cases-grid">
            {YEAR_CASES.map((c) => {
              const preview = c.run();
              const bad = Number.isNaN(preview.ms);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dsfy-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dsfy-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "MUTA"}</span>
                  </div>
                  <div className="dsfy-case-key">{c.title}</div>
                  <div className="dsfy-case-val">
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

          <div className="dsfy-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.setFullYear()</div>
          <div className="pop-return-value">{String(simResult.ms)}</div>
          <div className="pop-return-type">
            Muta la instancia <code>Date</code> según la hora local y devuelve el nuevo <code>timestamp</code> en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si es inválida).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .setFullYear()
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
          <span className="state-value" style={{ fontSize: 10 }}>(y, m?, d?)</span>
          <span className="state-desc">Mes 0–11, día 1–31.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dsfy-nan" : "dsfy-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : `${simResult.year}`}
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
  { tag: "paso 1 · tener una instancia Date mutable", line: "const fecha = new Date(2027, 0, 15, 10, 30, 0);" },
  { tag: "paso 2 · invocar setFullYear(year, month?, day?)", line: "const nuevoMs = fecha.setFullYear(2029, 4, 23);" },
  { tag: "paso 3 · mutación en hora local y normalización", line: "// Actualiza el año (y mes/día si se pasaron) según la hora local" },
  { tag: "paso 4 · retorna el nuevo timestamp en ms", line: "// nuevoMs === fecha.getTime() (o NaN si la fecha es inválida)" },
];

function DateSetFullYearExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sf1", "sf2", "sf3", "sf4"];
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
      id: "sf1", type: "sfyFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante actual", color: "#38bdf8", state: stateOf("sf1") },
    },
    {
      id: "sf2", type: "sfyFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · MUTACIÓN LOCAL", title: "setFullYear(y, m?, d?)", desc: "Cambia año (y mes/día opcionales)", color: "#fbbf24", state: stateOf("sf2") },
    },
    {
      id: "sf3", type: "sfyFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO EN MS", title: "Nuevo timestamp", desc: "Devuelve ms desde 1970-01-01 UTC", color: "#4ade80", state: stateOf("sf3") },
    },
    {
      id: "sf4", type: "sfyFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "setUTCFullYear()", desc: "Si querés mutar según UTC", color: "#c084fc", state: stateOf("sf4") },
    },
  ];

  const edges = [
    ["sf1", "sf2", "invoca .setFullYear()"],
    ["sf2", "sf3", "muta y retorna ms"],
    ["sf3", "sf4", "o UTC con setUTCFullYear()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.setFullYear()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo muta la fecha setFullYear()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · setFullYear() muta la instancia Date en hora local y devuelve el nuevo timestamp en ms (o NaN)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN EN HORA LOCAL
   ══════════════════════════════════════════════ */
function DateSetFullYearDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Mutando fecha…" : "Simular date.setFullYear(2028)"}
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
                {done ? "Año actualizado (hora local)" : "Año anterior (hora local)"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.setFullYear()</span>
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.setFullYear(2028) para ver la mutación y el retorno."}
        {phase === "running" && "⚙️ Actualizando el año en hora local y recalculando milisegundos…"}
        {phase === "done" && "✅ Mutado: la instancia Date cambió su año en hora local y setFullYear() devolvió el nuevo timestamp en ms."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2027, 0, 10);\nconst ret = d.setFullYear(2030);\nconsole.log(d.getFullYear(), ret === d.getTime());",
    question: "¿Qué muestra `console.log` luego de ejecutar `d.setFullYear(2030)`?",
    hint: "setFullYear() muta d (año 2030) y devuelve el nuevo timestamp en milisegundos (igual a d.getTime()).",
    options: [
      { text: "2030 true", correct: true, feedback: "✅ d ahora tiene año 2030 y setFullYear() retorna el nuevo timestamp en ms, coincidiendo con d.getTime()." },
      { text: "2030 false", correct: false, feedback: "❌ setFullYear() devuelve el nuevo valor de timestamp en ms, que coincide con d.getTime()." },
      { text: "2027 true", correct: false, feedback: "❌ setFullYear() muta la instancia Date en lugar de dejarla intacta." },
      { text: "NaN false", correct: false, feedback: "❌ 2030 es un año válido para una fecha válida." },
    ],
    explanation: "`setFullYear()` modifica la instancia `Date` en su lugar y devuelve el nuevo timestamp en milisegundos.",
  },
  {
    code: "// ¿Qué devuelve Date.prototype.setFullYear()?",
    question: "¿Cuál es el valor de retorno de `date.setFullYear(year)`?",
    hint: "El nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o NaN si es inválida).",
    options: [
      { text: "El nuevo timestamp en milisegundos desde 1970-01-01T00:00:00 UTC (o NaN)", correct: true, feedback: "✅ setFullYear() devuelve el nuevo valor de timestamp en milisegundos (o NaN si la fecha es inválida)." },
      { text: "El nuevo año como número (ej. 2030)", correct: false, feedback: "❌ No devuelve el año; devuelve el nuevo timestamp en milisegundos." },
      { text: "La misma instancia Date", correct: false, feedback: "❌ Muta la instancia Date, pero devuelve el timestamp numérico en ms." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un número (timestamp en ms o NaN)." },
    ],
    explanation: "A diferencia de métodos encadenables que retornan `this`, `setFullYear()` retorna el nuevo timestamp en milisegundos.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date o crea una copia nueva?",
    question: "¿`Date.prototype.setFullYear()` modifica la instancia original de `Date`?",
    hint: "Sí, es un método mutador de la instancia Date.",
    options: [
      { text: "Sí, muta la instancia Date en su lugar", correct: true, feedback: "✅ setFullYear() modifica la instancia Date directamente según la hora local." },
      { text: "No, siempre devuelve una nueva instancia Date sin tocar la original", correct: false, feedback: "❌ setFullYear() muta la instancia Date original." },
      { text: "Solo si se pasa el mes y el día", correct: false, feedback: "❌ Siempre muta la instancia Date (si es válida)." },
      { text: "Solo en modo estricto", correct: false, feedback: "❌ Muta la instancia Date en cualquier modo." },
    ],
    explanation: "`setFullYear()` muta la instancia `Date` en hora local.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.setFullYear(2027)));",
    question: "⚠️ Caso trampa: ¿qué devuelve `setFullYear(2027)` sobre una instancia `Invalid Date`?",
    hint: "NaN.",
    options: [
      { text: "true (devuelve NaN)", correct: true, feedback: "✅ Si la fecha es inválida, setFullYear() devuelve NaN." },
      { text: "false (devuelve un timestamp válido)", correct: false, feedback: "❌ Una fecha inválida permanece inválida y setFullYear() retorna NaN." },
      { text: "Lanza un TypeError", correct: false, feedback: "❌ No lanza error; devuelve NaN." },
      { text: "Devuelve 2027", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Invocar `setFullYear()` sobre una fecha inválida retorna `NaN`.",
  },
  {
    code: "// ¿Qué argumentos acepta Date.prototype.setFullYear()?",
    question: "¿Qué parámetros acepta `date.setFullYear(yearValue, monthValue, dayValue)`?",
    hint: "yearValue obligatorio; monthValue (0–11) y dayValue (1–31) opcionales.",
    options: [
      { text: "yearValue (obligatorio), y opcionalmente monthValue (0–11) y dayValue (1–31)", correct: true, feedback: "✅ setFullYear() acepta yearValue y opcionalmente monthValue y dayValue." },
      { text: "Solo yearValue", correct: false, feedback: "❌ También acepta opcionalmente monthValue y dayValue." },
      { text: "yearValue, monthValue (1–12) y dayValue", correct: false, feedback: "❌ monthValue es basado en cero (0–11), igual que en Date." },
      { text: "yearValue y zona horaria", correct: false, feedback: "❌ Opera según la hora local." },
    ],
    explanation: "`setFullYear(yearValue, monthValue, dayValue)` permite fijar el año y, opcionalmente, el mes (`0`–`11`) y el día (`1`–`31`).",
  },
  {
    code: "const d = new Date(2028, 1, 29);\nd.setFullYear(2027, 1, 29);\nconsole.log(d.getMonth(), d.getDate());",
    question: "⚠️ Caso trampa: 2027 no es bisiesto. ¿Qué muestran `d.getMonth()` y `d.getDate()`?",
    hint: "Febrero de 2027 tiene 28 días; el día 29 desborda al 1 de marzo (mes 2, día 1).",
    options: [
      { text: "2 1", correct: true, feedback: "✅ Al no existir el 29 de febrero de 2027, el día desborda al 1 de marzo (getMonth() === 2, getDate() === 1)." },
      { text: "1 29", correct: false, feedback: "❌ 2027 no es bisiesto; el día 29 se normaliza al mes siguiente." },
      { text: "1 28", correct: false, feedback: "❌ Date normaliza el desborde hacia adelante (1 de marzo), no retrocede a 28 de febrero." },
      { text: "NaN NaN", correct: false, feedback: "❌ Es una fecha válida normalizada." },
    ],
    explanation: "Cuando un valor excede su rango normal (como el día 29 en febrero de un año no bisiesto), `Date` ajusta el mes y el día en consecuencia.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.setFullYear()?",
    question: "¿Según qué zona horaria modifica la fecha `Date.prototype.setFullYear()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ setFullYear() modifica el año (y mes/día opcionales) según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para modificar según UTC existe setUTCFullYear()." },
      { text: "Según la zona horaria del servidor", correct: false, feedback: "❌ Usa la hora local del entorno de ejecución." },
      { text: "No depende de zona horaria", correct: false, feedback: "❌ Depende de la hora local; para UTC se usa setUTCFullYear()." },
    ],
    explanation: "`setFullYear()` opera según la hora local; `setUTCFullYear()` opera según UTC.",
  },
  {
    code: "// ¿Cuál es el método para establecer el año según UTC?",
    question: "¿Qué método muta una instancia `Date` estableciendo el año según UTC?",
    hint: "Date.prototype.setUTCFullYear().",
    options: [
      { text: "Date.prototype.setUTCFullYear()", correct: true, feedback: "✅ setUTCFullYear() establece el año (y opcionalmente mes y día) según UTC." },
      { text: "Date.prototype.setFullYearUTC()", correct: false, feedback: "❌ El método estándar es setUTCFullYear()." },
      { text: "Date.prototype.getFullYear()", correct: false, feedback: "❌ getFullYear() lee el año en hora local; no modifica la fecha." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() es estático y devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.setUTCFullYear()` actualiza la fecha según UTC.",
  },
  {
    code: "const d = new Date(2026, 4, 23, 16, 20, 45);\nd.setFullYear(2027);\nconsole.log(d.getHours(), d.getMinutes(), d.getSeconds());",
    question: "¿Qué ocurre con las horas, minutos y segundos al llamar `d.setFullYear(2027)` con un solo argumento?",
    hint: "Se conservan las horas, minutos y segundos existentes (16, 20, 45).",
    options: [
      { text: "16 20 45", correct: true, feedback: "✅ setFullYear(2027) solo cambia el año y conserva la hora, minutos y segundos." },
      { text: "0 0 0", correct: false, feedback: "❌ No reinicia la hora a medianoche." },
      { text: "Se borran", correct: false, feedback: "❌ La instancia Date conserva sus componentes horarios." },
      { text: "NaN NaN NaN", correct: false, feedback: "❌ Sigue siendo una fecha válida." },
    ],
    explanation: "`setFullYear(yearValue)` actualiza el año manteniendo el resto de los componentes de la fecha.",
  },
  {
    code: "const d = new Date(2027, 0, 1);\nconst res = d.setFullYear(2028);\nconsole.log(typeof res);",
    question: "¿Qué devuelve `typeof res` donde `res` es el retorno de `d.setFullYear(2028)`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ setFullYear() retorna un número (el nuevo timestamp en milisegundos, o NaN)." },
      { text: '"object"', correct: false, feedback: "❌ No retorna el objeto Date, sino un número (timestamp en ms)." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un number." },
      { text: '"string"', correct: false, feedback: "❌ Retorna un number." },
    ],
    explanation: "`Date.prototype.setFullYear()` devuelve un `number` (el nuevo timestamp en ms, o `NaN`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.setFullYear(): mutación en hora local, retorno en ms, desbordes de calendario, NaN y setUTCFullYear()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de retorno en ms, desborde de días o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: setFullYear() muta la fecha en hora local y devuelve el nuevo timestamp en milisegundos (o NaN si es inválida)." };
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

function DateSetFullYearChallenge() {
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
  setFullYear: {
    emoji: "🛠️",
    title: "Date.prototype.setFullYear()",
    desc: "establece el año completo (y opcionalmente mes y día) en hora local; devuelve el nuevo timestamp en ms",
    color: "#38bdf8",
    code: "const d = new Date();\nconst ms = d.setFullYear(2028);",
    role: "Centro de esta página: método mutador de instancia de Date que actualiza el año en hora local y devuelve el nuevo timestamp en ms.",
    extremo: "ESCRITURA DE AÑO",
    accion: "MUTA AÑO (Y MES/DÍA)",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getFullYearComp: {
    emoji: "📆",
    title: "getFullYear()",
    desc: "lee el año de cuatro dígitos según la hora local sin mutar",
    color: "#4ade80",
    code: "const anio = d.getFullYear(); // ej. 2028",
    role: "Permite leer el año resultante de la instancia Date sin modificarla.",
    extremo: "LECTURA DE AÑO",
    accion: "LEE AÑO LOCAL",
    retorno: "number (año o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setUTCFullYearComp: {
    emoji: "🌐",
    title: "setUTCFullYear()",
    desc: "establece el año completo (y opcionalmente mes y día) según UTC",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setUTCFullYear(2028);",
    role: "Alternativa para modificar el año según la hora universal coordinada (UTC).",
    extremo: "ZONA UTC",
    accion: "MUTA AÑO UTC",
    retorno: "number (timestamp ms o NaN)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getTimeComp: {
    emoji: "🔢",
    title: "getTime()",
    desc: "devuelve el timestamp en milisegundos desde 1970-01-01T00:00:00 UTC",
    color: "#c084fc",
    code: "const ms = d.getTime(); // igual al retorno de setFullYear",
    role: "Coincide con el valor numérico devuelto por setFullYear() tras actualizar la fecha.",
    extremo: "TIMESTAMP UTC",
    accion: "LEE MILISEGUNDOS",
    retorno: "number (ms o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateSetFullYearConceptMap() {
  const [selected, setSelected] = useState("setFullYear");

  const positions = {
    setFullYear: { x: 330, y: 170 },
    getFullYearComp: { x: 40, y: 20 },
    setUTCFullYearComp: { x: 620, y: 20 },
    getTimeComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "sfyConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-gf", target: "getFullYearComp", sh: "l", th: "b", label: "lee con getFullYear()", color: "#4ade80", animated: true },
    { id: "e-uf", target: "setUTCFullYearComp", sh: "r", th: "b", label: "hora local vs UTC", color: "#fbbf24" },
    { id: "e-gt", target: "getTimeComp", sh: "b", th: "t", label: "retorna timestamp ms", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "setFullYear",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "setFullYear" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-setfullyear") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-setfullyear", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.setFullYear() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateSetFullYearPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🛠️</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.setFullYear()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>setFullYear()</code> de las instancias de <code>Date</code> cambia el año completo (y opcionalmente el mes y el día del mes) para una fecha dada según la hora local, mutando la instancia y devolviendo el nuevo valor de timestamp en milisegundos (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método mutador de instancia de <code>Date</code> para actualizar el año (con cuatro dígitos o el valor indicado) según la hora local, pudiendo especificar también <code>monthValue</code> (0–11) y <code>dayValue</code> (1–31).
        </p>
        <CodeBlock code={'const fecha = new Date(2027, 0, 1);\nconst nuevoMs = fecha.setFullYear(2028);\nconsole.log(fecha.getFullYear(), nuevoMs === fecha.getTime()); // 2028 true'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Actualizar el año de una instancia <code>Date</code> existente según la hora local</li>
          <li>Ajustar año, mes y día de una vez pasando <code>(yearValue, monthValue, dayValue)</code></li>
          <li>Recalcular el timestamp en milisegundos tras mover la fecha a otro año</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>yearValue</code> y, de forma opcional, <code>monthValue</code> (0–11) y <code>dayValue</code> (1–31). Modifica la instancia de <code>Date</code> según la hora local, normalizando valores fuera de rango (por ejemplo, si el día excede los días del mes), y devuelve el nuevo timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si la instancia es inválida). Si necesitás operar en UTC, usá <code>setUTCFullYear()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>yearValue</code>, <code>monthValue?</code>, <code>dayValue?</code></p>
            <p className="param-note">
              <code>yearValue</code> es el año; <code>monthValue</code> (0–11) y <code>dayValue</code> (1–31) son opcionales.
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
          Probá <code>.setFullYear()</code> con un argumento, con año/mes/día, ante un desborde de día o en una fecha inválida (<code>NaN</code>).
        </p>
        <DateSetFullYearSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateSetFullYearExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación en hora local</h3>
        <DateSetFullYearDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Cambiar solo el año de una fecha existente</h4>
            <CodeBlock code={'const vencimiento = new Date(2027, 4, 23);\nvencimiento.setFullYear(2028);\nconsole.log(vencimiento.getFullYear()); // 2028'} />
          </div>
          <div className="example-item">
            <h4>2. Cambiar año, mes (0–11) y día del mes (1–31)</h4>
            <CodeBlock code={'const d = new Date(2027, 0, 1);\nd.setFullYear(2028, 4, 23); // mes 4 = mayo\nconsole.log(d.getFullYear(), d.getMonth(), d.getDate()); // 2028 4 23'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que devuelva la Date o ignorar el desborde de día</h4>
            <CodeBlock code={'const d = new Date(2028, 1, 29);\nconst ret = d.setFullYear(2027, 1, 29);\n// ret es un número (timestamp en ms), no el objeto Date:\nconsole.log(typeof ret); // "number"\n// 2027 no es bisiesto -> desborda a 1 de marzo (mes 2, día 1):\nconsole.log(d.getMonth(), d.getDate()); // 2 1'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que devuelve el objeto Date en lugar del timestamp en ms</strong>
              <code>setFullYear()</code> muta la instancia <code>Date</code> y devuelve el nuevo valor numérico en milisegundos (igual que <code>getTime()</code>). Si necesitás inmutabilidad, cloná primero con <code>new Date(fecha.getTime())</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No prever el desborde de días al cambiar de año bisiesto a no bisiesto</strong>
              Si la fecha era el 29 de febrero de un año bisiesto y pasás el año a uno no bisiesto, <code>Date</code> ajusta el día al 1 de marzo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>setFullYear()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateSetFullYearChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Proyección de fechas anuales:</strong> mover una fecha de corte o vencimiento a otro año manteniendo la hora.</li>
          <li><Briefcase size={14} /> <strong>Actualización de fecha completa:</strong> ajustar año, mes y día de una instancia <code>Date</code> sin recrearla.</li>
          <li><Briefcase size={14} /> <strong>Cálculo de timestamps:</strong> obtener directamente el nuevo valor en milisegundos tras mutar el año.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateSetFullYearConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.setFullYear()</code> es como <strong>girar el dial del año en un calendario mecánico de escritorio</strong>: cambia el año de esa misma pieza en hora local y te devuelve su nueva lectura de tiempo en milisegundos.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setFullYear" target="_blank" rel="noreferrer">
              Date.prototype.setFullYear()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.setfullyear)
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