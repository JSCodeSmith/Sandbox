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
import "./TimerSetIntervalPage.css";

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
function IntervalFlowNode({ data }) {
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

function IntervalConceptNode({ data }) {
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

const nodeTypes = { intervalFlow: IntervalFlowNode, intervalConcept: IntervalConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
function TimerSetIntervalSimulator() {
  const [delayMs, setDelayMs] = useState(700);
  const [running, setRunning] = useState(false);
  const [ticks, setTicks] = useState(0);
  const [intervalId, setIntervalId] = useState(null);
  const [logText, setLogText] = useState(
    'Presioná Iniciar setInterval() para ver cómo repite el callback cada intervalo y Detener (clearInterval) para frenarlo.'
  );
  const idRef = useRef(null);

  const stopNative = () => {
    if (idRef.current !== null) {
      clearInterval(idRef.current);
      idRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopNative();
  }, []);

  const startInterval = () => {
    stopNative();
    setTicks(0);
    setRunning(true);
    const id = window.setInterval(() => {
      setTicks((prev) => {
        const nextTick = prev + 1;
        setLogText(`Tick #${nextTick} ejecutado (intervalo de ~${delayMs} ms). Sigue activo hasta llamar a clearInterval(${id}).`);
        return nextTick;
      });
    }, delayMs);
    idRef.current = id;
    setIntervalId(id);
    setLogText(`Intervalo iniciado (ID #${id}) cada ${delayMs} ms.`);
  };

  const stopInterval = () => {
    if (idRef.current === null) {
      setLogText("No hay un intervalo activo en este momento.");
      return;
    }
    const id = idRef.current;
    stopNative();
    setRunning(false);
    setLogText(`clearInterval(${id}) detuvo las repeticiones tras ${ticks} ejecución(es).`);
  };

  const resetAll = () => {
    stopNative();
    setRunning(false);
    setTicks(0);
    setIntervalId(null);
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {[400, 700, 1200].map((ms) => (
            <button
              key={ms}
              className={`fe-pill-btn ${delayMs === ms ? "active" : ""}`}
              onClick={() => setDelayMs(ms)}
              disabled={running}
            >
              {ms} ms
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>const id = setInterval(fn, {delayMs}, &quot;tick&quot;)</code>
          </div>

          <div className="si-eval-card">
            <div className="si-value-display">
              <span className="si-value-raw">ejecuciones: {ticks}</span>
              <span className="si-value-type">
                intervalo: {delayMs} ms · ID: {intervalId !== null ? intervalId : "—"}
              </span>
            </div>
            <div className={`state-value state-badge ${running ? "si-running" : "si-stopped"}`}>
              {running ? "🔁 ACTIVO" : "⏸️ DETENIDO"}
            </div>
          </div>

          <div className="si-checks-row">
            <div className={`si-check-pill ${running ? "pass" : "warn"}`}>
              <span className="si-check-label">1. Frecuencia</span>
              <span className="si-check-val">Periódica</span>
            </div>
            <div className="si-check-pill info">
              <span className="si-check-label">2. Cadencia</span>
              <span className="si-check-val">~{delayMs} ms</span>
            </div>
            <div className="si-check-pill pass">
              <span className="si-check-label">3. Detención</span>
              <span className="si-check-val">clearInterval()</span>
            </div>
          </div>

          <div className="si-controls-bar">
            <label className="muted" htmlFor="si-delay-select">Intervalo:</label>
            <select
              id="si-delay-select"
              className="si-select"
              value={delayMs}
              onChange={(e) => setDelayMs(Number(e.target.value))}
              disabled={running}
            >
              <option value={400}>400 ms</option>
              <option value={700}>700 ms</option>
              <option value={1200}>1200 ms</option>
            </select>

            <button className="sim-btn-primary" onClick={startInterval} disabled={running}>
              <Play size={14} /> Iniciar setInterval()
            </button>
            <button className="sim-btn-ghost" onClick={stopInterval} disabled={!running}>
              <X size={14} /> clearInterval()
            </button>
            <button className="sim-btn-ghost" onClick={resetAll}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="si-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${ticks > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Repeticiones acumuladas</div>
          <div className="pop-return-value">{ticks} {ticks === 1 ? "ejecución" : "ejecuciones"}</div>
          <div className="pop-return-type">
            A diferencia de <code>setTimeout()</code>, <code>setInterval()</code> vuelve a programar el callback en cada intervalo hasta que se cancela con <code>clearInterval(id)</code>.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(running)}
            className={`state-value ${running ? "si-running" : "si-stopped"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 13 }}
          >
            {running ? "ACTIVO" : "PAUSA"}
          </motion.span>
          <span className="state-desc">Estado del intervalo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">ticks</span>
          <span className="state-value">{ticks}</span>
          <span className="state-desc">Veces que corrió fn.</span>
        </div>
        <div className="state-card">
          <span className="state-label">cadencia</span>
          <span className="state-value" style={{ fontSize: 14 }}>{delayMs} ms</span>
          <span className="state-desc">Retardo mínimo por ciclo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">frenar</span>
          <span className="state-value" style={{ fontSize: 11 }}>clearInterval</span>
          <span className="state-desc">Detiene el ciclo por ID.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · registrar intervalo y guardar ID", line: "const id = setInterval(callback, delay, ...args); // devuelve ID" },
  { tag: "paso 2 · esperar el intervalo mínimo en ms", line: "// espera al menos `delay` ms antes de encolar el callback" },
  { tag: "paso 3 · ejecutar callback y repetir ciclo", line: "// invoca callback(...args) cuando el stack está libre y vuelve a esperar" },
  { tag: "paso 4 · detener con clearInterval(id)", line: "clearInterval(id); // frena futuras repeticiones del intervalo" },
];

function TimerSetIntervalExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["i1", "i2", "i3", "i4"];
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
      id: "i1", type: "intervalFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INICIAR", title: "setInterval(fn, ms, ...args)", desc: "Retorna el identificador del intervalo", color: "#38bdf8", state: stateOf("i1") },
    },
    {
      id: "i2", type: "intervalFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ESPERA", title: "Cumplir intervalo mínimo", desc: "Espera al menos `ms` milisegundos", color: "#fbbf24", state: stateOf("i2") },
    },
    {
      id: "i3", type: "intervalFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · REPETIR", title: "Ejecutar callback y re-ciclar", desc: "Corre cuando el stack está libre y repite", color: "#c084fc", state: stateOf("i3") },
    },
    {
      id: "i4", type: "intervalFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · DETENER", title: "clearInterval(id)", desc: "Cancela las repeticiones pendientes", color: "#4ade80", state: stateOf("i4") },
    },
  ];

  const edges = [
    ["i1", "i2", "ID creado"],
    ["i2", "i3", "turno en event loop"],
    ["i3", "i4", "hasta clearInterval()"],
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
          <div className="exec-code-header">🖥️ Lógica interna de setInterval()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el ciclo repetitivo de setInterval()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · repite el callback en intervalos hasta llamar a clearInterval()"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE REPETICIÓN PERIÓDICA
   ══════════════════════════════════════════════ */
function TimerSetIntervalDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Ciclando…" : "Simular setInterval(fn, 1000)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔁 PROGRAMADO</span>
            <span className="mut-side-title">cada ~1000 ms</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>fn() en ciclo periódico</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">cada intervalo</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔔 TICKS REPETIDOS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">tick 1 → tick 2 → …</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">patrón</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? "Se repite hasta clearInterval()" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular setInterval(fn, 1000) para ver la ejecución periódica."}
        {phase === "running" && "⚙️ Esperando cada intervalo y encolando fn() en el event loop…"}
        {phase === "done" && "✅ A diferencia de setTimeout(), setInterval() sigue repitiendo el callback hasta que se llama a clearInterval(id)."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const id = setInterval(() => console.log('Tick'), 1000);",
    question: "¿En qué se diferencia `setInterval()` de `setTimeout()` en su ejecución?",
    hint: "setTimeout ejecuta una sola vez; setInterval repite periódicamente.",
    options: [
      { text: "setInterval() ejecuta repetidamente en intervalos hasta detenerse; setTimeout() corre una sola vez", correct: true, feedback: "✅ setInterval() repite el callback de forma periódica hasta que se llama a clearInterval()." },
      { text: "setInterval() bloquea el hilo principal y setTimeout() no", correct: false, feedback: "❌ Ninguno bloquea el hilo principal; ambos trabajan con el event loop." },
      { text: "setInterval() mide el tiempo en segundos y setTimeout() en milisegundos", correct: false, feedback: "❌ Ambos usan milisegundos." },
      { text: "No tienen diferencia", correct: false, feedback: "❌ setInterval() es repetitivo y setTimeout() es de una sola ejecución." },
    ],
    explanation: "`setInterval()` programa ejecuciones repetitivas cada cierto retardo; `setTimeout()` ejecuta una sola vez.",
  },
  {
    code: "const id = setInterval(() => {}, 500);\nclearInterval(id);",
    question: "¿Qué función detiene un intervalo creado con `setInterval()`?",
    hint: "Se usa clearInterval() pasándole el ID retornado por setInterval().",
    options: [
      { text: "clearInterval(id)", correct: true, feedback: "✅ clearInterval(id) detiene las futuras repeticiones del intervalo." },
      { text: "clearTimeout(id) es la única función que existe", correct: false, feedback: "❌ Para intervalos corresponde clearInterval(id)." },
      { text: "stopTimeout(id)", correct: false, feedback: "❌ Esa función no existe." },
      { text: "break", correct: false, feedback: "❌ break es para bucles/switch, no detiene un intervalo." },
    ],
    explanation: "Guardá el ID de `setInterval()` y llamá a `clearInterval(id)` para detenerlo.",
  },
  {
    code: 'setInterval((msg, n) => {\n  console.log(msg, n);\n}, 500, "Hola", 3);',
    question: "¿Qué argumentos recibe el callback en cada ejecución de este `setInterval`?",
    hint: "Los argumentos posteriores al delay se pasan al callback en cada llamada.",
    options: [
      { text: '"Hola" y 3', correct: true, feedback: "✅ setInterval(fn, delay, arg1, arg2) pasa arg1 y arg2 al callback en cada repetición." },
      { text: "500 y undefined", correct: false, feedback: "❌ 500 es el intervalo en ms; los siguientes son argumentos para el callback." },
      { text: "Solo en la primera vuelta y luego undefined", correct: false, feedback: "❌ Se pasan los argumentos configurados en cada invocación." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Pasar argumentos extra después del delay es válido." },
    ],
    explanation: "Los parámetros extra después del intervalo se entregan a `callback` cada vez que se ejecuta.",
  },
  {
    code: "// Si el callback de setInterval(fn, 100) tarda 250 ms en ejecutarse cada vez:",
    question: "⚠️ Caso trampa: ¿qué ocurre si la tarea del callback tarda más que el intervalo configurado?",
    hint: "Los callbacks no se solapan si el hilo está ocupado; el event loop encola según disponibilidad y el retardo es mínimo.",
    options: [
      { text: "El intervalo es un mínimo y el event loop no ejecuta callbacks solapados en el mismo hilo; las ejecuciones pueden encadenarse sin pausa larga", correct: true, feedback: "✅ El intervalo es mínimo y el hilo único no corre dos callbacks simultáneos; si el callback tarda más que el delay, el siguiente espera su turno." },
      { text: "Abre múltiples hilos paralelos automáticamente", correct: false, feedback: "❌ JavaScript ejecuta el código en su hilo principal/event loop, no crea hilos paralelos por cada intervalo." },
      { text: "Cancela automáticamente el intervalo tras la primera vez", correct: false, feedback: "❌ No se cancela solo por tardar más." },
      { text: "Detiene el navegador", correct: false, feedback: "❌ Espera su turno en el event loop." },
    ],
    explanation: "El intervalo indica un tiempo **mínimo**; si una ejecución demora, el siguiente turno espera a que el call stack quede libre.",
  },
  {
    code: "let count = 0;\nconst id = setInterval(() => {\n  count++;\n  if (count === 3) clearInterval(id);\n}, 200);",
    question: "¿Cuántas veces se incrementará `count` antes de detenerse con `clearInterval(id)`?",
    hint: "Se detiene cuando count alcanza 3.",
    options: [
      { text: "3 veces", correct: true, feedback: "✅ Cuando count llega a 3, se llama a clearInterval(id) y no hay más incrementos." },
      { text: "Infinitas veces", correct: false, feedback: "❌ Al llegar a 3 se invoca clearInterval(id)." },
      { text: "1 vez", correct: false, feedback: "❌ Corre hasta que count vale 3." },
      { text: "0 veces", correct: false, feedback: "❌ Se ejecuta hasta alcanzar count === 3." },
    ],
    explanation: "El callback corre tres veces (`1`, `2`, `3`) y en la tercera llama a `clearInterval(id)`.",
  },
  {
    code: "setInterval(() => console.log('Sin guardar ID'), 1000);",
    question: "⚠️ Caso trampa: ¿cuál es el riesgo de usar `setInterval()` sin guardar su ID ni tener forma de detenerlo?",
    hint: "Queda ejecutándose periódicamente mientras viva el contexto o componente.",
    options: [
      { text: "Queda corriendo repetidamente y no tenés su ID para detenerlo con clearInterval()", correct: true, feedback: "✅ Sin guardar el ID no podés detenerlo fácilmente con clearInterval() y consume recursos/eventos repetidos." },
      { text: "No se ejecuta ninguna vez", correct: false, feedback: "❌ Sí se ejecuta periódicamente." },
      { text: "Se ejecuta una sola vez y termina", correct: false, feedback: "❌ A diferencia de setTimeout(), setInterval() repite." },
      { text: "Lanza SyntaxError", correct: false, feedback: "❌ Es sintácticamente válido, pero difícil de controlar si no guardás el ID." },
    ],
    explanation: "Siempre guardá el ID de `setInterval()` y detenelo con `clearInterval(id)` cuando ya no haga falta.",
  },
  {
    code: "const id = setInterval(() => {}, 1000);\nconsole.log(typeof id);",
    question: "¿Qué tipo de dato devuelve `setInterval()` en un navegador estándar?",
    hint: "Devuelve un identificador numérico.",
    options: [
      { text: '"number"', correct: true, feedback: '✅ En navegadores, setInterval() devuelve un ID numérico (typeof === "number").' },
      { text: '"boolean"', correct: false, feedback: "❌ No devuelve un booleano." },
      { text: '"string"', correct: false, feedback: "❌ En navegadores es un número." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve el ID del intervalo." },
    ],
    explanation: "En los navegadores, `setInterval()` devuelve un identificador numérico que se pasa a `clearInterval()`.",
  },
  {
    code: "// Alternativa a setInterval cuando querés esperar entre el fin de una tarea y el inicio de la siguiente:\nfunction poll() {\n  setTimeout(() => {\n    // tarea...\n    poll();\n  }, 1000);\n}",
    question: "¿Qué ventaja tiene encadenar `setTimeout` recursivo frente a `setInterval` en tareas que pueden demorar?",
    hint: "Asegura que transcurra el retardo completo después de que termine la iteración anterior.",
    options: [
      { text: "Garantiza el retardo de espera tras completarse cada ejecución antes de programar la siguiente", correct: true, feedback: "✅ Con setTimeout recursivo, el siguiente temporizador arranca tras la ejecución actual, evitando ráfagas si la tarea tarda." },
      { text: "Permite omitir la función callback", correct: false, feedback: "❌ Sigue requiriendo una función callback." },
      { text: "Evita usar el event loop", correct: false, feedback: "❌ También utiliza el event loop." },
      { text: "No necesita condición de corte", correct: false, feedback: "❌ Debe tener condición de parada para no repetirse indefinidamente." },
    ],
    explanation: "Encadenar `setTimeout` da control preciso del tiempo entre el fin de una tarea y el inicio de la siguiente.",
  },
  {
    code: "setInterval(actualizarReloj(), 1000);",
    question: "⚠️ Caso trampa: ¿qué está mal en `setInterval(actualizarReloj(), 1000)`?",
    hint: "Los paréntesis ejecutan actualizarReloj() de inmediato y pasan su retorno en vez de la función.",
    options: [
      { text: "Invoca actualizarReloj() inmediatamente y pasa su retorno en vez de pasar la referencia de la función", correct: true, feedback: "✅ Debe pasarse actualizarReloj sin paréntesis (o una función flecha () => actualizarReloj())." },
      { text: "1000 es demasiado grande para un reloj", correct: false, feedback: "❌ 1000 ms (1 segundo) es un intervalo habitual; el error es invocar actualizarReloj() con ()." },
      { text: "Falta el tercer argumento", correct: false, feedback: "❌ Los argumentos extra son opcionales." },
      { text: "No se puede usar dentro de un navegador", correct: false, feedback: "❌ setInterval es estándar en navegadores." },
    ],
    explanation: "Pasá la referencia `setInterval(actualizarReloj, 1000)` y no el resultado de llamarla `actualizarReloj()`.",
  },
  {
    code: "const ret = clearInterval(999999);\nconsole.log(ret);",
    question: "¿Qué devuelve `clearInterval()` cuando se llama?",
    hint: "Devuelve undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ clearInterval() devuelve undefined." },
      { text: "true", correct: false, feedback: "❌ No devuelve un booleano." },
      { text: "false", correct: false, feedback: "❌ Devuelve undefined." },
      { text: "999999", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "`clearInterval()` siempre devuelve `undefined`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás setInterval(): repetición periódica, clearInterval, argumentos extra y cuidado con demoras." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de intervalos o limpieza que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá iniciar y detener intervalos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: setInterval() repite periódicamente, devuelve un ID y se detiene con clearInterval(id)." };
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

function TimerSetIntervalChallenge() {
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
  setInterval: {
    emoji: "🔁",
    title: "setInterval()",
    desc: "repite un callback periódicamente cada intervalo mínimo en ms",
    color: "#38bdf8",
    code: 'const id = setInterval(() => console.log("Tick"), 1000);',
    role: "Centro de esta página: programa ejecuciones repetidas cada cierto retardo hasta que se detiene.",
    extremo: "REPETICIÓN PERIÓDICA",
    accion: "REPITE EN INTERVALOS",
    retorno: "ID de intervalo",
    muta: "NO",
    costo: "Periódico (Event Loop)",
  },
  clearInterval: {
    emoji: "⏹️",
    title: "clearInterval()",
    desc: "detiene un intervalo creado con setInterval() mediante su ID",
    color: "#4ade80",
    code: 'clearInterval(id); // frena el ciclo repetitivo',
    role: "Cancela futuras ejecuciones de un intervalo programado con setInterval().",
    extremo: "DETENER CICLO",
    accion: "CANCELA REPETICIÓN",
    retorno: "undefined",
    muta: "NO",
    costo: "O(1)",
  },
  setTimeout: {
    emoji: "⏳",
    title: "setTimeout()",
    desc: "ejecuta un callback una sola vez tras un retardo mínimo",
    color: "#fbbf24",
    code: 'const tId = setTimeout(() => console.log("Una vez"), 1000);',
    role: "A diferencia de setInterval(), corre una única vez por llamada (o puede encadenarse manualmente).",
    extremo: "EJECUCIÓN ÚNICA",
    accion: "DIFIERE UNA VEZ",
    retorno: "ID de temporizador",
    muta: "NO",
    costo: "Asíncrono (Event Loop)",
  },
  eventLoop: {
    emoji: "🔄",
    title: "Event Loop",
    desc: "coordina cuándo corre el callback según la pila síncrona",
    color: "#c084fc",
    code: '// El intervalo es un mínimo: espera a que el call stack quede libre',
    role: "Explica por qué los intervalos pueden desplazarse si el hilo principal está ocupado.",
    extremo: "CONCURRENCIA JS",
    accion: "ORDENA TURNOS",
    retorno: "Flujo de ejecución",
    muta: "NO",
    costo: "Modelo single-thread",
  },
};

function TimerSetIntervalConceptMap() {
  const [selected, setSelected] = useState("setInterval");

  const positions = {
    setInterval: { x: 330, y: 170 },
    clearInterval: { x: 40, y: 20 },
    setTimeout: { x: 620, y: 20 },
    eventLoop: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "intervalConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ci", target: "clearInterval", sh: "l", th: "b", label: "detiene por ID", color: "#4ade80", animated: true },
    { id: "e-st", target: "setTimeout", sh: "r", th: "b", label: "repetitivo vs único", color: "#fbbf24" },
    { id: "e-el", target: "eventLoop", sh: "b", th: "t", label: "encola cada turno", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "setInterval",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "setInterval" || selected === e.target ? 2.2 : 1.2,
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
            ["Retorno", info.retorno],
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
  const [note, setNote] = useState(() => localStorage.getItem("note:timer-setinterval") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:timer-setinterval", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre setInterval() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function TimerSetIntervalPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔁</div>
        <div>
          <span className="push-hero-badge">📄 Temporizadores</span>
          <h1 className="push-hero-title">setInterval()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>setInterval()</code> es una función de temporizador que llama repetidamente a una función <code>callback</code> con un retardo fijo mínimo (<code>delay</code>) en milisegundos entre cada invocación y devuelve un identificador para detener el ciclo mediante <code>clearInterval()</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el temporizador orientado a tareas recurrentes: a diferencia de <code>setTimeout()</code>, que ejecuta una sola vez, <code>setInterval()</code> continúa programando el <code>callback</code> de forma periódica hasta que se cancela explícitamente o se cierra el contexto.
        </p>
        <CodeBlock code={'let segundos = 0;\nconst id = setInterval(() => {\n  segundos++;\n  console.log(`Transcurridos: ${segundos}s`);\n}, 1000);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Actualizar contadores, cronómetros, relojes o cuentas regresivas en pantalla.</li>
          <li>Consultar o refrescar un estado periódico cuando se requiere una cadencia constante.</li>
          <li>Animar o avanzar estados discretos a intervalos regulares mientras esté activo.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>callback</code>, un intervalo mínimo <code>delay</code> en milisegundos (por defecto <code>0</code>) y argumentos opcionales para el <code>callback</code>. Cada vez que vence el intervalo y el <em>event loop</em> puede ejecutar el <code>callback</code>, se invoca pasando los argumentos indicados y el ciclo continúa hasta llamar a <code>clearInterval(id)</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>callback, delay, ...args</code></p>
            <p className="param-note">
              <code>callback</code>: función a repetir. <code>delay</code> (opcional): intervalo mínimo en ms (por defecto <code>0</code>). <code>...args</code> (opcional): argumentos pasados a <code>callback</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>IntervalID</code></p>
            <p className="param-note">
              Identificador del intervalo (numérico en navegadores) necesario para detenerlo con <code>clearInterval()</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Iniciá el intervalo para ver cómo se acumulan las ejecuciones y usá <code>clearInterval()</code> para frenarlo.
        </p>
        <TimerSetIntervalSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <TimerSetIntervalExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de repetición periódica</h3>
        <TimerSetIntervalDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Detener el intervalo al cumplir una condición</h4>
            <CodeBlock code={'let intentos = 0;\nconst pollId = setInterval(() => {\n  intentos++;\n  if (intentos >= 5) {\n    clearInterval(pollId);\n  }\n}, 500);'} />
          </div>
          <div className="example-item">
            <h4>2. Pasar argumentos extra al callback</h4>
            <CodeBlock code={'function registrarPulso(canal) {\n  console.log("Pulso en", canal);\n}\n\nconst id = setInterval(registrarPulso, 1000, "estado-servidor");'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: no detener el intervalo al terminar o limpiar</h4>
            <CodeBlock code={'// Recordá siempre guardar el ID y llamarlo en clearInterval(id)\n// cuando ya no necesites que siga repitiéndose.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Dejar intervalos huérfanos sin clearInterval()</strong>
              Un intervalo sin detener sigue corriendo en segundo plano y puede generar trabajo innecesario o errores sobre elementos ya removidos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir intervalos exactos si el callback o el hilo demoran</strong>
              <code>delay</code> es un intervalo mínimo; el <em>event loop</em> respeta el hilo principal y el tiempo de ejecución del callback.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Invocar la función con () en vez de pasar su referencia</strong>
              Escribir <code>setInterval(fn(), 1000)</code> ejecuta <code>fn()</code> una vez al instante y no pasa la función como callback.
            </div>
          </div>
        </div>

        <TimerSetIntervalChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Cronómetros y cuentas regresivas:</strong> actualizar segundos o tiempos restantes en la interfaz.</li>
          <li><Briefcase size={14} /> <strong>Comprobaciones periódicas:</strong> verificar un estado cada cierto tiempo hasta que se cumpla o se cancele.</li>
          <li><Briefcase size={14} /> <strong>Indicadores dinámicos:</strong> rotar mensajes o estados visuales en intervalos regulares.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <TimerSetIntervalConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>setInterval()</code> es como <strong>una alarma repetitiva cada X minutos</strong>: suena una y otra vez cada vez que se cumple el intervalo (y tenés espacio en el turno), hasta que la apagás con <code>clearInterval()</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/setInterval" target="_blank" rel="noreferrer">
              setInterval()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/clearInterval" target="_blank" rel="noreferrer">
              clearInterval()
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