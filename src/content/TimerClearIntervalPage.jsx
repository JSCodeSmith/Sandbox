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
import "./TimerClearIntervalPage.css";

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
function ClearIntervalFlowNode({ data }) {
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

function ClearIntervalConceptNode({ data }) {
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

const nodeTypes = { clearIntervalFlow: ClearIntervalFlowNode, clearIntervalConcept: ClearIntervalConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
function TimerClearIntervalSimulator() {
  const [delayMs, setDelayMs] = useState(650);
  const [active, setActive] = useState(false);
  const [stoppedOnce, setStoppedOnce] = useState(false);
  const [pulses, setPulses] = useState(0);
  const [intervalId, setIntervalId] = useState(null);
  const [logText, setLogText] = useState(
    'Iniciá un intervalo periódico y luego presioná Llamar clearInterval(id) para detener futuras repeticiones.'
  );
  const idRef = useRef(null);

  const clearNative = () => {
    if (idRef.current !== null) {
      clearInterval(idRef.current);
      idRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearNative();
  }, []);

  const startLoop = () => {
    clearNative();
    setPulses(0);
    setStoppedOnce(false);
    setActive(true);
    const id = window.setInterval(() => {
      setPulses((prev) => {
        const nextVal = prev + 1;
        setLogText(`Intervalo #${id} en marcha · pulso #${nextVal} (cada ~${delayMs} ms).`);
        return nextVal;
      });
    }, delayMs);
    idRef.current = id;
    setIntervalId(id);
    setLogText(`Intervalo iniciado con ID = ${id} (${delayMs} ms).`);
  };

  const stopLoop = () => {
    if (idRef.current === null) {
      setLogText("No hay un intervalo activo en este momento.");
      return;
    }
    const id = idRef.current;
    clearNative();
    setActive(false);
    setStoppedOnce(true);
    setLogText(`clearInterval(${id}) ejecutado: se detuvieron nuevas ejecuciones tras ${pulses} pulso(s).`);
  };

  const resetSim = () => {
    clearNative();
    setActive(false);
    setStoppedOnce(false);
    setPulses(0);
    setIntervalId(null);
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {[400, 650, 1100].map((ms) => (
            <button
              key={ms}
              className={`fe-pill-btn ${delayMs === ms ? "active" : ""}`}
              onClick={() => setDelayMs(ms)}
              disabled={active}
            >
              {ms} ms
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>clearInterval({intervalId !== null ? intervalId : "intervalID"})</code>
          </div>

          <div className="ci-eval-card">
            <div className="ci-value-display">
              <span className="ci-value-raw">
                intervalID: {intervalId !== null ? intervalId : "ninguno"}
              </span>
              <span className="ci-value-type">
                pulsos registrados: {pulses} · retorno de clearInterval(): undefined
              </span>
            </div>
            <div className={`state-value state-badge ${active ? "ci-active" : "ci-stopped"}`}>
              {active ? "⏳ CORRIENDO" : stoppedOnce ? "⏹️ DETENIDO" : "💤 LIBRE"}
            </div>
          </div>

          <div className="ci-checks-row">
            <div className={`ci-check-pill ${active ? "warn" : stoppedOnce ? "pass" : "info"}`}>
              <span className="ci-check-label">1. Estado ciclo</span>
              <span className="ci-check-val">{active ? "Activo" : stoppedOnce ? "Detenido" : "Inactivo"}</span>
            </div>
            <div className="ci-check-pill info">
              <span className="ci-check-label">2. Identificador</span>
              <span className="ci-check-val">{intervalId !== null ? `ID #${intervalId}` : "Sin ID"}</span>
            </div>
            <div className="ci-check-pill pass">
              <span className="ci-check-label">3. Retorno</span>
              <span className="ci-check-val">undefined</span>
            </div>
          </div>

          <div className="ci-controls-bar">
            <label className="muted" htmlFor="ci-delay">Cadencia:</label>
            <select
              id="ci-delay"
              className="ci-select"
              value={delayMs}
              onChange={(e) => setDelayMs(Number(e.target.value))}
              disabled={active}
            >
              <option value={400}>400 ms</option>
              <option value={650}>650 ms</option>
              <option value={1100}>1100 ms</option>
            </select>

            <button className="sim-btn-primary" onClick={startLoop} disabled={active}>
              <Play size={14} /> Iniciar setInterval()
            </button>
            <button className="sim-btn-ghost" onClick={stopLoop} disabled={!active}>
              <X size={14} /> Llamar clearInterval(id)
            </button>
            <button className="sim-btn-ghost" onClick={resetSim}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="ci-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${stoppedOnce ? "has" : ""}`}>
          <div className="pop-return-label">📤 Efecto de clearInterval()</div>
          <div className="pop-return-value">
            {stoppedOnce ? `Intervalo #${intervalId} detenido` : "undefined"}
          </div>
          <div className="pop-return-type">
            <code>clearInterval(intervalID)</code> cancela las ejecuciones periódicas futuras asociadas a <code>intervalID</code> y devuelve <code>undefined</code>.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(active)}
            className={`state-value ${active ? "ci-active" : "ci-stopped"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 13 }}
          >
            {active ? "ACTIVO" : "DETENIDO"}
          </motion.span>
          <span className="state-desc">Estado del intervalo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">pulsos</span>
          <span className="state-value">{pulses}</span>
          <span className="state-desc">Ejecuciones ocurridas.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetro</span>
          <span className="state-value" style={{ fontSize: 12 }}>intervalID</span>
          <span className="state-desc">ID de setInterval().</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value" style={{ fontSize: 12 }}>undefined</span>
          <span className="state-desc">No retorna booleano.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · guardar el ID de setInterval()", line: "const intervalId = setInterval(callback, 1000); // guardamos el ID" },
  { tag: "paso 2 · detectar condición de parada o limpieza", line: "// por ejemplo: límite alcanzado, cierre de vista o limpieza de efecto" },
  { tag: "paso 3 · invocar clearInterval(intervalId)", line: "clearInterval(intervalId); // cancela las siguientes llamadas" },
  { tag: "paso 4 · detener el ciclo periódico", line: "// el callback deja de programarse y clearInterval() retorna undefined" },
];

function TimerClearIntervalExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ci1", "ci2", "ci3", "ci4"];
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
      id: "ci1", type: "clearIntervalFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · GUARDAR ID", title: "Conservar intervalID", desc: "Guarda el ID devuelto por setInterval()", color: "#38bdf8", state: stateOf("ci1") },
    },
    {
      id: "ci2", type: "clearIntervalFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CONDICIÓN", title: "Detectar fin o limpieza", desc: "Meta cumplida, pausa o desmontaje", color: "#fbbf24", state: stateOf("ci2") },
    },
    {
      id: "ci3", type: "clearIntervalFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · DETENER", title: "clearInterval(intervalID)", desc: "Cancela el intervalo registrado", color: "#f87171", state: stateOf("ci3") },
    },
    {
      id: "ci4", type: "clearIntervalFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · COMPLETADO", title: "Ciclo detenido · undefined", desc: "No se programan más repeticiones", color: "#4ade80", state: stateOf("ci4") },
    },
  ];

  const edges = [
    ["ci1", "ci2", "ID guardado"],
    ["ci2", "ci3", "frenar ciclo"],
    ["ci3", "ci4", "intervalo anulado"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#38bdf8" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica de detención con clearInterval()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se detiene un intervalo."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · el intervalo deja de repetirse"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE FRENADO DE INTERVALO
   ══════════════════════════════════════════════ */
function TimerClearIntervalDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Deteniendo…" : "Simular clearInterval(id)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔁 REPETITIVO</span>
            <span className="mut-side-title">id = setInterval(fn, 1000)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>fn() repitiéndose cada 1000 ms</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">clearInterval(id)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⏹️ DETENIDO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">sin más ticks</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resultado</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? "Ciclo detenido" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular clearInterval(id) para ver cómo se detiene un intervalo."}
        {phase === "running" && "⚙️ Cancelando el intervalo asociado al ID…"}
        {phase === "done" && "✅ Intervalo detenido: no se programarán nuevas llamadas al callback."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const id = setInterval(() => console.log('Tick'), 1000);\nclearInterval(id);",
    question: "¿Qué argumento necesita `clearInterval()` para detener un intervalo?",
    hint: "El identificador devuelto por setInterval().",
    options: [
      { text: "El identificador (intervalID) retornado por setInterval()", correct: true, feedback: "✅ clearInterval(id) recibe el ID devuelto por setInterval()." },
      { text: "La función callback directamente", correct: false, feedback: "❌ Recibe el ID del intervalo, no la función." },
      { text: "El intervalo en milisegundos", correct: false, feedback: "❌ No recibe milisegundos; recibe el ID." },
      { text: "Ningún argumento", correct: false, feedback: "❌ Requiere el ID del intervalo a detener." },
    ],
    explanation: "`clearInterval(intervalID)` detiene el intervalo correspondiente a ese ID.",
  },
  {
    code: "const id = setInterval(() => {}, 500);\nconst r = clearInterval(id);\nconsole.log(r);",
    question: "¿Qué devuelve `clearInterval(id)`?",
    hint: "Devuelve undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ clearInterval() devuelve undefined." },
      { text: "true", correct: false, feedback: "❌ No devuelve un booleano; devuelve undefined." },
      { text: "El ID detenido", correct: false, feedback: "❌ Devuelve undefined." },
      { text: "Una Promise", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "`clearInterval()` siempre devuelve `undefined`.",
  },
  {
    code: "clearInterval(undefined);\nclearInterval(null);",
    question: "⚠️ Caso trampa: ¿qué sucede si llamás a `clearInterval(undefined)` o `clearInterval(null)`?",
    hint: "En entornos estándar, es una operación segura sin efecto sobre intervalos activos.",
    options: [
      { text: "No lanza error habitualmente y no cancela intervalos activos", correct: true, feedback: "✅ Pasar undefined o null a clearInterval() es seguro y no detiene otros intervalos." },
      { text: "Lanza un SyntaxError", correct: false, feedback: "❌ Es sintácticamente válido y seguro en entornos estándar." },
      { text: "Detiene todos los setInterval de la página", correct: false, feedback: "❌ Solo afecta al ID si coincide con un intervalo activo." },
      { text: "Inicia un nuevo intervalo de 0 ms", correct: false, feedback: "❌ No crea intervalos." },
    ],
    explanation: "Llamar a `clearInterval(undefined)` o `clearInterval(null)` no suele lanzar error y es seguro.",
  },
  {
    code: "let n = 0;\nconst id = setInterval(() => {\n  n++;\n  if (n === 2) clearInterval(id);\n}, 300);",
    question: "¿Cuántas veces se ejecutará este callback antes de detenerse?",
    hint: "Se detiene cuando n alcanza 2.",
    options: [
      { text: "2 veces", correct: true, feedback: "✅ Corre cuando n pasa a 1 y cuando n pasa a 2 (donde llama a clearInterval(id))." },
      { text: "1 vez", correct: false, feedback: "❌ Al llegar a 1 no se cumple n === 2; se detiene al llegar a 2." },
      { text: "Infinitas veces", correct: false, feedback: "❌ Al llegar a 2 se detiene con clearInterval(id)." },
      { text: "0 veces", correct: false, feedback: "❌ Corre hasta n === 2." },
    ],
    explanation: "El callback corre dos veces y en la segunda llama a `clearInterval(id)`.",
  },
  {
    code: "setInterval(() => console.log('Sin ID'), 1000);",
    question: "⚠️ Caso trampa: ¿por qué es mala práctica dejar un `setInterval()` sin guardar su ID?",
    hint: "No tenés forma directa de detenerlo después con clearInterval().",
    options: [
      { text: "Porque perdés el ID para detenerlo con clearInterval() y sigue ejecutándose periódicamente", correct: true, feedback: "✅ Sin guardar el ID no podés detener fácilmente el intervalo cuando ya no sea necesario." },
      { text: "Porque nunca se ejecuta", correct: false, feedback: "❌ Sí se ejecuta periódicamente." },
      { text: "Porque se detiene solo tras 1 segundo", correct: false, feedback: "❌ No se detiene automáticamente tras 1 segundo." },
      { text: "Porque es inválido en JavaScript", correct: false, feedback: "❌ Es válido, pero difícil de detener sin su ID." },
    ],
    explanation: "Guardá el ID para poder detener el intervalo con `clearInterval(id)`.",
  },
  {
    code: "const idA = setInterval(fnA, 500);\nconst idB = setInterval(fnB, 500);\nclearInterval(idA);",
    question: "¿Qué pasa con `fnB` al llamar a `clearInterval(idA)`?",
    hint: "Cada intervalo tiene su propio ID.",
    options: [
      { text: "fnB continúa ejecutándose según su intervalo; solo se detiene idA", correct: true, feedback: "✅ clearInterval(idA) solo detiene el intervalo identificado por idA." },
      { text: "También se detiene idB", correct: false, feedback: "❌ idB tiene otro ID y no se ve afectado por clearInterval(idA)." },
      { text: "fnA pasa a ejecutar fnB", correct: false, feedback: "❌ No altera las funciones callback." },
      { text: "Se reinician ambos intervalos", correct: false, feedback: "❌ Solo cancela idA." },
    ],
    explanation: "Cada `setInterval()` genera un ID independiente; `clearInterval(idA)` no detiene `idB`.",
  },
  {
    code: "// Limpieza en un efecto o controlador al desmontar/cerrar:\nuseEffect(() => {\n  const id = setInterval(tick, 1000);\n  return () => clearInterval(id);\n}, []);",
    question: "¿Qué problema previene `return () => clearInterval(id)`?",
    hint: "Evita que el intervalo siga corriendo después de desmontar o limpiar.",
    options: [
      { text: "Evita ejecuciones periódicas huérfanas o tardías tras desmontar o limpiar el recurso", correct: true, feedback: "✅ Limpiar con clearInterval(id) evita que el intervalo siga corriendo cuando el componente ya no está activo." },
      { text: "Acelera el intervalo a 1 ms", correct: false, feedback: "❌ No modifica el intervalo en ms." },
      { text: "Convierte el intervalo en una Promise", correct: false, feedback: "❌ No cambia el tipo de retorno del intervalo." },
      { text: "Es un error de sintaxis", correct: false, feedback: "❌ Es una práctica estándar de limpieza." },
    ],
    explanation: "Limpiar el intervalo al desmontar o cerrar evita trabajo innecesario o referencias a estados obsoletos.",
  },
  {
    code: "const tId = setTimeout(() => console.log('Hola'), 1000);\nclearInterval(tId);",
    question: "⚠️ Caso trampa: ¿qué función se recomienda para cancelar un temporizador creado con `setTimeout()`?",
    hint: "clearTimeout() para setTimeout(); clearInterval() para setInterval().",
    options: [
      { text: "clearTimeout(tId)", correct: true, feedback: "✅ Para setTimeout() corresponde usar clearTimeout(tId)." },
      { text: "clearInterval() es obligatoria para todo", correct: false, feedback: "❌ Para setTimeout() la función correspondiente es clearTimeout()." },
      { text: "resetTimeout(tId)", correct: false, feedback: "❌ resetTimeout no existe." },
      { text: "cancelTimer(tId)", correct: false, feedback: "❌ cancelTimer no existe." },
    ],
    explanation: "Mantené la correspondencia clara: `clearTimeout()` con `setTimeout()` y `clearInterval()` con `setInterval()`.",
  },
  {
    code: "let intervalId = null;\nfunction start() {\n  if (intervalId !== null) return;\n  intervalId = setInterval(step, 500);\n}",
    question: "¿Qué previene la guarda `if (intervalId !== null) return;` antes de llamar a `setInterval`?",
    hint: "Evita crear múltiples intervalos duplicados si el usuario pulsa Iniciar varias veces.",
    options: [
      { text: "Evita crear intervalos duplicados paralelos si ya hay uno activo", correct: true, feedback: "✅ Verificar si ya existe un intervalo activo evita iniciar múltiples ciclos superpuestos difíciles de detener." },
      { text: "Evita que step se ejecute alguna vez", correct: false, feedback: "❌ Cuando intervalId es null, sí crea el intervalo y ejecuta step." },
      { text: "Convierte 500 ms en 5000 ms", correct: false, feedback: "❌ No cambia el intervalo en ms." },
      { text: "Elimina la variable intervalId", correct: false, feedback: "❌ Conserva y asigna intervalId." },
    ],
    explanation: "Evitar intervalos duplicados es clave para no dejar ciclos paralelos sin control.",
  },
  {
    code: "console.log(typeof clearInterval);",
    question: "¿Qué devuelve `typeof clearInterval`?",
    hint: "Es una función.",
    options: [
      { text: '"function"', correct: true, feedback: '✅ clearInterval es una función, por lo que typeof devuelve "function".' },
      { text: '"number"', correct: false, feedback: "❌ El ID es numérico, pero clearInterval es una función." },
      { text: '"undefined"', correct: false, feedback: "❌ clearInterval está definida como función." },
      { text: '"object"', correct: false, feedback: "❌ Es una función." },
    ],
    explanation: "`typeof clearInterval` es `\"function\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás clearInterval(): IDs de intervalo, retorno undefined, limpieza y prevención de duplicados." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de limpieza o duplicados que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá iniciar y detener intervalos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: clearInterval(id) detiene un setInterval(), devuelve undefined y requiere guardar el ID." };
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

function TimerClearIntervalChallenge() {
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
  clearInterval: {
    emoji: "⏹️",
    title: "clearInterval()",
    desc: "detiene un intervalo repetitivo creado con setInterval() mediante su ID",
    color: "#4ade80",
    code: 'const id = setInterval(() => console.log("Tick"), 1000);\nclearInterval(id);',
    role: "Centro de esta página: cancela las futuras ejecuciones periódicas asociadas al ID de un intervalo.",
    extremo: "DETENER INTERVALO",
    accion: "CANCELA REPETICIÓN",
    retorno: "undefined",
    muta: "NO",
    costo: "O(1)",
  },
  setInterval: {
    emoji: "🔁",
    title: "setInterval()",
    desc: "crea un intervalo repetitivo y devuelve el ID necesario para frenarlo",
    color: "#38bdf8",
    code: 'const id = setInterval(callback, 1000);',
    role: "Inicia el ciclo periódico y entrega el identificador que clearInterval() recibe para detenerlo.",
    extremo: "CREACIÓN DE CICLO",
    accion: "REPITE Y RETORNA ID",
    retorno: "IntervalID",
    muta: "NO",
    costo: "Periódico (Event Loop)",
  },
  clearTimeout: {
    emoji: "🛑",
    title: "clearTimeout()",
    desc: "cancela un temporizador único creado con setTimeout()",
    color: "#fbbf24",
    code: 'const tId = setTimeout(callback, 1000);\nclearTimeout(tId);',
    role: "Función hermana para cancelar temporizadores de una sola ejecución creados con setTimeout().",
    extremo: "CANCELAR RETARDO ÚNICO",
    accion: "ANULA TIMEOUT",
    retorno: "undefined",
    muta: "NO",
    costo: "O(1)",
  },
  cleanup: {
    emoji: "🧹",
    title: "Limpieza / Ciclo de vida",
    desc: "detiene intervalos al cumplirse una condición o salir de la vista",
    color: "#c084fc",
    code: 'return () => clearInterval(id); // limpia al desmontar o cerrar',
    role: "Evita que los intervalos queden corriendo en segundo plano cuando ya no son necesarios.",
    extremo: "GESTIÓN DE RECURSOS",
    accion: "EVITA CICLOS HUÉRFANOS",
    retorno: "Patrón de limpieza",
    muta: "NO",
    costo: "O(1)",
  },
};

function TimerClearIntervalConceptMap() {
  const [selected, setSelected] = useState("clearInterval");

  const positions = {
    clearInterval: { x: 330, y: 170 },
    setInterval: { x: 40, y: 20 },
    clearTimeout: { x: 620, y: 20 },
    cleanup: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "clearIntervalConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-si", target: "setInterval", sh: "l", th: "b", label: "detiene ID de setInterval", color: "#38bdf8", animated: true },
    { id: "e-ct", target: "clearTimeout", sh: "r", th: "b", label: "par para setTimeout", color: "#fbbf24" },
    { id: "e-cl", target: "cleanup", sh: "b", th: "t", label: "evita intervalos huérfanos", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "clearInterval",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "clearInterval" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:timer-clearinterval") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:timer-clearinterval", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre clearInterval() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function TimerClearIntervalPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⏹️</div>
        <div>
          <span className="push-hero-badge">📄 Temporizadores</span>
          <h1 className="push-hero-title">clearInterval()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>clearInterval()</code> es una función de temporizador que <strong>cancela una acción repetitiva</strong> programada previamente mediante <code>setInterval()</code>, identificándola mediante el <code>intervalID</code> devuelto al crearla, e impide que se realicen nuevas ejecuciones periódicas de su <code>callback</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el mecanismo para detener un ciclo periódico iniciado con <code>setInterval()</code>. Recibe el identificador del intervalo, cancela futuras repeticiones y devuelve <code>undefined</code>.
        </p>
        <CodeBlock code={'const intervalId = setInterval(() => {\n  console.log("Pulso periódico");\n}, 1000);\n\n// Detiene el intervalo cuando ya no se necesita:\nclearInterval(intervalId);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Detener un cronómetro, cuenta regresiva o actualización periódica cuando llega a su fin o el usuario lo pausa.</li>
          <li>Evitar intervalos huérfanos o fugas de actividad al desmontar componentes o cambiar de vista.</li>
          <li>Frenar consultas o verificaciones periódicas una vez obtenida la respuesta o cumplida la condición.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe el identificador <code>intervalID</code> devuelto por <code>setInterval()</code> y desactiva el intervalo correspondiente en el entorno. A partir de esa llamada, no se programan nuevas ejecuciones periódicas del <code>callback</code> y la función retorna <code>undefined</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>intervalID</code></p>
            <p className="param-note">
              Identificador del intervalo que se desea detener, obtenido previamente al llamar a <code>setInterval()</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>undefined</code></p>
            <p className="param-note">
              No devuelve un valor de confirmación; su retorno es <code>undefined</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Iniciá el intervalo y presioná <strong>Llamar clearInterval(id)</strong> para detener los pulsos periódicos.
        </p>
        <TimerClearIntervalSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <TimerClearIntervalExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de frenado de intervalo</h3>
        <TimerClearIntervalDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Detener una cuenta regresiva al llegar a cero</h4>
            <CodeBlock code={'let restante = 5;\nconst timer = setInterval(() => {\n  restante--;\n  if (restante <= 0) {\n    clearInterval(timer);\n  }\n}, 1000);'} />
          </div>
          <div className="example-item">
            <h4>2. Evitar intervalos duplicados antes de iniciar</h4>
            <CodeBlock code={'let pollId = null;\n\nfunction startPolling() {\n  if (pollId !== null) return;\n  pollId = setInterval(checkStatus, 2000);\n}\n\nfunction stopPolling() {\n  clearInterval(pollId);\n  pollId = null;\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: no guardar el ID ni limpiar al salir</h4>
            <CodeBlock code={'// Guardá siempre intervalId para poder frenarlo con clearInterval(intervalId)\n// cuando termine la tarea o se limpie el contexto.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar detener intervalos al desmontar o cerrar</strong>
              Un intervalo activo sin <code>clearInterval(id)</code> sigue corriendo y puede disparar callbacks sobre elementos ya removidos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Iniciar múltiples intervalos sin limpiar el anterior</strong>
              Si se llama varias veces a <code>setInterval()</code> sin guardar o detener el previo, se acumulan ciclos paralelos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que devuelve un booleano</strong>
              <code>clearInterval()</code> devuelve <code>undefined</code>; no retorna <code>true</code> o <code>false</code> según haya cancelado algo.
            </div>
          </div>
        </div>

        <TimerClearIntervalChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Cronómetros y temporizadores de sesión:</strong> detener el conteo al pausar, finalizar o resetear.</li>
          <li><Briefcase size={14} /> <strong>Verificación periódica hasta éxito:</strong> frenar el intervalo en cuanto se completa la condición esperada.</li>
          <li><Briefcase size={14} /> <strong>Limpieza de recursos en UI:</strong> cancelar intervalos activos cuando el usuario abandona la vista.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <TimerClearIntervalConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>clearInterval(id)</code> es como <strong>apagar definitivamente una alarma repetitiva</strong>: la alarma deja de sonar cada X minutos y ya no vuelve a programarse hasta que decidas encenderla de nuevo.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/clearInterval" target="_blank" rel="noreferrer">
              clearInterval()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/setInterval" target="_blank" rel="noreferrer">
              setInterval()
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