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
import "./FullscreenRequestPage.css";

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
function RequestFlowNode({ data }) {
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

function RequestConceptNode({ data }) {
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

const nodeTypes = { requestFlow: RequestFlowNode, requestConcept: RequestConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "valid-auto",
    label: "Con gesto · auto",
    targetLabel: "#simulador-stage",
    hasGesture: true,
    blockedByPolicy: false,
    navigationUI: "auto",
    note: "Con interacción del usuario y permiso habilitado, la Promise se resuelve y dispara fullscreenchange.",
  },
  {
    id: "valid-hide",
    label: "Con gesto · hide",
    targetLabel: "#simulador-stage",
    hasGesture: true,
    blockedByPolicy: false,
    navigationUI: "hide",
    note: "Solicita ocultar la interfaz de navegación del navegador (navigationUI: 'hide') según soporte del UA.",
  },
  {
    id: "no-gesture",
    label: "Sin gesto usuario",
    targetLabel: "#simulador-stage",
    hasGesture: false,
    blockedByPolicy: false,
    navigationUI: "auto",
    note: "Sin activación transitoria del usuario (ej. al cargar la página sin clic), el navegador rechaza la solicitud.",
  },
  {
    id: "blocked-policy",
    label: "Iframe sin permiso",
    targetLabel: "iframe[sin allowfullscreen]",
    hasGesture: true,
    blockedByPolicy: true,
    navigationUI: "auto",
    note: "Si Permissions Policy o el atributo allow='fullscreen' no lo permiten, la Promise es rechazada y ocurre fullscreenerror.",
  },
];

function FullscreenRequestSimulator() {
  const stageRef = useRef(null);
  const [presetId, setPresetId] = useState("valid-auto");
  const [navigationUI, setNavigationUI] = useState("auto");
  const [statusText, setStatusText] = useState("Listo para probar requestFullscreen().");
  const [outcomeOk, setOutcomeOk] = useState(null);
  const [isNativeFs, setIsNativeFs] = useState(false);

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];

  useEffect(() => {
    const onFsChange = () => {
      const active = document.fullscreenElement === stageRef.current;
      setIsNativeFs(active);
      if (active) {
        setOutcomeOk(true);
        setStatusText("Promise resuelta · elemento activo en fullscreenElement (evento fullscreenchange).");
      } else if (document.fullscreenElement === null) {
        setStatusText("Modo ventana restaurado (document.fullscreenElement === null).");
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const selectPreset = (p) => {
    setPresetId(p.id);
    setNavigationUI(p.navigationUI);
    setOutcomeOk(null);
    setStatusText(p.note);
  };

  const triggerRequest = async () => {
    if (!preset.hasGesture) {
      setOutcomeOk(false);
      setStatusText("Promise rechazada: falta activación transitoria del usuario (gesto del usuario).");
      return;
    }
    if (preset.blockedByPolicy) {
      setOutcomeOk(false);
      setStatusText("Promise rechazada: elemento o marco sin permiso 'fullscreen' (evento fullscreenerror).");
      return;
    }
    const el = stageRef.current;
    if (!el || typeof el.requestFullscreen !== "function") {
      setOutcomeOk(false);
      setStatusText("requestFullscreen() no está disponible en este contexto.");
      return;
    }
    try {
      await el.requestFullscreen({ navigationUI });
      setOutcomeOk(true);
      setStatusText(`Promise resuelta con { navigationUI: "${navigationUI}" }.`);
    } catch (err) {
      setOutcomeOk(false);
      setStatusText(`Promise rechazada (${err?.name || "Error"}): ${err?.message || "solicitud denegada"}.`);
    }
  };

  const triggerExit = async () => {
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      try {
        await document.exitFullscreen();
        setOutcomeOk(true);
      } catch {
        setStatusText("No se pudo salir de pantalla completa.");
      }
    } else {
      setOutcomeOk(null);
      setStatusText("Restablecido al estado inicial.");
    }
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`fe-pill-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>el.requestFullscreen({`{ navigationUI: "${navigationUI}" }`})</code>
          </div>

          <div className="fs-eval-card">
            <div className="fs-value-display">
              <span className="fs-value-raw">{preset.targetLabel}</span>
              <span className="fs-value-type">
                gesto: {preset.hasGesture ? "sí" : "no"} · política: {preset.blockedByPolicy ? "bloqueada" : "permitida"}
              </span>
            </div>
            <div className={`state-value state-badge ${outcomeOk === false ? "fs-err" : "fs-ok"}`}>
              {isNativeFs ? "⛶ ACTIVO" : outcomeOk === false ? "🚫 RECHAZADA" : "⏳ ESPERA"}
            </div>
          </div>

          <div className="fs-checks-row">
            <div className={`fs-check-pill ${preset.hasGesture ? "pass" : "fail"}`}>
              <span className="fs-check-label">1. Gesto usuario</span>
              <span className="fs-check-val">{preset.hasGesture ? "✅ Activo" : "❌ Ausente"}</span>
            </div>
            <div className={`fs-check-pill ${!preset.blockedByPolicy ? "pass" : "fail"}`}>
              <span className="fs-check-label">2. Permiso fullscreen</span>
              <span className="fs-check-val">{!preset.blockedByPolicy ? "✅ Permitido" : "❌ Denegado"}</span>
            </div>
            <div className="fs-check-pill info">
              <span className="fs-check-label">3. Retorno</span>
              <span className="fs-check-val">Promise&lt;void&gt;</span>
            </div>
          </div>

          <div className="fs-controls-bar">
            <label className="muted" htmlFor="fs-nav-ui"><code>navigationUI</code>:</label>
            <select
              id="fs-nav-ui"
              className="fs-select"
              value={navigationUI}
              onChange={(e) => setNavigationUI(e.target.value)}
            >
              <option value="auto">auto</option>
              <option value="hide">hide</option>
              <option value="show">show</option>
            </select>

            <button className="sim-btn-primary" onClick={triggerRequest}>
              <Play size={14} /> Llamar requestFullscreen()
            </button>
            <button className="sim-btn-ghost" onClick={triggerExit}>
              <RotateCcw size={14} /> {isNativeFs ? "Salir (exitFullscreen)" : "Restablecer"}
            </button>
          </div>

          <div ref={stageRef} className="fs-stage-box">
            <div className="fs-stage-target">
              Elemento objetivo: <strong>#simulador-stage</strong> ·{" "}
              <code>fullscreenElement</code>: {isNativeFs ? "este elemento" : "null"}
            </div>
            {isNativeFs && (
              <button className="sim-btn-ghost" onClick={triggerExit}>
                Salir de pantalla completa
              </button>
            )}
          </div>

          <div className="fe-args-line">{statusText}</div>
        </div>

        <div className={`pop-return ${outcomeOk === true || isNativeFs ? "has" : ""}`}>
          <div className="pop-return-label">📤 Estado de la solicitud</div>
          <div className="pop-return-value">
            {isNativeFs ? "Fullscreen activo" : outcomeOk === false ? "Promise rechazada" : "Promise<undefined>"}
          </div>
          <div className="pop-return-type">
            Es un método asíncrono en <code>Element</code>; se sale del modo pantalla completa con <code>document.exitFullscreen()</code> o la tecla <code>Esc</code>.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">fullscreen</span>
          <motion.span
            key={String(isNativeFs)}
            className={`state-value ${isNativeFs ? "fs-ok" : ""}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 15 }}
          >
            {isNativeFs ? "ON" : "OFF"}
          </motion.span>
          <span className="state-desc">Estado del elemento objetivo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value" style={{ fontSize: 14 }}>Promise</span>
          <span className="state-desc">Resuelve o rechaza de forma asíncrona.</span>
        </div>
        <div className="state-card">
          <span className="state-label">eventos</span>
          <span className="state-value" style={{ fontSize: 13 }}>change / error</span>
          <span className="state-desc">fullscreenchange o fullscreenerror.</span>
        </div>
        <div className="state-card">
          <span className="state-label">salida</span>
          <span className="state-value" style={{ fontSize: 13 }}>exitFullscreen()</span>
          <span className="state-desc">Método sobre document.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · verificar gesto y permisos", line: "// requiere activación del usuario y permiso 'fullscreen' en el documento/iframe" },
  { tag: "paso 2 · invocar element.requestFullscreen(options)", line: "await element.requestFullscreen({ navigationUI: 'auto' }); // devuelve Promise" },
  { tag: "paso 3 · colocar elemento en top layer", line: "// el elemento pasa a ser document.fullscreenElement y coincide con :fullscreen" },
  { tag: "paso 4 · emitir evento y resolver o rechazar", line: "// dispara 'fullscreenchange' si se concede o 'fullscreenerror' si se deniega" },
];

function FullscreenRequestExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["r1", "r2", "r3", "r4"];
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
      id: "r1", type: "requestFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · SEGURIDAD", title: "Validar gesto y permiso", desc: "Exige interacción del usuario y Permissions Policy", color: "#fbbf24", state: stateOf("r1") },
    },
    {
      id: "r2", type: "requestFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SOLICITUD", title: "element.requestFullscreen()", desc: "Inicia transición asíncrona con options", color: "#38bdf8", state: stateOf("r2") },
    },
    {
      id: "r3", type: "requestFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CAPA SUPERIOR", title: "Promover a fullscreenElement", desc: "Ocupa pantalla y activa :fullscreen + ::backdrop", color: "#c084fc", state: stateOf("r3") },
    },
    {
      id: "r4", type: "requestFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · PROMESA Y EVENTO", title: "Resolve / fullscreenchange", desc: "O Reject / fullscreenerror si es denegado", color: "#4ade80", state: stateOf("r4") },
    },
  ];

  const edges = [
    ["r1", "r2", "condiciones válidas"],
    ["r2", "r3", "promoción al top layer"],
    ["r3", "r4", "notificación asíncrona"],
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
          <div className="exec-code-header">🖥️ Lógica interna de Element.requestFullscreen()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el ciclo de vida de requestFullscreen()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · transición asíncrona con Promise y eventos"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE TRANSICIÓN A PANTALLA COMPLETA
   ══════════════════════════════════════════════ */
function FullscreenRequestDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Solicitando…" : "Simular player.requestFullscreen()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🪟 MODO VENTANA</span>
            <span className="mut-side-title">fullscreenElement === null</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 14 }}>#player (en flujo normal)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">requestFullscreen()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⛶ PANTALLA COMPLETA" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">fullscreenElement === #player</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">estado</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? "#player en pantalla completa" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular player.requestFullscreen() para ver el cambio de estado."}
        {phase === "running" && "⚙️ Verificando permiso del usuario y promoviendo #player…"}
        {phase === "done" && "✅ #player pasa a ser document.fullscreenElement y se dispara el evento fullscreenchange."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const res = element.requestFullscreen();\nconsole.log(res instanceof Promise);",
    question: "¿Qué devuelve `element.requestFullscreen()`?",
    hint: "Es un método asíncrono que retorna una Promise.",
    options: [
      { text: "true (devuelve una Promise)", correct: true, feedback: "✅ requestFullscreen() devuelve una Promise que se resuelve al activar pantalla completa." },
      { text: "false (devuelve un booleano síncrono)", correct: false, feedback: "❌ No devuelve un booleano síncrono; retorna una Promise." },
      { text: "undefined", correct: false, feedback: "❌ Retorna una instancia de Promise." },
      { text: "El elemento DOM", correct: false, feedback: "❌ Retorna una Promise, no el elemento." },
    ],
    explanation: "`Element.requestFullscreen()` retorna una `Promise` que se resuelve o rechaza de forma asíncrona.",
  },
  {
    code: "// Ejecutado automáticamente en window.onload sin clic del usuario\ndocument.documentElement.requestFullscreen();",
    question: "⚠️ Caso trampa: ¿qué suele ocurrir al llamarlo sin interacción del usuario?",
    hint: "Por seguridad, los navegadores exigen activación transitoria del usuario.",
    options: [
      { text: "La Promise se rechaza y ocurre fullscreenerror", correct: true, feedback: "✅ Sin gesto del usuario, el navegador deniega la solicitud y rechaza la Promise." },
      { text: "Entra en pantalla completa sin restricción", correct: false, feedback: "❌ Los navegadores bloquean el ingreso automático sin gesto del usuario por seguridad." },
      { text: "Lanza SyntaxError en tiempo de compilación", correct: false, feedback: "❌ Es un rechazo asíncrono de la Promise / evento fullscreenerror." },
      { text: "Devuelve true automáticamente", correct: false, feedback: "❌ Retorna una Promise rechazada." },
    ],
    explanation: "Se requiere activación del usuario (como un clic o pulsación de tecla) para conceder pantalla completa.",
  },
  {
    code: "console.log(document.fullscreenElement);",
    question: "¿Qué vale `document.fullscreenElement` cuando NO hay ningún elemento en pantalla completa?",
    hint: "Cuando no hay elemento activo en pantalla completa, vale null.",
    options: [
      { text: "null", correct: true, feedback: "✅ Cuando no hay pantalla completa activa, document.fullscreenElement es null." },
      { text: "document.body", correct: false, feedback: "❌ No apunta a body por defecto; vale null si no hay elemento en fullscreen." },
      { text: "false", correct: false, feedback: "❌ El valor cuando no hay elemento activo es null." },
      { text: "undefined", correct: false, feedback: "❌ Es null, no undefined." },
    ],
    explanation: "`document.fullscreenElement` devuelve el `Element` actualmente en pantalla completa o `null` si no hay ninguno.",
  },
  {
    code: "await document.exitFullscreen();",
    question: "¿Qué método se usa para salir del modo pantalla completa desde el documento?",
    hint: "Es un método de document, no del elemento.",
    options: [
      { text: "document.exitFullscreen()", correct: true, feedback: "✅ document.exitFullscreen() solicita salir del modo pantalla completa y retorna una Promise." },
      { text: "element.exitFullscreen()", correct: false, feedback: "❌ exitFullscreen() pertenece a Document." },
      { text: "window.closeFullscreen()", correct: false, feedback: "❌ Ese método no existe en la Fullscreen API." },
      { text: "document.cancelFullscreen()", correct: false, feedback: "❌ El método estándar es document.exitFullscreen()." },
    ],
    explanation: "Para salir de pantalla completa se llama a `document.exitFullscreen()`.",
  },
  {
    code: 'await box.requestFullscreen({ navigationUI: "hide" });',
    question: "¿Qué indica la opción `navigationUI: \"hide\"`?",
    hint: "Controla la preferencia sobre la interfaz de navegación del navegador.",
    options: [
      { text: "Solicita ocultar la interfaz de navegación del navegador durante fullscreen", correct: true, feedback: "✅ navigationUI: 'hide' indica preferencia por ocultar controles de navegación del navegador." },
      { text: "Oculta todos los hijos de box", correct: false, feedback: "❌ No oculta los elementos hijos del contenedor." },
      { text: "Bloquea la tecla Esc", correct: false, feedback: "❌ No controla el atajo Esc." },
      { text: "Convierte box en un iframe", correct: false, feedback: "❌ No altera el tipo de elemento." },
    ],
    explanation: "`navigationUI` acepta valores como `\"auto\"`, `\"hide\"` y `\"show\"` para sugerir el comportamiento de la UI del navegador.",
  },
  {
    code: 'document.addEventListener("fullscreenchange", () => {\n  console.log(Boolean(document.fullscreenElement));\n});',
    question: "¿Cuándo se dispara el evento `fullscreenchange`?",
    hint: "Se dispara al entrar o salir del modo pantalla completa.",
    options: [
      { text: "Cuando el documento entra o sale del modo pantalla completa", correct: true, feedback: "✅ fullscreenchange se dispara tanto al activar como al desactivar pantalla completa." },
      { text: "Solo cuando se presiona la tecla F11", correct: false, feedback: "❌ También se dispara al usar requestFullscreen() o exitFullscreen()." },
      { text: "Únicamente cuando ocurre un error", correct: false, feedback: "❌ Los errores disparan fullscreenerror." },
      { text: "Cada vez que se mueve el ratón", correct: false, feedback: "❌ No depende del movimiento del puntero." },
    ],
    explanation: "`fullscreenchange` notifica cualquier cambio entre modo ventana y modo pantalla completa.",
  },
  {
    code: 'document.addEventListener("fullscreenerror", () => {\n  console.warn("No se pudo activar pantalla completa");\n});',
    question: "¿Cuándo se dispara el evento `fullscreenerror`?",
    hint: "Ocurre cuando falla una solicitud de pantalla completa.",
    options: [
      { text: "Cuando se deniega o falla una solicitud de pantalla completa", correct: true, feedback: "✅ fullscreenerror se dispara cuando la solicitud es rechazada o no permitida." },
      { text: "Cuando el usuario sale voluntariamente con Esc", correct: false, feedback: "❌ Salir normalmente dispara fullscreenchange." },
      { text: "Al cargar el CSS de la página", correct: false, feedback: "❌ No está relacionado con la carga de hojas de estilo." },
      { text: "Solo en dispositivos móviles", correct: false, feedback: "❌ Aplica en cualquier entorno donde falle la solicitud." },
    ],
    explanation: "`fullscreenerror` se emite cuando el navegador rechaza la transición a pantalla completa.",
  },
  {
    code: '// <iframe src="https://ejemplo.com" allow="fullscreen"></iframe>',
    question: "¿Para qué sirve el atributo `allow=\"fullscreen\"` en un `<iframe>`?",
    hint: "Habilita la característica fullscreen dentro del marco embebido.",
    options: [
      { text: "Permite que el contenido dentro del iframe solicite pantalla completa", correct: true, feedback: "✅ allow='fullscreen' habilita el uso de la Fullscreen API dentro del iframe." },
      { text: "Hace que el iframe ocupe toda la pantalla al cargar", correct: false, feedback: "❌ Solo otorga permiso; no activa pantalla completa por sí solo." },
      { text: "Desactiva la tecla Esc", correct: false, feedback: "❌ No modifica la tecla Esc." },
      { text: "Convierte el video en bucle infinito", correct: false, feedback: "❌ No controla la reproducción multimedia." },
    ],
    explanation: "Los marcos embebidos (`<iframe>`) requieren permiso explícito para activar pantalla completa.",
  },
  {
    code: "/* CSS */\n.caja:fullscreen {\n  background-color: #09090b;\n}",
    question: "¿Qué representa la pseudoclase CSS `:fullscreen`?",
    hint: "Coincide con un elemento que está actualmente en modo pantalla completa.",
    options: [
      { text: "A un elemento que se encuentra actualmente en modo pantalla completa", correct: true, feedback: "✅ :fullscreen permite aplicar estilos específicos cuando el elemento está en pantalla completa." },
      { text: "A cualquier enlace visitado", correct: false, feedback: "❌ Eso corresponde a :visited." },
      { text: "A un elemento oculto con display: none", correct: false, feedback: "❌ No aplica a elementos ocultos." },
      { text: "A la barra de dirección del navegador", correct: false, feedback: "❌ Estiliza elementos del DOM en fullscreen." },
    ],
    explanation: "Con `:fullscreen` podés ajustar padding, fondo o tamaño cuando el elemento entra en pantalla completa.",
  },
  {
    code: "if (document.fullscreenEnabled) {\n  await videoEl.requestFullscreen();\n}",
    question: "¿Qué indica la propiedad `document.fullscreenEnabled`?",
    hint: "Indica si el documento está habilitado para usar el modo pantalla completa.",
    options: [
      { text: "Un booleano que indica si fullscreen está soportado y permitido en el documento", correct: true, feedback: "✅ document.fullscreenEnabled devuelve true si el modo pantalla completa está habilitado." },
      { text: "El elemento actual en pantalla completa", correct: false, feedback: "❌ Ese es document.fullscreenElement." },
      { text: "El ancho de la pantalla en píxeles", correct: false, feedback: "❌ Devuelve un booleano, no un ancho." },
      { text: "El número de monitores conectados", correct: false, feedback: "❌ No devuelve cantidad de pantallas." },
    ],
    explanation: "`document.fullscreenEnabled` informa si el documento puede entrar en modo pantalla completa.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás requestFullscreen(): Promises, gesto del usuario, fullscreenElement, eventos y permisos." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los eventos o reglas de permisos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: devuelve una Promise, requiere gesto del usuario y se sale con document.exitFullscreen()." };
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

function FullscreenRequestChallenge() {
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
  requestFullscreen: {
    emoji: "⛶",
    title: "Element.requestFullscreen()",
    desc: "solicita mostrar un elemento en pantalla completa",
    color: "#38bdf8",
    code: 'await contenedor.requestFullscreen({ navigationUI: "auto" });',
    role: "Centro de esta página: método asíncrono de Element que pide pasar el elemento (y sus descendientes) a pantalla completa.",
    extremo: "ENTRADA A FULLSCREEN",
    accion: "SOLICITA PANTALLA COMPLETA",
    retorno: "Promise<void>",
    muta: "NO el DOM de datos",
    costo: "Asíncrono (Promise)",
  },
  exitFullscreen: {
    emoji: "🗗",
    title: "document.exitFullscreen()",
    desc: "sale del modo pantalla completa y vuelve a ventana",
    color: "#4ade80",
    code: 'if (document.fullscreenElement) {\n  await document.exitFullscreen();\n}',
    role: "Método de Document para desactivar el modo pantalla completa actual y restaurar la vista de ventana.",
    extremo: "SALIDA DE FULLSCREEN",
    accion: "RESTAURA MODO VENTANA",
    retorno: "Promise<void>",
    muta: "NO el DOM de datos",
    costo: "Asíncrono (Promise)",
  },
  fullscreenElement: {
    emoji: "🎯",
    title: "document.fullscreenElement",
    desc: "indica qué elemento está en pantalla completa o null",
    color: "#c084fc",
    code: 'const activeEl = document.fullscreenElement; // Element | null',
    role: "Propiedad de lectura en Document que devuelve el elemento activo en pantalla completa o null si no hay ninguno.",
    extremo: "ESTADO ACTUAL",
    accion: "CONSULTA ELEMENTO ACTIVO",
    retorno: "Element | null",
    muta: "NO",
    costo: "O(1)",
  },
  fullscreenChange: {
    emoji: "📡",
    title: "fullscreenchange",
    desc: "evento emitido al entrar o salir de pantalla completa",
    color: "#fbbf24",
    code: 'document.addEventListener("fullscreenchange", () => {\n  console.log(document.fullscreenElement);\n});',
    role: "Evento clave para sincronizar botones de interfaz y estados cuando cambia el modo pantalla completa.",
    extremo: "SINCRONIZACIÓN UI",
    accion: "ESCUCHA CAMBIO DE ESTADO",
    retorno: "Event",
    muta: "NO",
    costo: "Basado en eventos",
  },
};

function FullscreenRequestConceptMap() {
  const [selected, setSelected] = useState("requestFullscreen");

  const positions = {
    requestFullscreen: { x: 330, y: 170 },
    exitFullscreen: { x: 40, y: 20 },
    fullscreenElement: { x: 620, y: 20 },
    fullscreenChange: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "requestConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-exit", target: "exitFullscreen", sh: "l", th: "b", label: "operación inversa", color: "#4ade80", animated: true },
    { id: "e-el", target: "fullscreenElement", sh: "r", th: "b", label: "refleja elemento activo", color: "#c084fc" },
    { id: "e-chg", target: "fullscreenChange", sh: "b", th: "t", label: "notifica transición", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "requestFullscreen",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "requestFullscreen" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:fullscreen-request") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:fullscreen-request", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre requestFullscreen() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function FullscreenRequestPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⛶</div>
        <div>
          <span className="push-hero-badge">📄 Fullscreen API</span>
          <h1 className="push-hero-title">requestFullscreen()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Element.requestFullscreen()</code> es un método asíncrono de la interfaz <code>Element</code> que solicita al navegador mostrar un elemento concreto (junto con sus descendientes) en <strong>modo pantalla completa</strong> y devuelve una <code>Promise</code> que se resuelve cuando se activa o se rechaza si es denegado.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el punto de entrada estándar para enfocar un contenedor específico —como un reproductor de video, un lienzo interactivo o una presentación— ocupando toda la pantalla del dispositivo. Requiere activación del usuario y respeta las políticas de permisos del documento.
        </p>
        <CodeBlock code={'const stage = document.getElementById("player");\nawait stage.requestFullscreen({ navigationUI: "auto" });'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar videos, transmisiones o canvas interactivos en pantalla completa sin distracciones.</li>
          <li>Crear modos de presentación, lectura o visualización inmersiva sobre un contenedor específico.</li>
          <li>Sincronizar la interfaz de la aplicación con <code>document.fullscreenElement</code> y el evento <code>fullscreenchange</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Comprueba que el elemento esté conectado, que exista activación del usuario y que el permiso <code>fullscreen</code> esté habilitado. Si se concede, promueve el elemento a la capa superior (<code>top layer</code>), actualiza <code>document.fullscreenElement</code>, dispara <code>fullscreenchange</code> y resuelve la <code>Promise</code>; si falla o es denegado, dispara <code>fullscreenerror</code> y rechaza la <code>Promise</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>options</code> (opcional)</p>
            <p className="param-note">
              Objeto de configuración como <code>{`{ navigationUI: "auto" | "hide" | "show" }`}</code> para sugerir el comportamiento de la interfaz de navegación.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise&lt;undefined&gt;</code></p>
            <p className="param-note">
              Promesa que se resuelve al entrar en pantalla completa o se rechaza si la solicitud no es concedida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o hacé clic en <strong>Llamar requestFullscreen()</strong> para probarlo en el escenario interactivo o simular bloqueos por gesto/permiso.
        </p>
        <FullscreenRequestSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <FullscreenRequestExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de transición a pantalla completa</h3>
        <FullscreenRequestDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Alternar entre pantalla completa y ventana</h4>
            <CodeBlock code={'async function toggleFullscreen(el) {\n  if (!document.fullscreenElement) {\n    await el.requestFullscreen();\n  } else {\n    await document.exitFullscreen();\n  }\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Pasar opciones y capturar rechazos</h4>
            <CodeBlock code={'try {\n  await container.requestFullscreen({ navigationUI: "hide" });\n} catch (err) {\n  console.error("Error al entrar en pantalla completa:", err);\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: llamarlo sin gesto del usuario o en iframe sin permiso</h4>
            <CodeBlock code={'// En un <iframe> externo se necesita permiso:\n// <iframe src="https://ejemplo.com" allow="fullscreen"></iframe>\n// Y llamarlo dentro de un evento de usuario (ej. click)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sin interacción del usuario</strong>
              Ejecutar <code>requestFullscreen()</code> automáticamente al cargar sin gesto del usuario suele ser rechazado por seguridad del navegador.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar allow=&quot;fullscreen&quot; en iframes</strong>
              Los marcos embebidos requieren permiso explícito para activar el modo pantalla completa.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No escuchar fullscreenchange para actualizar la UI</strong>
              El usuario puede salir usando <code>Esc</code> o controles del navegador; escuchá <code>fullscreenchange</code> para mantener sincronizado el estado.
            </div>
          </div>
        </div>

        <FullscreenRequestChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Reproductores multimedia:</strong> expandir el contenedor de video con sus propios controles personalizados.</li>
          <li><Briefcase size={14} /> <strong>Simuladores y visualizadores interactivos:</strong> ampliar diagramas o simuladores para mayor detalle visual.</li>
          <li><Briefcase size={14} /> <strong>Presentaciones o visores:</strong> enfocar diapositivas o documentos ocupando toda la pantalla.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <FullscreenRequestConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>requestFullscreen()</code> es como <strong>pedir el foco principal de todo el escenario</strong>: el elemento solicita ocupar toda la sala en lugar de un rincón del tablero, siempre que el público (el usuario y las reglas de permiso) lo autorice, y cuando termina el acto se vuelve a las luces normales con <code>document.exitFullscreen()</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/Element/requestFullscreen" target="_blank" rel="noreferrer">
              Element.requestFullscreen()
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