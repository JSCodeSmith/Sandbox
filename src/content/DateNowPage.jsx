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
import "./DateNowPage.css";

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
function DateNowFlowNode({ data }) {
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

function DateNowConceptNode({ data }) {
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

const nodeTypes = { dnFlow: DateNowFlowNode, dnConcept: DateNowConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
function DateNowSimulator() {
  const [startMs, setStartMs] = useState(() => Date.now());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [status, setStatus] = useState("IDLE"); // IDLE | MEASURED
  const [logText, setLogText] = useState(
    'Marcá un inicio con "Capturar start = Date.now()" y luego presioná "Medir transcurrido (Date.now() - start)".'
  );

  const captureStart = () => {
    const s = Date.now();
    setStartMs(s);
    setNowMs(s);
    setStatus("IDLE");
    setLogText(`Inicio registrado: start = ${s} ms desde 1970-01-01T00:00:00.000Z.`);
  };

  const measureElapsed = () => {
    const current = Date.now();
    setNowMs(current);
    setStatus("MEASURED");
    const diff = current - startMs;
    setLogText(
      `Transcurrido: Date.now() - start = ${current} - ${startMs} = ${diff} ms (${Math.floor(diff / 1000)} s enteros).`
    );
  };

  const reset = () => {
    const fresh = Date.now();
    setStartMs(fresh);
    setNowMs(fresh);
    setStatus("IDLE");
    setLogText("Simulador restablecido.");
  };

  const elapsedMs = Math.max(0, nowMs - startMs);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  const cards = [
    {
      key: "start",
      tag: "MARCA INICIAL",
      title: "start = Date.now()",
      val: `${startMs} ms`,
    },
    {
      key: "now",
      tag: "LECTURA ACTUAL",
      title: "Date.now()",
      val: `${nowMs} ms`,
    },
    {
      key: "elapsed",
      tag: "DIFERENCIA EN MS",
      title: "Date.now() - start",
      val: `${elapsedMs} ms`,
    },
    {
      key: "seconds",
      tag: "SEGUNDOS ENTEROS",
      title: "Math.floor(ms / 1000)",
      val: `${elapsedSeconds} s`,
    },
  ];

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button className="fe-pill-btn active" onClick={captureStart}>
            1. Capturar start = Date.now()
          </button>
          <button className="fe-pill-btn" onClick={measureElapsed}>
            2. Medir Date.now() - start
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Valores numéricos en milisegundos desde la época (1 de enero de 1970, 00:00:00 UTC):
          </div>

          <div className="dn-metrics-grid">
            {cards.map((c) => (
              <div
                key={c.key}
                className={`dn-metric-card ${status === "MEASURED" && (c.key === "elapsed" || c.key === "seconds") ? "measured" : c.key === "now" ? "active" : ""}`}
              >
                <div className="dn-metric-top">
                  <span>{c.tag}</span>
                  <span>number</span>
                </div>
                <div className="dn-metric-key">{c.title}</div>
                <div className="dn-metric-val">{c.val}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`const start = ${startMs};\nconst elapsed = Date.now() - start; // ${elapsedMs} ms\nconst seconds = Math.floor(elapsed / 1000); // ${elapsedSeconds}`}
            />
          </div>

          <div className="dn-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${status === "MEASURED" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Date.now()</div>
          <div className="pop-return-value">{nowMs}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> con los milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC (sin crear una instancia <code>Date</code>).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={measureElapsed}>
            <Play size={14} /> Medir tiempo transcurrido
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
          <span className="state-value accent" style={{ fontSize: 11 }}>number</span>
          <span className="state-desc">Milisegundos (timestamp).</span>
        </div>
        <div className="state-card">
          <span className="state-label">instancia</span>
          <span className="state-value" style={{ fontSize: 11 }}>Ninguna</span>
          <span className="state-desc">Método estático en Date.</span>
        </div>
        <div className="state-card">
          <span className="state-label">transcurrido</span>
          <span className="state-value">{elapsedMs}</span>
          <span className="state-desc">Milisegundos de diferencia.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={status}
            className={`state-value state-badge ${status === "MEASURED" ? "dn-ok" : "dn-wait"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {status}
          </motion.span>
          <span className="state-desc">Estado de medición.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · registrar timestamp inicial con Date.now()", line: "const start = Date.now(); // milisegundos desde 1970-01-01T00:00:00 UTC" },
  { tag: "paso 2 · ejecutar operación o esperar evento", line: "await ejecutarOperacion();" },
  { tag: "paso 3 · obtener tiempo transcurrido restando", line: "const elapsedMs = Date.now() - start; // diferencia en milisegundos" },
  { tag: "paso 4 · convertir si necesitás segundos enteros", line: "const seconds = Math.floor(elapsedMs / 1000);" },
];

function DateNowExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["dn1", "dn2", "dn3", "dn4"];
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
      id: "dn1", type: "dnFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · MARCA INICIAL", title: "const start = Date.now()", desc: "Lee el timestamp actual en ms", color: "#38bdf8", state: stateOf("dn1") },
    },
    {
      id: "dn2", type: "dnFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EJECUCIÓN", title: "Corre la tarea", desc: "Pasa el tiempo mientras se ejecuta", color: "#fbbf24", state: stateOf("dn2") },
    },
    {
      id: "dn3", type: "dnFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CÁLCULO", title: "Date.now() - start", desc: "Obtiene milisegundos transcurridos", color: "#4ade80", state: stateOf("dn3") },
    },
    {
      id: "dn4", type: "dnFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · CONVERSIÓN", title: "Math.floor(ms / 1000)", desc: "Segundos enteros transcurridos", color: "#c084fc", state: stateOf("dn4") },
    },
  ];

  const edges = [
    ["dn1", "dn2", "guarda inicio"],
    ["dn2", "dn3", "compara al terminar"],
    ["dn3", "dn4", "convierte unidades"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.now()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se mide tiempo con Date.now()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Date.now() retorna los milisegundos desde 1970-01-01T00:00:00 UTC"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE TIMESTAMP
   ══════════════════════════════════════════════ */
function DateNowDiagram() {
  const [phase, setPhase] = useState("idle");
  const [sampleMs, setSampleMs] = useState(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const done = phase === "done";

  const run = () => {
    const val = Date.now();
    setSampleMs(val);
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1000));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
    setSampleMs(null);
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Leyendo…" : "Simular Date.now()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🌐 EPOCH UTC</span>
            <span className="mut-side-title">1970-01-01T00:00:00Z</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>Date.now()</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">ms</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⏱️ TIMESTAMP" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">número</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done && sampleMs !== null ? `${sampleMs} ms` : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Date.now() para ver el valor numérico en milisegundos."}
        {phase === "running" && "⚙️ Calculando milisegundos transcurridos desde la época UTC…"}
        {phase === "done" && "✅ Leído: Date.now() devuelve un número con los milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const ts = Date.now();\nconsole.log(typeof ts);",
    question: "¿Qué devuelve el método estático `Date.now()`?",
    hint: "Devuelve un número que representa los milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC.",
    options: [
      { text: 'Un "number" con los milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC', correct: true, feedback: "✅ Date.now() devuelve un número representando el timestamp en milisegundos desde el 1 de enero de 1970 00:00:00 UTC." },
      { text: 'Un "object" instancia de Date', correct: false, feedback: "❌ Date.now() devuelve un número (timestamp), no un objeto Date." },
      { text: 'Un "string" con la fecha actual', correct: false, feedback: "❌ Devuelve un número, no una cadena." },
      { text: 'Los segundos transcurridos desde medianoche local', correct: false, feedback: "❌ Son milisegundos desde el 1 de enero de 1970 00:00:00 UTC." },
    ],
    explanation: "`Date.now()` devuelve un `number` con los milisegundos transcurridos desde el 1 de enero de 1970 a las 00:00:00 UTC.",
  },
  {
    code: "// ¿Se llama con new Date.now() o directamente como Date.now()?",
    question: "⚠️ Caso trampa: ¿cómo se invoca `Date.now()`?",
    hint: "Es un método estático de Date; se llama como Date.now(), sin new.",
    options: [
      { text: "Como Date.now() (sin new; usar new Date.now() lanza un TypeError porque Date.now no es un constructor)", correct: true, feedback: "✅ Date.now es un método estático, no un constructor; se llama con Date.now()." },
      { text: "Como new Date.now()", correct: false, feedback: "❌ Date.now no es un constructor y no puede invocarse con new." },
      { text: "Como new Date().now()", correct: false, feedback: "❌ now() es un método estático de Date, no de las instancias de Date." },
      { text: "Sin paréntesis: Date.now", correct: false, feedback: "❌ Sin paréntesis accedés a la referencia de la función, no la ejecutás." },
    ],
    explanation: "`Date.now()` es un método estático de `Date` y se invoca directamente como `Date.now()`.",
  },
  {
    code: "const start = Date.now();\n// ... pasa un tiempo ...\nconst elapsed = Date.now() - start;",
    question: "¿Cómo se calcula el tiempo transcurrido en milisegundos entre dos lecturas de `Date.now()`?",
    hint: "Restando la marca inicial a la marca final (Date.now() - start).",
    options: [
      { text: "Restando el valor inicial al valor actual: Date.now() - start", correct: true, feedback: "✅ La resta Date.now() - start entrega los milisegundos transcurridos." },
      { text: "Sumando start + Date.now()", correct: false, feedback: "❌ Sumar dos timestamps desde 1970 no calcula la duración transcurrida." },
      { text: "Llamando a Date.now(start)", correct: false, feedback: "❌ Date.now() no recibe argumentos de inicio." },
      { text: "Dividiendo start / Date.now()", correct: false, feedback: "❌ La diferencia en milisegundos es una resta." },
    ],
    explanation: "Restar el timestamp inicial al timestamp posterior da el tiempo transcurrido en milisegundos.",
  },
  {
    code: "const seconds = Math.floor(Date.now() / 1000);",
    question: "⚠️ Caso trampa: ¿por qué al pasar de milisegundos a segundos enteros se usa `Math.floor(Date.now() / 1000)` en lugar de dividir sin redondear hacia abajo?",
    hint: "Para obtener un número entero de segundos realmente transcurridos y no un decimal.",
    options: [
      { text: "Porque Date.now() está en milisegundos y Math.floor() devuelve un número entero de segundos transcurridos", correct: true, feedback: "✅ Dividir entre 1000 da milisegundos en segundos decimales; Math.floor() obtiene los segundos enteros transcurridos." },
      { text: "Porque Date.now() devuelve microsegundos", correct: false, feedback: "❌ Date.now() devuelve milisegundos." },
      { text: "Porque Math.floor() convierte el número en Date", correct: false, feedback: "❌ Devuelve un número entero." },
      { text: "Porque Date.now() puede ser negativo en 2026", correct: false, feedback: "❌ Para fechas posteriores a 1970-01-01T00:00:00Z es un número positivo." },
    ],
    explanation: "Dividir entre 1000 convierte milisegundos a segundos, y `Math.floor()` devuelve los segundos enteros transcurridos.",
  },
  {
    code: "const ms = Date.now();\nconst fecha = new Date(ms);\nconsole.log(fecha.getTime() === ms);",
    question: "¿Qué relación hay entre `Date.now()` y `new Date().getTime()`?",
    hint: "Ambos representan el mismo instante actual en milisegundos desde la época UTC.",
    options: [
      { text: "Ambos representan el tiempo actual en milisegundos desde el 1 de enero de 1970 00:00:00 UTC, pero Date.now() no crea un objeto Date", correct: true, feedback: "✅ Date.now() devuelve directamente el número en milisegundos sin instanciar un objeto Date." },
      { text: "Date.now() devuelve segundos y getTime() devuelve días", correct: false, feedback: "❌ Ambos trabajan en milisegundos desde 1970-01-01T00:00:00 UTC." },
      { text: "Date.now() siempre devuelve 0", correct: false, feedback: "❌ Devuelve el timestamp actual en milisegundos." },
      { text: "getTime() devuelve un string", correct: false, feedback: "❌ getTime() devuelve un número." },
    ],
    explanation: "`Date.now()` entrega directamente el timestamp numérico actual sin crear un objeto `Date` intermedio.",
  },
  {
    code: "// ¿Qué argumento acepta Date.now()?",
    question: "¿Cuántos argumentos acepta `Date.now()`?",
    hint: "Ninguno (0 argumentos).",
    options: [
      { text: "Ninguno (no toma parámetros)", correct: true, feedback: "✅ Date.now() no toma argumentos." },
      { text: "Una cadena de fecha obligatoria", correct: false, feedback: "❌ Date.now() no recibe argumentos." },
      { text: "Año, mes y día", correct: false, feedback: "❌ Date.now() no recibe argumentos." },
      { text: "Una zona horaria en formato string", correct: false, feedback: "❌ Date.now() no recibe argumentos." },
    ],
    explanation: "`Date.now()` no acepta parámetros.",
  },
  {
    code: "// Precisión temporal en navegadores:\n// Por seguridad y privacidad (ataques de temporización / fingerprinting), la precisión puede verse reducida o redondeada.",
    question: "⚠️ Caso trampa: ¿por qué la precisión de `Date.now()` puede verse reducida o redondeada en algunos navegadores o configuraciones?",
    hint: "Como protección contra ataques de temporización y fingerprinting.",
    options: [
      { text: "Para ofrecer protección contra ataques de temporización (timing attacks) y fingerprinting", correct: true, feedback: "✅ Reducir/redondear la precisión del temporizador ayuda a mitigar ataques de temporización y fingerprinting." },
      { text: "Porque el reloj interno de JavaScript se detiene cada segundo", correct: false, feedback: "❌ El reloj avanza continuamente." },
      { text: "Porque Date.now() solo funciona una vez por sesión", correct: false, feedback: "❌ Puede llamarse tantas veces como sea necesario." },
      { text: "Porque no está soportado en navegadores modernos", correct: false, feedback: "❌ Es una característica bien establecida y ampliamente soportada." },
    ],
    explanation: "La precisión de `Date.now()` puede redondearse o limitarse por configuraciones de privacidad/seguridad frente a ataques de temporización y *fingerprinting*.",
  },
  {
    code: "const t1 = Date.now();\nconst t2 = Date.now();\nconsole.log(t2 >= t1);",
    question: "Si llamás a `Date.now()` en `t1` y luego en `t2` un instante después, ¿qué se cumple habitualmente para `t2 >= t1`?",
    hint: "El tiempo no retrocede en lecturas normales; t2 es mayor o igual que t1.",
    options: [
      { text: "true", correct: true, feedback: "✅ En lecturas sucesivas normales, t2 es mayor o igual que t1." },
      { text: "false siempre", correct: false, feedback: "❌ t2 es mayor o igual que t1." },
      { text: "Lanza un error por llamar dos veces a Date.now()", correct: false, feedback: "❌ Es totalmente válido llamarlo múltiples veces." },
      { text: "Devuelve NaN", correct: false, feedback: "❌ Ambos son números (timestamps)." },
    ],
    explanation: "Una lectura posterior `t2` es mayor o igual (`>=`) que una lectura anterior `t1`.",
  },
  {
    code: "// ¿Qué época de referencia usa Date.now()?",
    question: "¿Desde qué fecha y hora exactas cuenta los milisegundos `Date.now()`?",
    hint: "1 de enero de 1970 a las 00:00:00 UTC.",
    options: [
      { text: "Desde el 1 de enero de 1970 a las 00:00:00 UTC", correct: true, feedback: "✅ La época de referencia es la medianoche al inicio del 1 de enero de 1970, UTC." },
      { text: "Desde el 1 de enero de 2000 a las 00:00:00 UTC", correct: false, feedback: "❌ El origen de tiempo en Date es el 1 de enero de 1970 00:00:00 UTC." },
      { text: "Desde que se abrió la pestaña actual", correct: false, feedback: "❌ Es una época fija global (1970-01-01T00:00:00 UTC)." },
      { text: "Desde el inicio del año en curso", correct: false, feedback: "❌ Cuenta desde el 1 de enero de 1970 00:00:00 UTC." },
    ],
    explanation: "`Date.now()` devuelve los milisegundos transcurridos desde el 1 de enero de 1970 a las 00:00:00 UTC.",
  },
  {
    code: "// ¿Para qué se usa frecuentemente Date.now() en aplicaciones?",
    question: "¿Cuál es uno de los usos más habituales de `Date.now()`?",
    hint: "Medir tiempo transcurrido o registrar marcas de tiempo numéricas.",
    options: [
      { text: "Medir tiempo transcurrido (restando marcas de tiempo) y generar marcas de tiempo numéricas", correct: true, feedback: "✅ Medir tiempo transcurrido y registrar marcas de tiempo numéricas son usos clásicos de Date.now()." },
      { text: "Formatear fechas con nombres de meses en un idioma específico", correct: false, feedback: "❌ Para formato localizado se usan métodos como toLocaleDateString()." },
      { text: "Crear promesas asíncronas", correct: false, feedback: "❌ Date.now() devuelve un número, no una Promise." },
      { text: "Manipular nodos del DOM", correct: false, feedback: "❌ No tiene relación con el DOM." },
    ],
    explanation: "`Date.now()` es ideal para obtener marcas de tiempo numéricas y calcular duraciones en milisegundos.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.now(): retorno numérico en ms, cálculo de tiempo transcurrido, método estático y precisión." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de cálculo de tiempo o sintaxis estática que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá medir tiempos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Date.now() devuelve un número con los milisegundos desde el 1 de enero de 1970 00:00:00 UTC." };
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

function DateNowChallenge() {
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
  nowMethod: {
    emoji: "⏱️",
    title: "Date.now()",
    desc: "método estático que devuelve los milisegundos desde 1970-01-01T00:00:00 UTC",
    color: "#38bdf8",
    code: "const ts = Date.now(); // number en milisegundos",
    role: "Centro de esta página: método estático de Date que retorna el timestamp actual en milisegundos sin instanciar un objeto Date.",
    extremo: "MARCA DE TIEMPO",
    accion: "RETORNA MS ACTUALES",
    retorno: "number",
    muta: "NO",
    costo: "O(1)",
  },
  elapsedTime: {
    emoji: "⏳",
    title: "Tiempo transcurrido",
    desc: "se calcula restando una marca inicial a Date.now() - start",
    color: "#4ade80",
    code: "const start = Date.now();\n// ...\nconst ms = Date.now() - start;",
    role: "Permite medir cuánto tiempo pasó entre dos momentos en milisegundos.",
    extremo: "MEDICIÓN",
    accion: "RESTA TIMESTAMPS",
    retorno: "number (ms)",
    muta: "NO",
    costo: "O(1)",
  },
  newDateFromTs: {
    emoji: "🕒",
    title: "new Date(timestamp)",
    desc: "crea un objeto Date a partir de los milisegundos devueltos por Date.now()",
    color: "#fbbf24",
    code: "const fecha = new Date(Date.now());",
    role: "Convierte el número en milisegundos en una instancia Date con métodos de lectura y formato.",
    extremo: "INSTANCIA DATE",
    accion: "CREA OBJETO DATE",
    retorno: "Date",
    muta: "NO",
    costo: "O(1)",
  },
  precisionNote: {
    emoji: "🛡️",
    title: "Precisión y seguridad",
    desc: "la precisión puede verse reducida o redondeada por configuración del navegador",
    color: "#c084fc",
    code: "// El timestamp es un entero de milisegundos; puede redondearse por privacidad/seguridad",
    role: "Como protección frente a ataques de temporización y fingerprinting, la precisión puede reducirse según la configuración.",
    extremo: "PRIVACIDAD / SEGURIDAD",
    accion: "LIMITA PRECISIÓN",
    retorno: "number (entero ms)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateNowConceptMap() {
  const [selected, setSelected] = useState("nowMethod");

  const positions = {
    nowMethod: { x: 330, y: 170 },
    elapsedTime: { x: 40, y: 20 },
    newDateFromTs: { x: 620, y: 20 },
    precisionNote: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "dnConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-et", target: "elapsedTime", sh: "l", th: "b", label: "mide Date.now() - start", color: "#4ade80", animated: true },
    { id: "e-nd", target: "newDateFromTs", sh: "r", th: "b", label: "pasa a new Date(ms)", color: "#fbbf24" },
    { id: "e-pn", target: "precisionNote", sh: "b", th: "t", label: "precisión y redondeo", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "nowMethod",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "nowMethod" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-now") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-now", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.now() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateNowPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⏱️</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.now()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Date.now()</code> devuelve el número de milisegundos transcurridos desde la época, definida como la medianoche al inicio del 1 de enero de 1970, UTC.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Date</code> que retorna un valor numérico representando la marca de tiempo (<em>timestamp</em>) en milisegundos del momento actual, sin necesidad de instanciar un objeto <code>Date</code>.
        </p>
        <CodeBlock code={'const start = Date.now();\nconst elapsed = Date.now() - start;\nconsole.log(`Transcurrido: ${elapsed} ms`);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener la marca de tiempo actual en milisegundos de forma directa</li>
          <li>Medir el tiempo transcurrido entre dos puntos restando marcas de tiempo</li>
          <li>Registrar marcas temporales numéricas para eventos, cachés o límites de tiempo</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y devuelve un <code>Number</code> que representa el <em>timestamp</em> en milisegundos del tiempo actual desde el 1 de enero de 1970 00:00:00 UTC. Para ofrecer protección frente a ataques de temporización y <em>fingerprinting</em>, la precisión de <code>Date.now()</code> puede reducirse o redondearse según la configuración del navegador.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>Date.now()</code> es un método estático sin parámetros.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Un número que representa el <em>timestamp</em>, en milisegundos, de la hora actual desde el 1 de enero de 1970 00:00:00 UTC.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Capturá un inicio con <code>start = Date.now()</code> y calculá los milisegundos transcurridos con <code>Date.now() - start</code>.
        </p>
        <DateNowSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateNowExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de medición con Date.now()</h3>
        <DateNowDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Medir tiempo transcurrido en milisegundos y segundos enteros</h4>
            <CodeBlock code={'const start = Date.now();\n// operación...\nconst ms = Date.now() - start;\nconst seconds = Math.floor(ms / 1000);'} />
          </div>
          <div className="example-item">
            <h4>2. Crear una instancia Date a partir del timestamp actual</h4>
            <CodeBlock code={'const ahora = new Date(Date.now());\nconsole.log(ahora.toISOString());'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: intentar llamarlo con new Date.now()</h4>
            <CodeBlock code={'// Date.now es un método estático, no un constructor:\n// Llamar a new Date.now() lanza un TypeError.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Invocar new Date.now() como constructor</strong>
              <code>Date.now</code> es un método estático en <code>Date</code>, no un constructor; usalo como <code>Date.now()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que el retorno está en milisegundos (no en segundos)</strong>
              Para segundos enteros transcurridos, dividí entre <code>1000</code> y aplicá <code>Math.floor()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir precisión ilimitada en todos los entornos</strong>
              Por protección contra ataques de temporización y <em>fingerprinting</em>, la precisión puede reducirse según la configuración del navegador.
            </div>
          </div>
        </div>

        <DateNowChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Medición de duración:</strong> calcular milisegundos transcurridos entre el inicio y el fin de una tarea.</li>
          <li><Briefcase size={14} /> <strong>Expiración y enfriamiento (cooldowns):</strong> comparar el <em>timestamp</em> actual con un límite guardado.</li>
          <li><Briefcase size={14} /> <strong>Marcas de tiempo compactas:</strong> almacenar el tiempo como un número entero en milisegundos desde 1970-01-01T00:00:00 UTC.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateNowConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Date.now()</code> es como <strong>mirar el cronómetro maestro en milisegundos desde el inicio de la era UTC (1970)</strong>: te da un número directo al instante sin tener que armar un calendario completo, ideal para anotar un inicio y restarlo después.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now" target="_blank" rel="noreferrer">
              Date.now()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.now)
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