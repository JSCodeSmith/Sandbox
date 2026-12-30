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
import "./FullscreenExitPage.css";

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
function ExitFlowNode({ data }) {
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

function ExitConceptNode({ data }) {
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

const nodeTypes = { exitFlow: ExitFlowNode, exitConcept: ExitConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
function FullscreenExitSimulator() {
  const stageRef = useRef(null);
  const [isNativeFs, setIsNativeFs] = useState(false);
  const [logText, setLogText] = useState(
    'Usá "Entrar a fullscreen" y luego "Llamar document.exitFullscreen()", o probá llamar a exitFullscreen() sin pantalla completa activa.'
  );
  const [tone, setTone] = useState("info");

  useEffect(() => {
    const onFsChange = () => {
      const active = document.fullscreenElement === stageRef.current || Boolean(document.fullscreenElement);
      setIsNativeFs(active);
      if (active) {
        setTone("pass");
        setLogText("Pantalla completa activa · document.fullscreenElement está definido.");
      } else {
        setTone("info");
        setLogText("Vista en ventana · document.fullscreenElement es null y se disparó fullscreenchange.");
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const enterFs = async () => {
    const el = stageRef.current;
    if (!el || typeof el.requestFullscreen !== "function") {
      setTone("warn");
      setLogText("requestFullscreen() no está disponible en este entorno.");
      return;
    }
    try {
      await el.requestFullscreen();
    } catch (err) {
      setTone("warn");
      setLogText(`No se pudo activar pantalla completa: ${err?.message || "solicitud denegada"}.`);
    }
  };

  const callExitFullscreen = async () => {
    if (!document.fullscreenElement) {
      setTone("warn");
      setLogText("No hay ningún elemento en pantalla completa (document.fullscreenElement === null); la Promise se rechaza.");
      return;
    }
    try {
      await document.exitFullscreen();
      setTone("pass");
      setLogText("Promise resuelta · se salió del modo pantalla completa y volvió a ventana.");
    } catch (err) {
      setTone("warn");
      setLogText(`exitFullscreen() rechazó la promesa: ${err?.message || "error"}.`);
    }
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>document.exitFullscreen()</code>
          </div>

          <div className="fe-exit-card">
            <div className="fe-exit-display">
              <span className="fe-exit-raw">
                fullscreenElement: {isNativeFs ? "activo" : "null"}
              </span>
              <span className="fe-exit-type">
                método de instancia en <code>document</code> · sin parámetros
              </span>
            </div>
            <div className={`state-value state-badge ${isNativeFs ? "fe-ok" : "fe-warn"}`}>
              {isNativeFs ? "⛶ EN FULLSCREEN" : "🪟 EN VENTANA"}
            </div>
          </div>

          <div className="fe-exit-checks">
            <div className={`fe-exit-pill ${isNativeFs ? "pass" : "warn"}`}>
              <span className="fe-exit-label">1. Estado previo</span>
              <span className="fe-exit-val">{isNativeFs ? "Fullscreen activo" : "Sin fullscreen"}</span>
            </div>
            <div className="fe-exit-pill info">
              <span className="fe-exit-label">2. Receptor</span>
              <span className="fe-exit-val">document</span>
            </div>
            <div className="fe-exit-pill pass">
              <span className="fe-exit-label">3. Retorno</span>
              <span className="fe-exit-val">Promise&lt;undefined&gt;</span>
            </div>
          </div>

          <div className="fe-exit-actions">
            {!isNativeFs ? (
              <button className="sim-btn-primary" onClick={enterFs}>
                <Play size={14} /> Entrar a fullscreen
              </button>
            ) : null}
            <button className="sim-btn-primary" onClick={callExitFullscreen}>
              <Play size={14} /> Llamar document.exitFullscreen()
            </button>
            <button
              className="sim-btn-ghost"
              onClick={() => {
                setTone("info");
                setLogText("Estado de simulación restablecido.");
              }}
            >
              <RotateCcw size={14} /> Restablecer mensaje
            </button>
          </div>

          <div ref={stageRef} className="fe-exit-stage">
            <div style={{ fontFamily: "ui-monospace, monospace", fontSize: 13 }}>
              Escenario de prueba: <strong>#exit-stage</strong> ·{" "}
              <code>document.fullscreenElement</code>:{" "}
              {isNativeFs ? "activo" : "null"}
            </div>
            {isNativeFs && (
              <button className="sim-btn-ghost" onClick={callExitFullscreen}>
                Salir ahora
              </button>
            )}
          </div>

          <div className="fe-args-line">{logText}</div>
        </div>

        <div className={`pop-return ${!isNativeFs && tone === "pass" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Comportamiento de salida</div>
          <div className="pop-return-value">Promise&lt;undefined&gt;</div>
          <div className="pop-return-type">
            Se llama sobre <code>document</code> (no sobre el elemento hijo) y restaura el layout normal del documento.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">vista</span>
          <motion.span
            key={String(isNativeFs)}
            className={`state-value ${isNativeFs ? "fe-ok" : "fe-warn"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 15 }}
          >
            {isNativeFs ? "FULLSCREEN" : "VENTANA"}
          </motion.span>
          <span className="state-desc">Modo actual del documento.</span>
        </div>
        <div className="state-card">
          <span className="state-label">objeto</span>
          <span className="state-value" style={{ fontSize: 14 }}>document</span>
          <span className="state-desc">Pertenece a Document.</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value" style={{ fontSize: 14 }}>Promise</span>
          <span className="state-desc">Resuelve al salir o rechaza si no aplica.</span>
        </div>
        <div className="state-card">
          <span className="state-label">evento</span>
          <span className="state-value" style={{ fontSize: 11 }}>fullscreenchange</span>
          <span className="state-desc">Disparado al restaurar la vista.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · verificar estado de pantalla completa", line: "// comprueba si el documento tiene un elemento activo en fullscreenElement" },
  { tag: "paso 2 · invocar document.exitFullscreen()", line: "await document.exitFullscreen(); // devuelve una Promise<undefined>" },
  { tag: "paso 3 · retirar elemento de la capa superior", line: "// remueve el elemento del top layer y limpia estilos de :fullscreen" },
  { tag: "paso 4 · actualizar fullscreenElement y emitir evento", line: "// fullscreenElement pasa a null y se dispara 'fullscreenchange'" },
];

function FullscreenExitExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["x1", "x2", "x3", "x4"];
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
      id: "x1", type: "exitFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · VERIFICAR", title: "Comprobar estado fullscreen", desc: "Evalúa si hay un elemento en pantalla completa", color: "#38bdf8", state: stateOf("x1") },
    },
    {
      id: "x2", type: "exitFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SOLICITUD", title: "document.exitFullscreen()", desc: "Inicia salida asíncrona y retorna Promise", color: "#fbbf24", state: stateOf("x2") },
    },
    {
      id: "x3", type: "exitFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RESTAURAR", title: "Salir de la capa superior", desc: "Devuelve el elemento a su flujo y layout normal", color: "#c084fc", state: stateOf("x3") },
    },
    {
      id: "x4", type: "exitFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · COMPLETAR", title: "fullscreenElement = null", desc: "Dispara fullscreenchange y resuelve la Promise", color: "#4ade80", state: stateOf("x4") },
    },
  ];

  const edges = [
    ["x1", "x2", "fullscreen activo"],
    ["x2", "x3", "restaurando vista"],
    ["x3", "x4", "notificación"],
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
          <div className="exec-code-header">🖥️ Lógica interna de Document.exitFullscreen()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo restaura la vista de ventana."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · restaura el documento y emite fullscreenchange"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SALIDA DE PANTALLA COMPLETA
   ══════════════════════════════════════════════ */
function FullscreenExitDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Saliendo…" : "Simular document.exitFullscreen()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">⛶ PANTALLA COMPLETA</span>
            <span className="mut-side-title">fullscreenElement === #player</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 14 }}>#player (en top layer)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">exitFullscreen()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🪟 MODO VENTANA" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">fullscreenElement === null</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">estado</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? "Vista normal restaurada" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular document.exitFullscreen() para ver la restauración a ventana."}
        {phase === "running" && "⚙️ Retirando el elemento de pantalla completa y restaurando la página…"}
        {phase === "done" && "✅ document.fullscreenElement vuelve a null y se dispara el evento fullscreenchange."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "await document.exitFullscreen();",
    question: "¿Sobre qué objeto se invoca `exitFullscreen()`?",
    hint: "Es un método de Document, no del elemento que entró en pantalla completa.",
    options: [
      { text: "document", correct: true, feedback: "✅ exitFullscreen() se llama sobre document (document.exitFullscreen())." },
      { text: "window", correct: false, feedback: "❌ No es un método de window; pertenece a Document." },
      { text: "navigator", correct: false, feedback: "❌ navigator no controla la salida de pantalla completa del documento." },
      { text: "console", correct: false, feedback: "❌ No pertenece a console." },
    ],
    explanation: "`Document.exitFullscreen()` se invoca siempre en `document`.",
  },
  {
    code: "const p = document.exitFullscreen();\nconsole.log(p instanceof Promise);",
    question: "¿Qué devuelve `document.exitFullscreen()`?",
    hint: "Al igual que requestFullscreen(), es asíncrono y retorna una Promise.",
    options: [
      { text: "true (devuelve una Promise)", correct: true, feedback: "✅ document.exitFullscreen() devuelve una Promise que se resuelve al salir del modo pantalla completa." },
      { text: "false", correct: false, feedback: "❌ Devuelve una Promise, no un booleano." },
      { text: "null", correct: false, feedback: "❌ document.fullscreenElement pasa a null, pero el método retorna una Promise." },
      { text: "undefined", correct: false, feedback: "❌ La Promise resuelve a undefined, pero lo que retorna la llamada es una Promise." },
    ],
    explanation: "`document.exitFullscreen()` retorna una `Promise`.",
  },
  {
    code: "// Cuando NO hay ningún elemento en pantalla completa:\nawait document.exitFullscreen();",
    question: "⚠️ Caso trampa: ¿qué pasa si llamás a `document.exitFullscreen()` cuando no hay pantalla completa activa?",
    hint: "Si el documento no está en pantalla completa, la Promise es rechazada.",
    options: [
      { text: "La Promise se rechaza", correct: true, feedback: "✅ Si no hay modo pantalla completa activo, la Promise devuelta es rechazada." },
      { text: "No hace nada y resuelve sin error", correct: false, feedback: "❌ La Promise es rechazada si el documento no está en fullscreen." },
      { text: "Abre una nueva pestaña", correct: false, feedback: "❌ No abre pestañas." },
      { text: "Recarga la página", correct: false, feedback: "❌ No recarga el documento." },
    ],
    explanation: "Conviene verificar `if (document.fullscreenElement)` antes de llamar a `document.exitFullscreen()`.",
  },
  {
    code: "if (document.fullscreenElement) {\n  await document.exitFullscreen();\n}",
    question: "¿Por qué es buena práctica comprobar `document.fullscreenElement` antes de llamar a `exitFullscreen()`?",
    hint: "Evitás rechazos de promesa innecesarios cuando ya estás en modo ventana.",
    options: [
      { text: "Porque asegura que hay un elemento en pantalla completa antes de solicitar salir", correct: true, feedback: "✅ Verificar document.fullscreenElement evita intentar salir cuando ya se está en ventana." },
      { text: "Porque exitFullscreen() no funciona sin un if", correct: false, feedback: "❌ Sí funciona sin if, pero comprobarlo evita rechazos cuando no hay fullscreen activo." },
      { text: "Porque modifica el DOM borrando el elemento", correct: false, feedback: "❌ exitFullscreen() no elimina el elemento del DOM." },
      { text: "Porque bloquea la tecla Esc", correct: false, feedback: "❌ No altera el comportamiento de Esc." },
    ],
    explanation: "Comprobar `document.fullscreenElement` hace el código más seguro y predecible.",
  },
  {
    code: "await document.exitFullscreen();\nconsole.log(document.fullscreenElement);",
    question: "¿Qué vale `document.fullscreenElement` una vez que `exitFullscreen()` completa la salida?",
    hint: "Al no haber elemento en pantalla completa, vuelve a null.",
    options: [
      { text: "null", correct: true, feedback: "✅ Tras salir de pantalla completa, document.fullscreenElement vale null." },
      { text: "document.body", correct: false, feedback: "❌ Vale null, no document.body." },
      { text: "false", correct: false, feedback: "❌ Es null." },
      { text: "El último elemento que estuvo en fullscreen", correct: false, feedback: "❌ Se limpia a null al salir." },
    ],
    explanation: "Al salir del modo pantalla completa, `document.fullscreenElement` vuelve a ser `null`.",
  },
  {
    code: 'document.addEventListener("fullscreenchange", () => {\n  console.log("Cambio:", document.fullscreenElement);\n});',
    question: "¿Qué evento se dispara al salir del modo pantalla completa mediante `document.exitFullscreen()`?",
    hint: "Es el mismo evento que notifica la entrada y salida de pantalla completa.",
    options: [
      { text: "fullscreenchange", correct: true, feedback: "✅ Salir de pantalla completa dispara el evento fullscreenchange." },
      { text: "beforeunload", correct: false, feedback: "❌ beforeunload se dispara al cerrar/descargar la página." },
      { text: "resizeonly", correct: false, feedback: "❌ El evento estándar de la Fullscreen API es fullscreenchange." },
      { text: "fullscreenexit", correct: false, feedback: "❌ No existe un evento llamado fullscreenexit en el estándar." },
    ],
    explanation: "El evento estándar al entrar o salir de pantalla completa es `fullscreenchange`.",
  },
  {
    code: "try {\n  await document.exitFullscreen();\n} catch (e) {\n  console.warn(e);\n}",
    question: "¿Para qué sirve envolver `await document.exitFullscreen()` en `try / catch`?",
    hint: "Permite manejar de forma controlada si la Promise es rechazada.",
    options: [
      { text: "Para capturar el rechazo de la Promise si no se puede salir o no está en fullscreen", correct: true, feedback: "✅ try / catch maneja limpiamente posibles rechazos de la Promise." },
      { text: "Para convertir el retorno de string a number", correct: false, feedback: "❌ exitFullscreen() no devuelve un string numérico." },
      { text: "Para guardar datos en localStorage", correct: false, feedback: "❌ No tiene relación con localStorage." },
      { text: "Es obligatorio por sintaxis de JavaScript", correct: false, feedback: "❌ await funciona sin try/catch, pero try/catch permite manejar rechazos." },
    ],
    explanation: "Capturar rechazos con `try / catch` evita promesas no manejadas (`unhandledrejection`).",
  },
  {
    code: "// El usuario presiona la tecla Esc estando en fullscreenElement === videoEl",
    question: "¿Qué ocurre cuando el usuario sale de pantalla completa con la tecla `Esc`?",
    hint: "El navegador restaura la vista y dispara fullscreenchange.",
    options: [
      { text: "Sale de pantalla completa, fullscreenElement pasa a null y se dispara fullscreenchange", correct: true, feedback: "✅ Presionar Esc sale del modo pantalla completa y dispara fullscreenchange." },
      { text: "Lanza un SyntaxError", correct: false, feedback: "❌ Esc es un mecanismo normal para salir de pantalla completa." },
      { text: "Elimina el elemento videoEl del DOM", correct: false, feedback: "❌ El elemento permanece en el DOM en su ubicación normal." },
      { text: "No dispara ningún evento", correct: false, feedback: "❌ Se dispara fullscreenchange." },
    ],
    explanation: "La tecla `Esc` restaura la vista normal y emite `fullscreenchange`.",
  },
  {
    code: "const btn = document.getElementById('toggle-fs');\n// Al salir de fullscreen, queremos actualizar el texto de btn",
    question: "¿Dónde conviene actualizar el estado visual del botón (por ejemplo 'Pantalla completa' vs 'Salir')?",
    hint: "Escuchando fullscreenchange para cubrir tanto clics como salida con Esc.",
    options: [
      { text: "En un listener del evento fullscreenchange revisando document.fullscreenElement", correct: true, feedback: "✅ Escuchar fullscreenchange mantiene la UI sincronizada tanto al usar exitFullscreen() como al pulsar Esc." },
      { text: "Solo en el click del botón sin escuchar fullscreenchange", correct: false, feedback: "❌ Si el usuario sale con Esc, el click del botón no se ejecutará." },
      { text: "En un setInterval cada 10 milisegundos", correct: false, feedback: "❌ Hacer polling con setInterval es innecesario cuando existe fullscreenchange." },
      { text: "En CSS con :hover", correct: false, feedback: "❌ :hover no refleja el estado de fullscreenElement." },
    ],
    explanation: "Escuchar `fullscreenchange` centraliza y sincroniza el estado de la interfaz.",
  },
  {
    code: "console.log(typeof document.exitFullscreen);",
    question: "¿Qué devuelve `typeof document.exitFullscreen` en un navegador compatible?",
    hint: "Es un método de función en document.",
    options: [
      { text: '"function"', correct: true, feedback: '✅ document.exitFullscreen es un método, por lo que typeof devuelve "function".' },
      { text: '"boolean"', correct: false, feedback: "❌ No es un booleano." },
      { text: '"object"', correct: false, feedback: "❌ Es una función/método." },
      { text: '"undefined"', correct: false, feedback: "❌ En entornos compatibles es una función." },
    ],
    explanation: "`typeof document.exitFullscreen` es `\"function\"` en navegadores que soportan la Fullscreen API.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás document.exitFullscreen(): retorno Promise, fullscreenElement, fullscreenchange y manejo de rechazos." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de estado o eventos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá el simulador entrando y saliendo del escenario." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: se llama sobre document, retorna una Promise y devuelve fullscreenElement a null." };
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

function FullscreenExitChallenge() {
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
  exitFullscreen: {
    emoji: "🗗",
    title: "document.exitFullscreen()",
    desc: "sale del modo pantalla completa y restaura la vista de ventana",
    color: "#4ade80",
    code: 'if (document.fullscreenElement) {\n  await document.exitFullscreen();\n}',
    role: "Centro de esta página: método asíncrono de Document para salir del modo pantalla completa y retornar una Promise.",
    extremo: "SALIDA DE FULLSCREEN",
    accion: "RESTAURA MODO VENTANA",
    retorno: "Promise<undefined>",
    muta: "NO el DOM de datos",
    costo: "Asíncrono (Promise)",
  },
  requestFullscreen: {
    emoji: "⛶",
    title: "Element.requestFullscreen()",
    desc: "solicita pasar un elemento al modo pantalla completa",
    color: "#38bdf8",
    code: 'await element.requestFullscreen();',
    role: "Operación inversa de exitFullscreen(): inicia la transición de un elemento hacia pantalla completa.",
    extremo: "ENTRADA A FULLSCREEN",
    accion: "ACTIVA PANTALLA COMPLETA",
    retorno: "Promise<undefined>",
    muta: "NO el DOM de datos",
    costo: "Asíncrono (Promise)",
  },
  fullscreenElement: {
    emoji: "🎯",
    title: "document.fullscreenElement",
    desc: "vuelve a null cuando se sale de pantalla completa",
    color: "#c084fc",
    code: 'const hasActive = Boolean(document.fullscreenElement);',
    role: "Permite verificar si existe un elemento en pantalla completa antes de llamar a exitFullscreen().",
    extremo: "ESTADO ACTUAL",
    accion: "CONSULTA ELEMENTO ACTIVO",
    retorno: "Element | null",
    muta: "NO",
    costo: "O(1)",
  },
  fullscreenChange: {
    emoji: "📡",
    title: "fullscreenchange",
    desc: "evento emitido al salir (o entrar) de pantalla completa",
    color: "#fbbf24",
    code: 'document.addEventListener("fullscreenchange", () => {\n  console.log("En fullscreen:", Boolean(document.fullscreenElement));\n});',
    role: "Permite actualizar botones y estados de interfaz sin importar si se salió con exitFullscreen() o con Esc.",
    extremo: "SINCRONIZACIÓN UI",
    accion: "ESCUCHA SALIDA / ENTRADA",
    retorno: "Event",
    muta: "NO",
    costo: "Basado en eventos",
  },
};

function FullscreenExitConceptMap() {
  const [selected, setSelected] = useState("exitFullscreen");

  const positions = {
    exitFullscreen: { x: 330, y: 170 },
    requestFullscreen: { x: 40, y: 20 },
    fullscreenElement: { x: 620, y: 20 },
    fullscreenChange: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "exitConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-req", target: "requestFullscreen", sh: "l", th: "b", label: "operación inversa", color: "#38bdf8", animated: true },
    { id: "e-el", target: "fullscreenElement", sh: "r", th: "b", label: "pasa a null al salir", color: "#c084fc" },
    { id: "e-chg", target: "fullscreenChange", sh: "b", th: "t", label: "dispara al restaurar", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "exitFullscreen",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "exitFullscreen" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:fullscreen-exit") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:fullscreen-exit", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre exitFullscreen() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function FullscreenExitPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🗗</div>
        <div>
          <span className="push-hero-badge">📄 Fullscreen API</span>
          <h1 className="push-hero-title">exitFullscreen()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Document.exitFullscreen()</code> es un método asíncrono de la interfaz <code>Document</code> que solicita salir del modo pantalla completa actual y restaurar la vista normal de ventana, devolviendo una <code>Promise</code> que se resuelve cuando se completa la transición.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método complementario a <code>Element.requestFullscreen()</code> para devolver un elemento en pantalla completa a su posición y tamaño habituales dentro del documento. Se invoca siempre sobre <code>document</code> y no recibe parámetros.
        </p>
        <CodeBlock code={'if (document.fullscreenElement) {\n  await document.exitFullscreen();\n}'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Cerrar el modo pantalla completa mediante un botón de la interfaz (por ejemplo, en un reproductor o visor).</li>
          <li>Restaurar la vista normal de la aplicación al finalizar una presentación o secuencia.</li>
          <li>Devolver <code>document.fullscreenElement</code> a <code>null</code> y disparar <code>fullscreenchange</code> para sincronizar la UI.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Comprueba si el documento se encuentra actualmente en modo pantalla completa; si lo está, inicia la salida de la capa superior (<code>top layer</code>), restaura el estado de ventana, establece <code>document.fullscreenElement</code> en <code>null</code>, dispara el evento <code>fullscreenchange</code> y resuelve la <code>Promise</code>. Si no hay modo pantalla completa activo, la <code>Promise</code> es rechazada.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>Ninguno</code></p>
            <p className="param-note">
              <code>document.exitFullscreen()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise&lt;undefined&gt;</code></p>
            <p className="param-note">
              Promesa que se resuelve cuando se abandona el modo pantalla completa o se rechaza si no aplica.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Entrá en pantalla completa en el escenario o probá llamar a <code>document.exitFullscreen()</code> para observar su comportamiento.
        </p>
        <FullscreenExitSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <FullscreenExitExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de salida a modo ventana</h3>
        <FullscreenExitDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Salida segura verificando fullscreenElement</h4>
            <CodeBlock code={'async function exitFullscreenSafe() {\n  if (document.fullscreenElement) {\n    await document.exitFullscreen();\n  }\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Manejo de rechazo con try / catch</h4>
            <CodeBlock code={'try {\n  await document.exitFullscreen();\n} catch (err) {\n  console.warn("No se pudo salir de pantalla completa:", err);\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: llamarlo sobre el elemento en vez de document</h4>
            <CodeBlock code={'// Incorrecto:\n// await videoEl.exitFullscreen();\n\n// Correcto:\nawait document.exitFullscreen();'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre el Element en vez de document</strong>
              <code>exitFullscreen()</code> es un método de <code>Document</code>, no del elemento que está en pantalla completa.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo cuando no hay pantalla completa activa</strong>
              Si <code>document.fullscreenElement</code> es <code>null</code>, la <code>Promise</code> devuelta se rechaza.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Depender solo del clic para actualizar el botón</strong>
              El usuario también puede salir con <code>Esc</code>; escuchá <code>fullscreenchange</code> para actualizar tu estado visual.
            </div>
          </div>
        </div>

        <FullscreenExitChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Botón de salir en reproductores o visores:</strong> permitir volver a la vista embebida con un clic.</li>
          <li><Briefcase size={14} /> <strong>Cierre automático al terminar una acción:</strong> restaurar la ventana tras completar una presentación o prueba.</li>
          <li><Briefcase size={14} /> <strong>Sincronización con atajos de teclado:</strong> mantener coherente el estado de la interfaz al salir del modo inmersivo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <FullscreenExitConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>document.exitFullscreen()</code> es como <strong>bajar el telón principal y devolver la sala a su iluminación normal</strong>: retira el elemento del foco exclusivo de toda la pantalla y devuelve todo el escenario a su distribución habitual en la página.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Document/exitFullscreen" target="_blank" rel="noreferrer">
              Document.exitFullscreen()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Fullscreen_API" target="_blank" rel="noreferrer">
              Fullscreen API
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