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
import "./TimerSetTimeoutPage.css";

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
function TimeoutFlowNode({ data }) {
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

function TimeoutConceptNode({ data }) {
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

const nodeTypes = { timeoutFlow: TimeoutFlowNode, timeoutConcept: TimeoutConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const DELAY_PRESETS = [
  { label: "0 ms", ms: 0, arg: '"inmediato"' },
  { label: "400 ms", ms: 400, arg: '"toast"' },
  { label: "1000 ms", ms: 1000, arg: '"1s"' },
  { label: "2000 ms", ms: 2000, arg: '"2s"' },
];

function TimerSetTimeoutSimulator() {
  const [delayMs, setDelayMs] = useState(1000);
  const [argText, setArgText] = useState('"1s"');
  const [phase, setPhase] = useState("idle"); // idle | pending | executed | cleared
  const [timerIdDisplay, setTimerIdDisplay] = useState("—");
  const [eventMsg, setEventMsg] = useState(
    "Elegí un retardo y presioná Programar setTimeout() para observar el ciclo de vida y la cancelación con clearTimeout()."
  );
  const activeTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (activeTimeoutRef.current !== null) {
        clearTimeout(activeTimeoutRef.current);
      }
    };
  }, []);

  const clearPending = () => {
    if (activeTimeoutRef.current !== null) {
      clearTimeout(activeTimeoutRef.current);
      activeTimeoutRef.current = null;
    }
  };

  const scheduleTimer = () => {
    clearPending();
    setPhase("pending");
    const id = window.setTimeout(() => {
      activeTimeoutRef.current = null;
      setPhase("executed");
      setEventMsg(`Callback ejecutado tras un retardo mínimo de ${delayMs} ms con argumento ${argText}.`);
    }, delayMs);
    activeTimeoutRef.current = id;
    setTimerIdDisplay(String(id));
    setEventMsg(`Temporizador programado (ID #${id}) para ejecutarse tras ${delayMs} ms.`);
  };

  const cancelTimer = () => {
    if (activeTimeoutRef.current === null) {
      setEventMsg("No hay un temporizador pendiente que cancelar.");
      return;
    }
    const id = activeTimeoutRef.current;
    clearPending();
    setPhase("cleared");
    setEventMsg(`clearTimeout(${id}) canceló el temporizador antes de que se disparara el callback.`);
  };

  const resetSim = () => {
    clearPending();
    setPhase("idle");
    setTimerIdDisplay("—");
    setEventMsg("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {DELAY_PRESETS.map((p) => (
            <button
              key={p.label}
              className={`fe-pill-btn ${delayMs === p.ms ? "active" : ""}`}
              onClick={() => {
                setDelayMs(p.ms);
                setArgText(p.arg);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>const id = setTimeout(fn, {delayMs}, {argText})</code>
          </div>

          <div className="st-eval-card">
            <div className="st-value-display">
              <span className="st-value-raw">retardo: {delayMs} ms</span>
              <span className="st-value-type">argumento extra: {argText} · repeticiones: 1</span>
            </div>
            <div
              className={`state-value state-badge ${
                phase === "pending"
                  ? "st-pending"
                  : phase === "executed"
                    ? "st-done"
                    : phase === "cleared"
                      ? "st-cleared"
                      : ""
              }`}
            >
              {phase === "pending"
                ? "⏳ PENDIENTE"
                : phase === "executed"
                  ? "✅ EJECUTADO"
                  : phase === "cleared"
                    ? "🛑 CANCELADO"
                    : "💤 INACTIVO"}
            </div>
          </div>

          <div className="st-checks-row">
            <div className="st-check-pill info">
              <span className="st-check-label">1. Frecuencia</span>
              <span className="st-check-val">Una sola vez</span>
            </div>
            <div className="st-check-pill warn">
              <span className="st-check-label">2. Tiempo</span>
              <span className="st-check-val">Mínimo {delayMs} ms</span>
            </div>
            <div className="st-check-pill pass">
              <span className="st-check-label">3. Retorno</span>
              <span className="st-check-val">ID numérico</span>
            </div>
          </div>

          <div className="st-controls-bar">
            <label className="muted" htmlFor="st-delay"><code>delay</code> (ms):</label>
            <select
              id="st-delay"
              className="st-select"
              value={delayMs}
              onChange={(e) => setDelayMs(Number(e.target.value))}
            >
              <option value={0}>0 ms</option>
              <option value={400}>400 ms</option>
              <option value={1000}>1000 ms</option>
              <option value={2000}>2000 ms</option>
            </select>

            <button className="sim-btn-primary" onClick={scheduleTimer}>
              <Play size={14} /> Programar setTimeout()
            </button>
            <button className="sim-btn-ghost" onClick={cancelTimer} disabled={phase !== "pending"}>
              <X size={14} /> clearTimeout()
            </button>
            <button className="sim-btn-ghost" onClick={resetSim}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="st-log-box">{eventMsg}</div>
        </div>

        <div className={`pop-return ${phase === "executed" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Identificador y ejecución</div>
          <div className="pop-return-value">ID: {timerIdDisplay}</div>
          <div className="pop-return-type">
            <code>setTimeout()</code> devuelve de forma inmediata un identificador de temporizador y ejecuta el callback una sola vez cuando el call stack está libre.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={phase}
            className={`state-value ${
              phase === "pending"
                ? "st-pending"
                : phase === "executed"
                  ? "st-done"
                  : phase === "cleared"
                    ? "st-cleared"
                    : ""
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 13 }}
          >
            {phase.toUpperCase()}
          </motion.span>
          <span className="state-desc">Ciclo de vida actual.</span>
        </div>
        <div className="state-card">
          <span className="state-label">retardo</span>
          <span className="state-value" style={{ fontSize: 15 }}>{delayMs} ms</span>
          <span className="state-desc">Espera mínima antes de encolar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">veces</span>
          <span className="state-value">1</span>
          <span className="state-desc">Ejecución única por llamada.</span>
        </div>
        <div className="state-card">
          <span className="state-label">cancelar</span>
          <span className="state-value" style={{ fontSize: 12 }}>clearTimeout</span>
          <span className="state-desc">Cancela si aún no corrió.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · registrar temporizador y obtener ID", line: "const timerId = setTimeout(callback, delay, ...args); // retorna ID" },
  { tag: "paso 2 · esperar el retardo mínimo en milisegundos", line: "// el entorno espera al menos `delay` ms (por defecto 0 si se omite)" },
  { tag: "paso 3 · encolar callback cuando el stack se libere", line: "// el event loop pasa el callback a la cola cuando la pila síncrona termina" },
  { tag: "paso 4 · invocar callback una sola vez", line: "callback(...args); // se ejecuta una única vez con los argumentos extra" },
];

function TimerSetTimeoutExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["w1", "w2", "w3", "w4"];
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
      id: "w1", type: "timeoutFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · REGISTRAR", title: "setTimeout(fn, ms, ...args)", desc: "Retorna un ID numérico de temporizador", color: "#38bdf8", state: stateOf("w1") },
    },
    {
      id: "w2", type: "timeoutFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ESPERA", title: "Contar retardo mínimo (ms)", desc: "No bloquea el hilo principal mientras espera", color: "#fbbf24", state: stateOf("w2") },
    },
    {
      id: "w3", type: "timeoutFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EVENT LOOP", title: "Encolar cuando el stack esté libre", desc: "Espera a que termine el código síncrono actual", color: "#c084fc", state: stateOf("w3") },
    },
    {
      id: "w4", type: "timeoutFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · EJECUTAR", title: "Invocar callback una vez", desc: "Pasa los argumentos adicionales si los hay", color: "#4ade80", state: stateOf("w4") },
    },
  ];

  const edges = [
    ["w1", "w2", "ID asignado"],
    ["w2", "w3", "tiempo cumplido"],
    ["w3", "w4", "turno del callback"],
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
          <div className="exec-code-header">🖥️ Lógica interna de setTimeout()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo interactúa con el event loop."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · ejecuta el callback una vez tras el retardo mínimo"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE RETARDO ASÍNCRONO
   ══════════════════════════════════════════════ */
function TimerSetTimeoutDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Esperando…" : "Simular setTimeout(fn, 500)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">⚡ CÓDIGO SÍNCRONO</span>
            <span className="mut-side-title">se ejecuta primero</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>1. Inicio → 2. Fin</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">tras retardo</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⏳ CALLBACK CORRIDO" : "⏳ EN ESPERA"}
            </span>
            <span className="mut-side-title">turno diferido</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">3. callback</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? "fn() ejecutada" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular setTimeout(fn, 500) para ver que no bloquea el código síncrono siguiente."}
        {phase === "running" && "⚙️ El código síncrono ya avanzó; el callback espera su turno en el event loop…"}
        {phase === "done" && "✅ Tras cumplirse el retardo y liberarse la pila, se ejecuta fn() una sola vez."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nconsole.log("C");',
    question: "⚠️ Caso trampa: ¿en qué orden se imprimen A, B y C?",
    hint: "Incluso con 0 ms, el callback de setTimeout espera a que termine el código síncrono actual.",
    options: [
      { text: "A, C, B", correct: true, feedback: "✅ Primero corren A y C en la pila síncrona; luego B entra desde la cola del event loop." },
      { text: "A, B, C", correct: false, feedback: "❌ setTimeout(..., 0) no se ejecuta de forma síncrona antes de C." },
      { text: "C, A, B", correct: false, feedback: "❌ A se imprime primero." },
      { text: "B, A, C", correct: false, feedback: "❌ B espera a que termine el flujo síncrono." },
    ],
    explanation: "`setTimeout(..., 0)` programa el callback para el siguiente turno disponible del event loop, después del código síncrono.",
  },
  {
    code: "const id = setTimeout(() => {}, 1000);\nclearTimeout(id);",
    question: "¿Qué logra `clearTimeout(id)`?",
    hint: "Cancela un temporizador programado con setTimeout usando su ID.",
    options: [
      { text: "Cancela la ejecución pendiente del temporizador asociado a id", correct: true, feedback: "✅ clearTimeout(id) impide que se ejecute el callback si aún no corrió." },
      { text: "Ejecuta el callback inmediatamente", correct: false, feedback: "❌ No ejecuta el callback; lo cancela." },
      { text: "Elimina la función de la memoria de forma permanente", correct: false, feedback: "❌ Solo cancela el temporizador programado." },
      { text: "Reinicia el contador a 0", correct: false, feedback: "❌ Cancela el temporizador." },
    ],
    explanation: "`clearTimeout(id)` cancela un temporizador antes de que dispare su callback.",
  },
  {
    code: 'setTimeout((nombre, rol) => {\n  console.log(nombre, rol);\n}, 500, "Ana", "admin");',
    question: "¿Qué imprimirá el callback tras 500 ms?",
    hint: "Los argumentos posteriores al delay se pasan directamente a la función callback.",
    options: [
      { text: '"Ana" "admin"', correct: true, feedback: "✅ setTimeout(fn, delay, arg1, arg2) pasa arg1 y arg2 a fn." },
      { text: "undefined undefined", correct: false, feedback: "❌ Los argumentos extra tras el delay se reenvían al callback." },
      { text: "500 undefined", correct: false, feedback: "❌ El segundo parámetro es el delay; los siguientes son argumentos para fn." },
      { text: "TypeError", correct: false, feedback: "❌ Pasar argumentos extra a setTimeout es válido y estándar." },
    ],
    explanation: "Cualquier argumento después del `delay` se entrega como parámetro al `callback`.",
  },
  {
    code: "setTimeout(miFuncion(), 1000);",
    question: "⚠️ Caso trampa: ¿qué error conceptual ocurre al escribir `setTimeout(miFuncion(), 1000)`?",
    hint: "Poner paréntesis invoca miFuncion() de inmediato en vez de pasar la referencia de la función.",
    options: [
      { text: "miFuncion() se ejecuta de inmediato al programar y se pasa su valor de retorno (no la función)", correct: true, feedback: "✅ Con () se llama a miFuncion() en el acto; lo correcto es pasar miFuncion sin paréntesis." },
      { text: "Espera 1000 segundos en vez de 1 segundo", correct: false, feedback: "❌ El delay se mide en milisegundos, y el problema principal es invocar miFuncion() antes de tiempo." },
      { text: "No compila por falta de async", correct: false, feedback: "❌ No requiere async para funcionar." },
      { text: "Ejecuta miFuncion dos veces", correct: false, feedback: "❌ El problema es que invoca miFuncion() inmediatamente en la llamada a setTimeout." },
    ],
    explanation: "Pasá la referencia de la función (`setTimeout(miFuncion, 1000)`), no el resultado de invocarla (`miFuncion()`).",
  },
  {
    code: "setTimeout(() => console.log('Listo'), 2000);",
    question: "¿Cuántas veces ejecuta el callback esta llamada a `setTimeout`?",
    hint: "setTimeout ejecuta una sola vez; para repetir periódicamente existe setInterval.",
    options: [
      { text: "Una sola vez", correct: true, feedback: "✅ setTimeout ejecuta el callback una única vez tras el retardo." },
      { text: "Cada 2000 ms indefinidamente", correct: false, feedback: "❌ Ese comportamiento repetitivo corresponde a setInterval." },
      { text: "Dos veces", correct: false, feedback: "❌ Se ejecuta una sola vez." },
      { text: "Cero veces", correct: false, feedback: "❌ Se ejecuta una vez si no se cancela." },
    ],
    explanation: "`setTimeout()` programa una ejecución única; para repeticiones periódicas se usa `setInterval()` o recursión con `setTimeout()`.",
  },
  {
    code: "// Si se omite el parámetro delay en setTimeout(fn):\nsetTimeout(() => console.log('Hola'));",
    question: "¿Qué retardo se asume si omitís el segundo argumento `delay` en `setTimeout(fn)`?",
    hint: "Por defecto se asume 0 ms.",
    options: [
      { text: "0 milisegundos", correct: true, feedback: "✅ Si se omite delay, se toma 0 como retardo por defecto." },
      { text: "1000 milisegundos", correct: false, feedback: "❌ No vale 1000 ms por defecto; vale 0 ms." },
      { text: "Infinito", correct: false, feedback: "❌ Vale 0 ms por defecto." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ delay es opcional y vale 0 por defecto." },
    ],
    explanation: "Cuando `delay` se omite o es `undefined`, se trata como `0` ms.",
  },
  {
    code: "// Supongamos que el hilo principal está ocupado en un bucle pesado de 800 ms\n// y programamos setTimeout(fn, 200).",
    question: "⚠️ Caso trampa: ¿cuándo podrá ejecutarse `fn` si el call stack está ocupado 800 ms?",
    hint: "El delay indica un tiempo mínimo, no una garantía exacta si el hilo está bloqueado.",
    options: [
      { text: "Después de que terminen los 800 ms de trabajo síncrono (al menos 800 ms)", correct: true, feedback: "✅ setTimeout indica un retardo mínimo; el callback espera a que la pila esté libre." },
      { text: "Exactamente a los 200 ms interrumpiendo el bucle", correct: false, feedback: "❌ JavaScript no interrumpe una ejecución síncrona en curso para correr el callback." },
      { text: "Nunca se ejecuta", correct: false, feedback: "❌ Se ejecutará una vez que el hilo principal quede libre." },
      { text: "A los 100 ms", correct: false, feedback: "❌ Debe esperar al menos los 800 ms de bloqueo síncrono." },
    ],
    explanation: "El `delay` es un **mínimo**; el callback solo corre cuando el call stack queda vacío y el event loop lo toma.",
  },
  {
    code: 'for (let i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 10);\n}',
    question: "¿Qué imprime este bucle usando `let i`?",
    hint: "let crea un enlace nuevo por cada iteración del bucle.",
    options: [
      { text: "0, 1, 2", correct: true, feedback: "✅ Con let, cada iteración tiene su propio ámbito de bloque, por lo que imprime 0, 1 y 2." },
      { text: "3, 3, 3", correct: false, feedback: "❌ 3, 3, 3 ocurre típicamente con var, no con let." },
      { text: "0, 0, 0", correct: false, feedback: "❌ Cada iteración captura su propio valor de i." },
      { text: "undefined, undefined, undefined", correct: false, feedback: "❌ i toma los valores 0, 1 y 2." },
    ],
    explanation: "`let` enlaza una variable nueva por iteración, conservando `0`, `1` y `2`.",
  },
  {
    code: 'for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 10);\n}',
    question: "⚠️ Caso trampa: ¿qué imprime este bucle usando `var i` cuando corren los callbacks?",
    hint: "var tiene ámbito de función, por lo que todos los callbacks comparten la misma i al terminar el bucle.",
    options: [
      { text: "3, 3, 3", correct: true, feedback: "✅ Al finalizar el bucle síncrono, la única variable i vale 3, por lo que imprime 3, 3, 3." },
      { text: "0, 1, 2", correct: false, feedback: "❌ Con var comparten la misma variable i, que ya terminó en 3." },
      { text: "2, 2, 2", correct: false, feedback: "❌ El bucle termina cuando i llega a 3." },
      { text: "ReferenceError", correct: false, feedback: "❌ var sí es accesible dentro del callback." },
    ],
    explanation: "Con `var`, los tres callbacks referencian la misma `i`, cuyo valor final al terminar el `for` es `3`.",
  },
  {
    code: "const id = setTimeout(() => console.log('ok'), 500);\nconsole.log(typeof id);",
    question: "¿Qué tipo de valor devuelve `setTimeout()` en un entorno de navegador estándar?",
    hint: "En navegadores retorna un identificador numérico positivo.",
    options: [
      { text: '"number"', correct: true, feedback: '✅ En navegadores, setTimeout() devuelve un identificador numérico (typeof === "number").' },
      { text: '"boolean"', correct: false, feedback: "❌ No devuelve un booleano." },
      { text: '"string"', correct: false, feedback: "❌ En navegadores es un número entero positivo." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve el ID del temporizador." },
    ],
    explanation: "En los navegadores, `setTimeout()` devuelve un ID numérico que podés pasar a `clearTimeout(id)`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás setTimeout(): event loop, clearTimeout, argumentos extra, alcance en bucles y retardo mínimo." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos del event loop o cierres en bucles." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá el simulador con distintos retardos." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: ejecuta una sola vez, espera el turno del event loop y se cancela con clearTimeout()." };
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

function TimerSetTimeoutChallenge() {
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
  setTimeout: {
    emoji: "⏳",
    title: "setTimeout()",
    desc: "ejecuta un callback una sola vez tras un retardo mínimo",
    color: "#38bdf8",
    code: 'const id = setTimeout(() => console.log("Listo"), 600);',
    role: "Centro de esta página: programa una ejecución diferida única y retorna un ID de temporizador.",
    extremo: "RETARDO ÚNICO",
    accion: "DIFIERE UNA EJECUCIÓN",
    retorno: "ID de temporizador",
    muta: "NO",
    costo: "Asíncrono (Event Loop)",
  },
  clearTimeout: {
    emoji: "🛑",
    title: "clearTimeout()",
    desc: "cancela un temporizador creado con setTimeout()",
    color: "#f87171",
    code: 'clearTimeout(id); // cancela antes de que corra',
    role: "Detiene un temporizador pendiente antes de que dispare su callback.",
    extremo: "CANCELACIÓN",
    accion: "DETIENE TEMPORIZADOR",
    retorno: "undefined",
    muta: "NO",
    costo: "O(1)",
  },
  setInterval: {
    emoji: "🔁",
    title: "setInterval()",
    desc: "repite un callback periódicamente cada cierto intervalo",
    color: "#fbbf24",
    code: 'const intId = setInterval(() => console.log("Tick"), 1000);',
    role: "A diferencia de setTimeout(), repite la llamada de forma periódica hasta que se cancela con clearInterval().",
    extremo: "REPETICIÓN PERIÓDICA",
    accion: "REPITE EN INTERVALOS",
    retorno: "ID de intervalo",
    muta: "NO",
    costo: "Periódico",
  },
  eventLoop: {
    emoji: "🔄",
    title: "Event Loop",
    desc: "coordina la pila síncrona y las colas de callbacks",
    color: "#4ade80",
    code: '// El callback de setTimeout() corre cuando el call stack está vacío',
    role: "Explica por qué delay es un tiempo mínimo y por qué setTimeout(..., 0) corre tras el código síncrono.",
    extremo: "CONCURRENCIA JS",
    accion: "ORDENA EJECUCIÓN",
    retorno: "Flujo de ejecución",
    muta: "NO",
    costo: "Modelo single-thread",
  },
};

function TimerSetTimeoutConceptMap() {
  const [selected, setSelected] = useState("setTimeout");

  const positions = {
    setTimeout: { x: 330, y: 170 },
    clearTimeout: { x: 40, y: 20 },
    setInterval: { x: 620, y: 20 },
    eventLoop: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "timeoutConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-clr", target: "clearTimeout", sh: "l", th: "b", label: "cancela por ID", color: "#f87171", animated: true },
    { id: "e-int", target: "setInterval", sh: "r", th: "b", label: "único vs repetitivo", color: "#fbbf24" },
    { id: "e-loop", target: "eventLoop", sh: "b", th: "t", label: "depende del turno", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "setTimeout",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "setTimeout" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:timer-settimeout") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:timer-settimeout", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre setTimeout() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function TimerSetTimeoutPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⏳</div>
        <div>
          <span className="push-hero-badge">📄 Temporizadores</span>
          <h1 className="push-hero-title">setTimeout()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>setTimeout()</code> es una función de temporizador (disponible en el ámbito global de navegadores y entornos JavaScript como Node.js) que programa la ejecución de una función <code>callback</code> <strong>una sola vez</strong> tras un retardo mínimo en milisegundos (<code>delay</code>) y devuelve un identificador para poder cancelarlo con <code>clearTimeout()</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un mecanismo para diferir una tarea sin bloquear el hilo principal: registra el temporizador, devuelve de inmediato un ID y deja que el <em>event loop</em> ejecute el <code>callback</code> una vez cumplido al menos el tiempo indicado y liberada la pila de llamadas.
        </p>
        <CodeBlock code={'console.log("Inicio");\nconst id = setTimeout(() => {\n  console.log("Ejecutado tras ~500 ms");\n}, 500);\nconsole.log("Fin (programado con ID:", id, ")");'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar avisos temporales, notificaciones (<em>toasts</em>) o mensajes que desaparecen tras unos segundos.</li>
          <li>Aplicar <em>debounce</em> o retardar acciones al escribir o redimensionar hasta que el usuario haga pausa.</li>
          <li>Diferir una actualización de interfaz o ceder el turno al <em>event loop</em> tras operaciones síncronas.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe la función <code>callback</code>, un retardo <code>delay</code> en milisegundos (por defecto <code>0</code>) y argumentos opcionales que se pasarán a <code>callback</code>. El tiempo <code>delay</code> es un <strong>mínimo</strong>: cuando expira, el callback espera su turno en la cola del <em>event loop</em> si el hilo principal está ocupado.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>callback, delay, ...args</code></p>
            <p className="param-note">
              <code>callback</code>: función a ejecutar. <code>delay</code> (opcional): retardo mínimo en ms (por defecto <code>0</code>). <code>...args</code> (opcional): argumentos pasados a <code>callback</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>TimerID</code></p>
            <p className="param-note">
              Identificador del temporizador (numérico en navegadores) que podés pasar a <code>clearTimeout()</code> para cancelarlo.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá programar distintos retardos y usá <code>clearTimeout()</code> antes de que venza el tiempo para cancelar la ejecución.
        </p>
        <TimerSetTimeoutSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <TimerSetTimeoutExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de retardo asíncrono</h3>
        <TimerSetTimeoutDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Retardo básico y cancelación con clearTimeout()</h4>
            <CodeBlock code={'const id = setTimeout(() => {\n  console.log("Guardar borrador");\n}, 1500);\n\n// Si el usuario sigue escribiendo, cancelamos y reprogramamos:\nclearTimeout(id);'} />
          </div>
          <div className="example-item">
            <h4>2. Pasar argumentos adicionales al callback</h4>
            <CodeBlock code={'function saludar(usuario, ciudad) {\n  console.log(`Hola ${usuario} desde ${ciudad}`);\n}\n\nsetTimeout(saludar, 300, "Antony", "Lima");'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: invocar la función con () en vez de pasar su referencia</h4>
            <CodeBlock code={'// Incorrecto: ejecuta saludar() al instante\n// setTimeout(saludar("Antony", "Lima"), 300);\n\n// Correcto: pasa la referencia y luego los argumentos\nsetTimeout(saludar, 300, "Antony", "Lima");'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar delay como un tiempo exacto garantizado</strong>
              <code>delay</code> es un retardo <strong>mínimo</strong>; si el hilo principal está ocupado, el callback correrá más tarde cuando se libere la pila.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar limpiar temporizadores al desmontar o cancelar</strong>
              Si un componente o flujo ya no necesita el callback, llamá a <code>clearTimeout(id)</code> para evitar ejecuciones tardías o fugas.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar una llamada ejecutada en vez de un callback</strong>
              Escribir <code>setTimeout(fn(), 1000)</code> ejecuta <code>fn()</code> de inmediato y le pasa su valor de retorno a <code>setTimeout</code>.
            </div>
          </div>
        </div>

        <TimerSetTimeoutChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Debounce en búsquedas o filtros:</strong> esperar unos cientos de milisegundos tras la última pulsación antes de filtrar o consultar.</li>
          <li><Briefcase size={14} /> <strong>Mensajes temporales de estado:</strong> ocultar una alerta o confirmación automáticamente después de un tiempo.</li>
          <li><Briefcase size={14} /> <strong>Reintentos diferidos:</strong> reintentar una operación tras una breve pausa sin bloquear la interfaz.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <TimerSetTimeoutConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>setTimeout()</code> es como <strong>dejar una nota con un recordatorio para después de al menos X minutos</strong>: vos seguís trabajando en lo que tenés en mano, y cuando pasa el tiempo y dejás libre el escritorio, recién tomás la nota y la cumplís una sola vez (a menos que la rompas antes con <code>clearTimeout()</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/setTimeout" target="_blank" rel="noreferrer">
              setTimeout()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/clearTimeout" target="_blank" rel="noreferrer">
              clearTimeout()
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