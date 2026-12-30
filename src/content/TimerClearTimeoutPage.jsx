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
import "./TimerClearTimeoutPage.css";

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
function ClearFlowNode({ data }) {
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

function ClearConceptNode({ data }) {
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

const nodeTypes = { clearFlow: ClearFlowNode, clearConcept: ClearConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
function TimerClearTimeoutSimulator() {
  const [delayMs, setDelayMs] = useState(1500);
  const [phase, setPhase] = useState("idle"); // idle | pending | cleared | fired
  const [timerId, setTimerId] = useState(null);
  const [logText, setLogText] = useState(
    'Programá un temporizador y hacé clic en "Llamar clearTimeout(id)" antes de que venza el tiempo para evitar que corra el callback.'
  );
  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const stopNative = () => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const armTimer = () => {
    stopNative();
    setPhase("pending");
    const id = window.setTimeout(() => {
      timeoutRef.current = null;
      setPhase("fired");
      setLogText(`El temporizador #${id} cumplió ${delayMs} ms y ejecutó su callback (ya no fue cancelado a tiempo).`);
    }, delayMs);
    timeoutRef.current = id;
    setTimerId(id);
    setLogText(`Temporizador programado con ID = ${id} (${delayMs} ms). Podés cancelarlo con clearTimeout(${id}).`);
  };

  const cancelNow = () => {
    if (phase === "pending" && timerId !== null) {
      stopNative();
      setPhase("cleared");
      setLogText(`clearTimeout(${timerId}) ejecutado a tiempo: el callback pendiente fue cancelado y no se disparará.`);
    } else if (phase === "fired") {
      setLogText(`clearTimeout(${timerId ?? "id"}) llamado tras ejecutarse el callback: no revierte una tarea ya corrida.`);
    } else {
      setLogText("No hay un temporizador pendiente activo en este momento.");
    }
  };

  const resetAll = () => {
    stopNative();
    setPhase("idle");
    setTimerId(null);
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {[800, 1500, 2500].map((ms) => (
            <button
              key={ms}
              className={`fe-pill-btn ${delayMs === ms ? "active" : ""}`}
              onClick={() => setDelayMs(ms)}
            >
              {ms} ms
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>clearTimeout({timerId !== null ? timerId : "timerId"})</code>
          </div>

          <div className="ct-eval-card">
            <div className="ct-value-display">
              <span className="ct-value-raw">
                timerId: {timerId !== null ? timerId : "ninguno"}
              </span>
              <span className="ct-value-type">
                retardo configurado: {delayMs} ms · retorno de clearTimeout(): undefined
              </span>
            </div>
            <div
              className={`state-value state-badge ${
                phase === "pending"
                  ? "ct-pending"
                  : phase === "cleared"
                    ? "ct-cleared"
                    : phase === "fired"
                      ? "ct-fired"
                      : ""
              }`}
            >
              {phase === "pending"
                ? "⏳ ARMADO"
                : phase === "cleared"
                  ? "✅ CANCELADO"
                  : phase === "fired"
                    ? "🔔 YA CORRIÓ"
                    : "💤 LIBRE"}
            </div>
          </div>

          <div className="ct-checks-row">
            <div className={`ct-check-pill ${phase === "pending" ? "warn" : phase === "cleared" ? "pass" : "info"}`}>
              <span className="ct-check-label">1. Temporizador</span>
              <span className="ct-check-val">{timerId !== null ? `ID #${timerId}` : "Sin ID"}</span>
            </div>
            <div className={`ct-check-pill ${phase === "cleared" ? "pass" : "info"}`}>
              <span className="ct-check-label">2. Callback</span>
              <span className="ct-check-val">
                {phase === "cleared" ? "No ejecutado" : phase === "fired" ? "Ejecutado" : "En espera"}
              </span>
            </div>
            <div className="ct-check-pill pass">
              <span className="ct-check-label">3. Retorno</span>
              <span className="ct-check-val">undefined</span>
            </div>
          </div>

          <div className="ct-controls-bar">
            <label className="muted" htmlFor="ct-delay-select">Ventana:</label>
            <select
              id="ct-delay-select"
              className="ct-select"
              value={delayMs}
              onChange={(e) => setDelayMs(Number(e.target.value))}
            >
              <option value={800}>800 ms</option>
              <option value={1500}>1500 ms</option>
              <option value={2500}>2500 ms</option>
            </select>

            <button className="sim-btn-primary" onClick={armTimer}>
              <Play size={14} /> Programar setTimeout()
            </button>
            <button className="sim-btn-ghost" onClick={cancelNow}>
              <X size={14} /> Llamar clearTimeout(id)
            </button>
            <button className="sim-btn-ghost" onClick={resetAll}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="ct-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${phase === "cleared" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de cancelación</div>
          <div className="pop-return-value">
            {phase === "cleared" ? `Temporizador #${timerId} cancelado` : "undefined"}
          </div>
          <div className="pop-return-type">
            <code>clearTimeout(timeoutID)</code> no devuelve un booleano de éxito; cancela el temporizador identificado por <code>timeoutID</code> y devuelve <code>undefined</code>.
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
                ? "ct-pending"
                : phase === "cleared"
                  ? "ct-cleared"
                  : phase === "fired"
                    ? "ct-fired"
                    : ""
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 13 }}
          >
            {phase.toUpperCase()}
          </motion.span>
          <span className="state-desc">Estado del temporizador.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetro</span>
          <span className="state-value" style={{ fontSize: 13 }}>timeoutID</span>
          <span className="state-desc">ID devuelto por setTimeout().</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value" style={{ fontSize: 12 }}>undefined</span>
          <span className="state-desc">No retorna confirmación.</span>
        </div>
        <div className="state-card">
          <span className="state-label">par</span>
          <span className="state-value" style={{ fontSize: 12 }}>setTimeout</span>
          <span className="state-desc">Función complementaria.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · guardar el ID al programar", line: "const timerId = setTimeout(callback, 1000); // guardamos timerId" },
  { tag: "paso 2 · detectar necesidad de cancelar", line: "// por ejemplo: nuevo evento del usuario, limpieza o cambio de vista" },
  { tag: "paso 3 · invocar clearTimeout(timerId)", line: "clearTimeout(timerId); // anula el temporizador pendiente" },
  { tag: "paso 4 · evitar ejecución del callback", line: "// el callback ya no será invocado y clearTimeout() retorna undefined" },
];

function TimerClearTimeoutExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["c1", "c2", "c3", "c4"];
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
      id: "c1", type: "clearFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · GUARDAR ID", title: "Conservar timeoutID", desc: "Almacena el ID retornado por setTimeout()", color: "#38bdf8", state: stateOf("c1") },
    },
    {
      id: "c2", type: "clearFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CONDICIÓN", title: "Decidir cancelar antes del disparo", desc: "Nueva interacción, cancelación o limpieza", color: "#fbbf24", state: stateOf("c2") },
    },
    {
      id: "c3", type: "clearFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CANCELAR", title: "clearTimeout(timeoutID)", desc: "Desactiva el temporizador registrado", color: "#f87171", state: stateOf("c3") },
    },
    {
      id: "c4", type: "clearFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RESULTADO", title: "Callback omitido · undefined", desc: "La tarea diferida no se ejecuta", color: "#4ade80", state: stateOf("c4") },
    },
  ];

  const edges = [
    ["c1", "c2", "ID disponible"],
    ["c2", "c3", "cancelar a tiempo"],
    ["c3", "c4", "temporizador anulado"],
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
          <div className="exec-code-header">🖥️ Lógica de cancelación con clearTimeout()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de cancelación."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · el callback queda cancelado antes de dispararse"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE ANULACIÓN DE TEMPORIZADOR
   ══════════════════════════════════════════════ */
function TimerClearTimeoutDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Cancelando…" : "Simular clearTimeout(id)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">⏳ PENDIENTE</span>
            <span className="mut-side-title">id = setTimeout(fn, 1000)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>fn() programada para correr</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">clearTimeout(id)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🛑 CANCELADA" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">callback no se ejecuta</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resultado</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? "fn() anulada" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular clearTimeout(id) para ver cómo se anula un temporizador pendiente."}
        {phase === "running" && "⚙️ Buscando el temporizador por ID y cancelando su disparo…"}
        {phase === "done" && "✅ Temporizador cancelado: fn() no se ejecutará."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const id = setTimeout(() => console.log('Hola'), 1000);\nclearTimeout(id);",
    question: "¿Qué argumento recibe `clearTimeout()`?",
    hint: "Recibe el identificador devuelto previamente por setTimeout().",
    options: [
      { text: "El identificador (timeoutID) devuelto por setTimeout()", correct: true, feedback: "✅ clearTimeout(id) recibe el ID que devolvió setTimeout()." },
      { text: "La función callback directamente", correct: false, feedback: "❌ No recibe la función; recibe el ID del temporizador." },
      { text: "El número de milisegundos del retardo", correct: false, feedback: "❌ No recibe milisegundos; recibe el ID del temporizador." },
      { text: "No recibe ningún argumento", correct: false, feedback: "❌ Requiere el ID del temporizador que se desea cancelar." },
    ],
    explanation: "`clearTimeout(timeoutID)` identifica qué temporizador cancelar mediante el ID retornado por `setTimeout()`.",
  },
  {
    code: "const id = setTimeout(() => {}, 500);\nconst ret = clearTimeout(id);\nconsole.log(ret);",
    question: "¿Qué devuelve `clearTimeout(id)`?",
    hint: "Devuelve undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ clearTimeout() devuelve undefined." },
      { text: "true si canceló y false si no", correct: false, feedback: "❌ No devuelve un booleano; devuelve undefined." },
      { text: "El ID cancelado", correct: false, feedback: "❌ Devuelve undefined." },
      { text: "Una Promise", correct: false, feedback: "❌ Es síncrono y devuelve undefined." },
    ],
    explanation: "`clearTimeout()` no retorna un booleano ni el ID; su valor de retorno es `undefined`.",
  },
  {
    code: "clearTimeout(undefined);\nclearTimeout(null);",
    question: "⚠️ Caso trampa: ¿qué pasa al llamar a `clearTimeout(undefined)` o `clearTimeout(null)`?",
    hint: "En entornos estándar, pasar undefined o null no suele lanzar un error fatal y simplemente no cancela ningún temporizador activo.",
    options: [
      { text: "No lanza error en condiciones normales y simplemente no cancela ningún temporizador", correct: true, feedback: "✅ Pasar undefined o null a clearTimeout() no suele lanzar excepción y no afecta temporizadores válidos." },
      { text: "Lanza un TypeError que detiene todo el script", correct: false, feedback: "❌ En los motores y navegadores estándar, clearTimeout(undefined) o clearTimeout(null) es un no-op seguro." },
      { text: "Cancela todos los temporizadores de la página", correct: false, feedback: "❌ Solo afecta al ID correspondiente si existe; undefined/null no cancela todos." },
      { text: "Crea un nuevo temporizador de 0 ms", correct: false, feedback: "❌ No crea temporizadores." },
    ],
    explanation: "Pasar `undefined` o `null` a `clearTimeout()` es seguro en la práctica y no cancela otros temporizadores.",
  },
  {
    code: "// Supongamos que el timeout de 100 ms ya corrió y mostró 'Listo'\n// y luego llamamos a clearTimeout(id)",
    question: "¿Qué ocurre si llamás a `clearTimeout(id)` después de que el callback ya se ejecutó?",
    hint: "La tarea ya se disparó; clearTimeout() no revierte lo ya ejecutado.",
    options: [
      { text: "No revierte la ejecución ya ocurrida; es seguro llamarlo sin deshacer el efecto", correct: true, feedback: "✅ Si el callback ya corrió, clearTimeout(id) no deshace lo ejecutado ni suele causar error." },
      { text: "Vuelve atrás el estado de la aplicación", correct: false, feedback: "❌ clearTimeout() no deshace cambios ya ejecutados por el callback." },
      { text: "Vuelve a ejecutar el callback una vez más", correct: false, feedback: "❌ No vuelve a ejecutarlo." },
      { text: "Cierra la pestaña", correct: false, feedback: "❌ No cierra la pestaña." },
    ],
    explanation: "Llamar a `clearTimeout(id)` tras dispararse el temporizador es inocuo, pero no revierte el callback ya corrido.",
  },
  {
    code: "let timer;\nfunction onInput() {\n  clearTimeout(timer);\n  timer = setTimeout(() => buscar(), 300);\n}",
    question: "¿Qué patrón implementa este fragmento al limpiar `timer` antes de reasignar `setTimeout`?",
    hint: "Reinicia la espera cada vez que llega una nueva entrada hasta que haya pausa.",
    options: [
      { text: "Debounce (esperar a que cese la actividad por un tiempo antes de ejecutar)", correct: true, feedback: "✅ Cancelar y reprogramar en cada evento es el patrón clásico de debounce." },
      { text: "Recursión infinita síncrona", correct: false, feedback: "❌ No es una recursión síncrona; reprograma el retardo ante cada evento." },
      { text: "Promesa con allSettled", correct: false, feedback: "❌ No usa Promises." },
      { text: "Clonación profunda de objetos", correct: false, feedback: "❌ Gestiona temporizadores de ejecución diferida." },
    ],
    explanation: "Hacer `clearTimeout(timer)` seguido de `timer = setTimeout(...)` reinicia el contador en cada evento (debounce).",
  },
  {
    code: "setTimeout(() => console.log('Anónimo'), 1000);\n// No guardamos el valor de retorno en ninguna variable",
    question: "⚠️ Caso trampa: si no guardaste el retorno de `setTimeout()`, ¿podés cancelar ese temporizador luego con `clearTimeout()`?",
    hint: "Necesitás el ID que devolvió setTimeout().",
    options: [
      { text: "No, porque no conservaste el ID del temporizador", correct: true, feedback: "✅ Sin el ID retornado por setTimeout(), no tenés la referencia para cancelarlo con clearTimeout()." },
      { text: "Sí, llamando clearTimeout() sin argumentos", correct: false, feedback: "❌ clearTimeout() sin argumentos no conoce qué temporizador cancelar." },
      { text: "Sí, pasando el string 'Anónimo'", correct: false, feedback: "❌ Se requiere el ID del temporizador, no el texto del log." },
      { text: "Sí, llamando clearTimeout(0) siempre cancela el último", correct: false, feedback: "❌ No se debe asumir que un número fijo como 0 cancele cualquier temporizador." },
    ],
    explanation: "Siempre guardá el ID devuelto por `setTimeout()` si necesitás cancelarlo más adelante.",
  },
  {
    code: "const id1 = setTimeout(fnA, 1000);\nconst id2 = setTimeout(fnB, 1000);\nclearTimeout(id1);",
    question: "¿Qué pasa con `fnB` cuando cancelás `id1`?",
    hint: "Cada llamada a setTimeout() genera su propio ID independiente.",
    options: [
      { text: "fnB sigue programada y se ejecutará normalmente; solo se cancela id1", correct: true, feedback: "✅ clearTimeout(id1) solo cancela el temporizador con identificador id1." },
      { text: "También se cancela id2", correct: false, feedback: "❌ id2 tiene su propio identificador y no es afectado por clearTimeout(id1)." },
      { text: "fnA y fnB se intercambian", correct: false, feedback: "❌ No intercambia funciones." },
      { text: "Se cancelan todos los temporizadores del documento", correct: false, feedback: "❌ Solo cancela id1." },
    ],
    explanation: "Cada `setTimeout()` produce un ID distinto; cancelar `id1` deja intacto `id2`.",
  },
  {
    code: "// En un componente o controlador que se destruye/limpia:\nuseEffect(() => {\n  const id = setTimeout(hacerAlgo, 2000);\n  return () => clearTimeout(id);\n}, []);",
    question: "¿Por qué se devuelve `() => clearTimeout(id)` en la limpieza de este efecto?",
    hint: "Evita que el temporizador dispare callbacks obsoletos tras desmontar o limpiar.",
    options: [
      { text: "Para limpiar el temporizador pendiente si el componente se desmonta o re-ejecuta el efecto", correct: true, feedback: "✅ Limpiar en el cleanup evita callbacks tardíos cuando el componente ya no está activo." },
      { text: "Para convertir setTimeout en setInterval", correct: false, feedback: "❌ No cambia setTimeout a setInterval." },
      { text: "Para duplicar el retardo a 4000 ms", correct: false, feedback: "❌ Cancela el temporizador pendiente al limpiar." },
      { text: "Porque React prohíbe usar setTimeout sin return", correct: false, feedback: "❌ Es una buena práctica de limpieza de recursos, no una prohibición sintáctica." },
    ],
    explanation: "Limpiar temporizadores en el cleanup previene ejecuciones tardías sobre componentes o estados ya descartados.",
  },
  {
    code: "const id = setInterval(() => console.log('Tick'), 500);\nclearTimeout(id);",
    question: "⚠️ Caso trampa: ¿qué función se recomienda para cancelar un temporizador creado con `setInterval()`?",
    hint: "Cada temporizador tiene su función clear correspondiente: clearInterval() para setInterval().",
    options: [
      { text: "clearInterval(id)", correct: true, feedback: "✅ Para setInterval() corresponde usar clearInterval(id) (aunque en algunos entornos compartan numeración, usar clearInterval es la práctica clara y estándar)." },
      { text: "clearTimeout() es la única forma válida en todos los entornos", correct: false, feedback: "❌ El par estándar de setInterval() es clearInterval()." },
      { text: "stopInterval(id)", correct: false, feedback: "❌ stopInterval no es una función estándar de JavaScript." },
      { text: "delete id", correct: false, feedback: "❌ delete no detiene un intervalo programado." },
    ],
    explanation: "Usá `clearTimeout()` para `setTimeout()` y `clearInterval()` para `setInterval()` para mantener el código claro y estándar.",
  },
  {
    code: "console.log(typeof clearTimeout);",
    question: "¿Qué devuelve `typeof clearTimeout` en un entorno JavaScript estándar?",
    hint: "Es una función.",
    options: [
      { text: '"function"', correct: true, feedback: '✅ clearTimeout es una función, por lo que typeof devuelve "function".' },
      { text: '"undefined"', correct: false, feedback: "❌ clearTimeout está definida como función." },
      { text: '"number"', correct: false, feedback: "❌ El ID es numérico, pero clearTimeout en sí es una función." },
      { text: '"object"', correct: false, feedback: "❌ Es una función." },
    ],
    explanation: "`typeof clearTimeout` es `\"function\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás clearTimeout(): IDs de temporizador, retorno undefined, debounce y limpieza." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de limpieza o IDs que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá cancelar temporizadores en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: clearTimeout(id) recibe el ID de setTimeout(), devuelve undefined y evita que corra el callback." };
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

function TimerClearTimeoutChallenge() {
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
  clearTimeout: {
    emoji: "🛑",
    title: "clearTimeout()",
    desc: "cancela un temporizador creado con setTimeout() mediante su ID",
    color: "#4ade80",
    code: 'const id = setTimeout(() => console.log("No corre"), 1000);\nclearTimeout(id);',
    role: "Centro de esta página: anula un temporizador pendiente antes de que se ejecute su callback.",
    extremo: "CANCELACIÓN",
    accion: "ANULA TEMPORIZADOR",
    retorno: "undefined",
    muta: "NO",
    costo: "O(1)",
  },
  setTimeout: {
    emoji: "⏳",
    title: "setTimeout()",
    desc: "programa una ejecución diferida única y devuelve el ID",
    color: "#38bdf8",
    code: 'const id = setTimeout(callback, 1000);',
    role: "Crea el temporizador y entrega el identificador que clearTimeout() necesita para cancelarlo.",
    extremo: "CREACIÓN DE RETARDO",
    accion: "PROGRAMA Y RETORNA ID",
    retorno: "TimerID",
    muta: "NO",
    costo: "Asíncrono (Event Loop)",
  },
  clearInterval: {
    emoji: "⏹️",
    title: "clearInterval()",
    desc: "detiene un intervalo periódico creado con setInterval()",
    color: "#fbbf24",
    code: 'const intId = setInterval(() => console.log("Tick"), 1000);\nclearInterval(intId);',
    role: "Función análoga para detener repeticiones periódicas iniciadas con setInterval().",
    extremo: "DETENER INTERVALO",
    accion: "CANCELA REPETICIÓN",
    retorno: "undefined",
    muta: "NO",
    costo: "O(1)",
  },
  cleanup: {
    emoji: "🧹",
    title: "Limpieza / Debounce",
    desc: "evita ejecuciones obsoletas o reinicia retardos ante nuevos eventos",
    color: "#c084fc",
    code: 'clearTimeout(pendingId);\npendingId = setTimeout(runTask, 250);',
    role: "Caso de uso principal: cancelar una espera anterior cuando llega un nuevo evento o se limpia el contexto.",
    extremo: "CONTROL DE FLUJO",
    accion: "PREVIENE EJECUCIÓN TARDÍA",
    retorno: "Patrón de código",
    muta: "NO",
    costo: "O(1)",
  },
};

function TimerClearTimeoutConceptMap() {
  const [selected, setSelected] = useState("clearTimeout");

  const positions = {
    clearTimeout: { x: 330, y: 170 },
    setTimeout: { x: 40, y: 20 },
    clearInterval: { x: 620, y: 20 },
    cleanup: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "clearConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-st", target: "setTimeout", sh: "l", th: "b", label: "cancela ID de setTimeout", color: "#38bdf8", animated: true },
    { id: "e-ci", target: "clearInterval", sh: "r", th: "b", label: "análogo para intervalos", color: "#fbbf24" },
    { id: "e-cl", target: "cleanup", sh: "b", th: "t", label: "base de debounce y cleanup", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "clearTimeout",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "clearTimeout" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:timer-cleartimeout") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:timer-cleartimeout", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre clearTimeout() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function TimerClearTimeoutPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🛑</div>
        <div>
          <span className="push-hero-badge">📄 Temporizadores</span>
          <h1 className="push-hero-title">clearTimeout()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>clearTimeout()</code> es una función de temporizador que <strong>cancela un temporizador</strong> establecido previamente mediante una llamada a <code>setTimeout()</code>, identificándolo mediante el <code>timeoutID</code> devuelto al crearlo, e impide que se ejecute su función <code>callback</code> si aún no ha ocurrido.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el mecanismo de cancelación asociado a <code>setTimeout()</code>. Permite anular una tarea programada antes de que venza su retardo o antes de que su <code>callback</code> sea ejecutado, devolviendo <code>undefined</code>.
        </p>
        <CodeBlock code={'const timerId = setTimeout(() => {\n  console.log("Este mensaje no aparecerá");\n}, 1000);\n\nclearTimeout(timerId);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Reiniciar o cancelar esperas diferidas en patrones como <em>debounce</em> (por ejemplo, al escribir en un buscador).</li>
          <li>Evitar que se ejecuten acciones programadas si el usuario cancela, cierra un modal o cambia de vista.</li>
          <li>Limpiar temporizadores pendientes durante el desmontaje de componentes o limpieza de recursos.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe el identificador <code>timeoutID</code> devuelto por <code>setTimeout()</code> y desactiva ese temporizador programado en el entorno. Si el temporizador aún no se ha disparado, su <code>callback</code> no se ejecutará; si ya se disparó o el ID no corresponde a un temporizador pendiente, no revierte lo ya ejecutado y retorna <code>undefined</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>timeoutID</code></p>
            <p className="param-note">
              Identificador del temporizador que se desea cancelar, obtenido previamente al llamar a <code>setTimeout()</code>.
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
          Programá un temporizador y presioná <strong>Llamar clearTimeout(id)</strong> antes de que venza para cancelarlo.
        </p>
        <TimerClearTimeoutSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <TimerClearTimeoutExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de anulación de temporizador</h3>
        <TimerClearTimeoutDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Cancelar una notificación o acción diferida</h4>
            <CodeBlock code={'const hideAlertId = setTimeout(() => {\n  ocultarBanner();\n}, 3000);\n\n// Si el usuario hace clic en "Mantener visible":\nclearTimeout(hideAlertId);'} />
          </div>
          <div className="example-item">
            <h4>2. Reprogramar retardo (debounce) al teclear</h4>
            <CodeBlock code={'let searchTimer;\n\nfunction onSearchInput(texto) {\n  clearTimeout(searchTimer);\n  searchTimer = setTimeout(() => {\n    ejecutarBusqueda(texto);\n  }, 350);\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: no guardar el ID que devuelve setTimeout()</h4>
            <CodeBlock code={'// Sin guardar el ID no podés cancelarlo después:\n// setTimeout(() => guardar(), 2000);\n\n// Guardá siempre el ID:\nconst saveId = setTimeout(() => guardar(), 2000);\nclearTimeout(saveId);'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No conservar el ID devuelto por setTimeout()</strong>
              Si no guardás el identificador en una variable o referencia, no tendrás cómo cancelar ese temporizador más adelante.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que deshaga una tarea ya ejecutada</strong>
              <code>clearTimeout(id)</code> evita ejecuciones pendientes, pero no revierte cambios que ya ocurrieron si el callback corrió antes.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que devuelve un booleano</strong>
              <code>clearTimeout()</code> devuelve <code>undefined</code>; no indica mediante retorno booleano si canceló un temporizador.
            </div>
          </div>
        </div>

        <TimerClearTimeoutChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Filtros o búsquedas en tiempo real:</strong> cancelar el envío anterior mientras el usuario sigue escribiendo.</li>
          <li><Briefcase size={14} /> <strong>Cierre cancelable de avisos o menús:</strong> anular el cierre automático si el usuario interactúa con el elemento.</li>
          <li><Briefcase size={14} /> <strong>Limpieza de ciclos de vida:</strong> cancelar temporizadores pendientes al salir de una pantalla o desmontar un componente.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <TimerClearTimeoutConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>clearTimeout(id)</code> es como <strong>romper la nota recordatoria antes de que llegue su hora</strong>: si la tachás o rompés antes de que el reloj cumpla el tiempo, la tarea ya no se realiza cuando llegue ese momento.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/clearTimeout" target="_blank" rel="noreferrer">
              clearTimeout()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Window/setTimeout" target="_blank" rel="noreferrer">
              setTimeout()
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