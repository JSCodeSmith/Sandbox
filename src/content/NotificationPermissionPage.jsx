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
import "./NotificationPermissionPage.css";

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
function PermissionFlowNode({ data }) {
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

function PermissionConceptNode({ data }) {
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

const nodeTypes = { permissionFlow: PermissionFlowNode, permissionConcept: PermissionConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PERMISSION_STATES = [
  {
    value: "default",
    label: '"default"',
    canNotify: false,
    canAsk: true,
    behavior: 'Decisión desconocida: el navegador actúa como si fuera "denied" y podés solicitar permiso con Notification.requestPermission() ante una acción del usuario.',
  },
  {
    value: "granted",
    label: '"granted"',
    canNotify: true,
    canAsk: false,
    behavior: 'Permiso concedido para el origen actual: es válido crear o mostrar notificaciones.',
  },
  {
    value: "denied",
    label: '"denied"',
    canNotify: false,
    canAsk: false,
    behavior: 'Permiso denegado: no se muestran notificaciones y no conviene insistir pidiendo permiso repetidamente.',
  },
];

function NotificationPermissionSimulator() {
  const supported = typeof window !== "undefined" && "Notification" in window;
  const nativePermission = supported ? Notification.permission : "default";

  const [simPermission, setSimPermission] = useState(nativePermission);
  const [actionLog, setActionLog] = useState(
    `Estado inicial leído (${supported ? "Notification.permission real" : "simulado"}): "${nativePermission}". Elegí un estado y probá "Evaluar envío".`
  );

  const currentMeta =
    PERMISSION_STATES.find((p) => p.value === simPermission) || PERMISSION_STATES[0];

  const evaluateSend = () => {
    if (simPermission === "granted") {
      setActionLog(
        '✅ Notification.permission === "granted": se puede crear/mostrar la notificación del sistema para este origen.'
      );
    } else if (simPermission === "default") {
      setActionLog(
        '⏳ Notification.permission === "default": aún no se puede notificar directamente; correspondería llamar a Notification.requestPermission() tras un gesto del usuario.'
      );
    } else {
      setActionLog(
        '🛑 Notification.permission === "denied": no se muestran notificaciones; se respeta la decisión del usuario sin insistir.'
      );
    }
  };

  const syncNative = () => {
    const val = supported ? Notification.permission : "default";
    setSimPermission(val);
    setActionLog(`Sincronizado con el estado actual del entorno: "${val}".`);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PERMISSION_STATES.map((st) => (
            <button
              key={st.value}
              className={`fe-pill-btn ${simPermission === st.value ? "active" : ""}`}
              onClick={() => {
                setSimPermission(st.value);
                setActionLog(`Estado de prueba establecido en "${st.value}".`);
              }}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>Notification.permission === &quot;{simPermission}&quot;</code>
          </div>

          <div className="np-eval-card">
            <div className="np-value-display">
              <span className="np-value-raw">&quot;{simPermission}&quot;</span>
              <span className="np-value-type">
                propiedad estática de solo lectura · tipo: string · soporte API: {supported ? "sí" : "no"}
              </span>
            </div>
            <div
              className={`state-value state-badge ${
                simPermission === "granted"
                  ? "np-granted"
                  : simPermission === "denied"
                  ? "np-denied"
                  : "np-default"
              }`}
            >
              {simPermission.toUpperCase()}
            </div>
          </div>

          <div className="np-checks-row">
            <div className={`np-check-pill ${currentMeta.canNotify ? "pass" : "bad"}`}>
              <span className="np-check-label">1. Notificar</span>
              <span className="np-check-val">{currentMeta.canNotify ? "Permitido" : "Bloqueado"}</span>
            </div>
            <div className={`np-check-pill ${currentMeta.canAsk ? "warn" : "info"}`}>
              <span className="np-check-label">2. Pedir permiso</span>
              <span className="np-check-val">{currentMeta.canAsk ? "Disponible" : "No aplica"}</span>
            </div>
            <div className="np-check-pill info">
              <span className="np-check-label">3. Acceso</span>
              <span className="np-check-val">Solo lectura</span>
            </div>
          </div>

          <div className="np-controls-bar">
            <button className="sim-btn-primary" onClick={evaluateSend}>
              <Play size={14} /> Evaluar envío
            </button>
            <button className="sim-btn-ghost" onClick={syncNative}>
              <RotateCcw size={14} /> Sincronizar entorno
            </button>
          </div>

          <div className="np-log-box">
            {currentMeta.behavior}
            {"\n"}
            {actionLog}
          </div>
        </div>

        <div className={`pop-return ${simPermission === "granted" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor de la propiedad</div>
          <div className="pop-return-value">&quot;{simPermission}&quot;</div>
          <div className="pop-return-type">
            <code>Notification.permission</code> devuelve uno de tres strings: <code>&quot;default&quot;</code>, <code>&quot;granted&quot;</code> o <code>&quot;denied&quot;</code>.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">permission</span>
          <motion.span
            key={simPermission}
            className={`state-value ${
              simPermission === "granted"
                ? "np-granted"
                : simPermission === "denied"
                ? "np-denied"
                : "np-default"
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 12 }}
          >
            &quot;{simPermission}&quot;
          </motion.span>
          <span className="state-desc">Estado actual del origen.</span>
        </div>
        <div className="state-card">
          <span className="state-label">tipo</span>
          <span className="state-value" style={{ fontSize: 12 }}>string</span>
          <span className="state-desc">Solo lectura (read-only).</span>
        </div>
        <div className="state-card">
          <span className="state-label">notificar</span>
          <span className="state-value" style={{ fontSize: 12 }}>
            {currentMeta.canNotify ? "SÍ" : "NO"}
          </span>
          <span className="state-desc">Solo con &quot;granted&quot;.</span>
        </div>
        <div className="state-card">
          <span className="state-label">solicitar</span>
          <span className="state-value" style={{ fontSize: 11 }}>requestPermission</span>
          <span className="state-desc">Para pedir permiso al usuario.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · verificar soporte de Notification en el entorno", line: 'if (!("Notification" in window)) { return; } // comprobamos disponibilidad' },
  { tag: "paso 2 · consultar Notification.permission", line: 'const status = Notification.permission; // "default" | "granted" | "denied"' },
  { tag: "paso 3 · decidir según el estado del permiso", line: 'if (status === "granted") { new Notification("Aviso"); } else if (status === "default") { /* pedir permiso */ }' },
  { tag: "paso 4 · evitar insistir si está en 'denied'", line: '// si es "denied", no se muestran notificaciones y no se reabre el diálogo' },
];

function NotificationPermissionExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["p1", "p2", "p3", "p4"];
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
      id: "p1", type: "permissionFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · SOPORTE", title: "Comprobar soporte de la API", desc: "Verifica si Notification existe en el entorno", color: "#38bdf8", state: stateOf("p1") },
    },
    {
      id: "p2", type: "permissionFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CONSULTAR", title: "Leer Notification.permission", desc: 'Obtiene "default", "granted" o "denied"', color: "#fbbf24", state: stateOf("p2") },
    },
    {
      id: "p3", type: "permissionFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RAMIFICAR", title: "Evaluar permiso del origen", desc: 'Notifica si es "granted" o pide permiso si es "default"', color: "#c084fc", state: stateOf("p3") },
    },
    {
      id: "p4", type: "permissionFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RESPETAR", title: 'Manejar "denied" con cautela', desc: 'No muestra notificaciones si fue denegado', color: "#4ade80", state: stateOf("p4") },
    },
  ];

  const edges = [
    ["p1", "p2", "API disponible"],
    ["p2", "p3", "estado leído"],
    ["p3", "p4", "flujo decidido"],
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
          <div className="exec-code-header">🖥️ Lógica de consulta de Notification.permission</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se consulta y evalúa Notification.permission."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && '✅ Secuencia completa · "default", "granted" y "denied" guían el flujo'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EVALUACIÓN DE PERMISO
   ══════════════════════════════════════════════ */
function NotificationPermissionDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : "Simular lectura de permiso"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔐 ORIGEN ACTUAL</span>
            <span className="mut-side-title">estado del usuario</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>Notification.permission</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">leer estado</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📋 ESTADO OBTENIDO" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">3 valores posibles</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">valores</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? '"default" | "granted" | "denied"' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Simular lectura de permiso para ver los posibles valores de Notification.permission.'}
        {phase === "running" && "⚙️ Consultando el permiso de notificaciones del origen actual…"}
        {phase === "done" && '✅ Valores posibles: "granted" (concedido), "denied" (denegado) y "default" (aún no decidido; actúa como denegado).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "console.log(Notification.permission);",
    question: "¿Cuáles son los tres valores posibles que puede tener `Notification.permission`?",
    hint: 'Son cadenas: "default", "granted" y "denied".',
    options: [
      { text: '"default", "granted" y "denied"', correct: true, feedback: '✅ Notification.permission puede valer "default", "granted" o "denied".' },
      { text: '"allow", "block" y "ask"', correct: false, feedback: '❌ Los valores estándar de Notification.permission son "default", "granted" y "denied".' },
      { text: 'true, false y null', correct: false, feedback: '❌ Es una cadena de texto, no un booleano ni null.' },
      { text: '"pending", "approved" y "rejected"', correct: false, feedback: '❌ Esos no son los valores definidos por la API.' },
    ],
    explanation: "`Notification.permission` indica el estado del permiso para el origen actual con los valores `\"default\"`, `\"granted\"` o `\"denied\"`.",
  },
  {
    code: "// El usuario nunca respondió al pedido de permiso para este origen:\n// Notification.permission vale \"default\"",
    question: "⚠️ Caso trampa: cuando `Notification.permission` es `\"default\"`, ¿cómo actúa el navegador si intentás mostrar una notificación sin permiso?",
    hint: 'Cuando la decisión es desconocida ("default"), el navegador actúa como si estuviera denegado.',
    options: [
      { text: "Actúa como si el permiso estuviera denegado hasta que se obtenga 'granted'", correct: true, feedback: '✅ Si el estado es "default", la aplicación actúa como si el permiso estuviera denegado hasta solicitarlo y recibir "granted".' },
      { text: "Muestra la notificación de todas formas automáticamente", correct: false, feedback: '❌ No se muestra una notificación del sistema si el permiso no es "granted".' },
      { text: "Cierra la pestaña del navegador", correct: false, feedback: '❌ No cierra la pestaña.' },
      { text: "Cambia automáticamente a 'granted' tras 1 segundo", correct: false, feedback: '❌ Requiere la decisión explícita del usuario.' },
    ],
    explanation: "Con `\"default\"`, la decisión del usuario es desconocida y la app se comporta como si el permiso estuviera denegado hasta pedirlo.",
  },
  {
    code: '// Intento de asignar directamente:\nNotification.permission = "granted";',
    question: "⚠️ Caso trampa: ¿podés modificar `Notification.permission` asignándole un valor directamente desde JavaScript?",
    hint: "Es una propiedad de solo lectura (read-only).",
    options: [
      { text: "No, es una propiedad de solo lectura; el permiso lo gestiona el navegador/usuario (y se solicita con Notification.requestPermission())", correct: true, feedback: "✅ Notification.permission es de solo lectura: no podés forzar 'granted' asignándole un string." },
      { text: "Sí, asignarle 'granted' habilita las notificaciones al instante", correct: false, feedback: "❌ Asignarle un valor no concede permisos del sistema ni cambia el estado real del usuario." },
      { text: "Sí, pero solo dentro de funciones async", correct: false, feedback: "❌ Tampoco se concede asignándola dentro de una función async." },
      { text: "Solo funciona en HTTP sin cifrar", correct: false, feedback: "❌ Es una propiedad de solo lectura en cualquier contexto." },
    ],
    explanation: "`Notification.permission` es una propiedad estática de solo lectura; para pedir permiso se usa `Notification.requestPermission()`.",
  },
  {
    code: 'if (Notification.permission === "granted") {\n  new Notification("¡Listo!");\n}',
    question: "¿Qué condición verifica correctamente si el origen ya tiene permiso para mostrar notificaciones?",
    hint: 'Comprobar que Notification.permission === "granted".',
    options: [
      { text: 'Notification.permission === "granted"', correct: true, feedback: '✅ Comprobar Notification.permission === "granted" indica que el usuario concedió el permiso.' },
      { text: 'Notification.permission === true', correct: false, feedback: '❌ Notification.permission devuelve un string, no un booleano.' },
      { text: 'Notification.permission !== "default"', correct: false, feedback: '❌ Si es "denied", !== "default" sería true pero el permiso está denegado.' },
      { text: 'Notification.permission === undefined', correct: false, feedback: '❌ En un entorno compatible tiene un valor string como "default", "granted" o "denied".' },
    ],
    explanation: "Solo cuando `Notification.permission === \"granted\"` el usuario ha concedido permiso explícito para este origen.",
  },
  {
    code: 'if (Notification.permission !== "denied") {\n  Notification.requestPermission().then((perm) => {\n    console.log("Resultado:", perm);\n  });\n}',
    question: "¿Por qué suele comprobarse `Notification.permission !== \"denied\"` antes de pedir permiso?",
    hint: 'Si ya fue denegado ("denied"), no conviene insistir pidiendo permiso de nuevo.',
    options: [
      { text: 'Para no insistir pidiendo permiso si el usuario ya lo denegó ("denied")', correct: true, feedback: '✅ Si ya está en "denied", no tiene sentido molestar al usuario repitiendo la solicitud de permiso.' },
      { text: 'Porque requestPermission() lanza error si no se pone ese if', correct: false, feedback: "❌ No es un requisito sintáctico para llamar a requestPermission()." },
      { text: 'Porque !== "denied" significa que ya fue concedido', correct: false, feedback: '❌ "default" también es !== "denied" y aún no ha sido concedido.' },
      { text: 'Para borrar las cookies del sitio', correct: false, feedback: "❌ No interactúa con las cookies." },
    ],
    explanation: 'Evitar pedir permiso cuando `Notification.permission === "denied"` respeta la decisión del usuario y mejora la UX.',
  },
  {
    code: "console.log(typeof Notification.permission);",
    question: "¿Qué devuelve `typeof Notification.permission`?",
    hint: "Representa el estado del permiso como una cadena de texto.",
    options: [
      { text: '"string"', correct: true, feedback: '✅ Notification.permission es una cadena ("default", "granted" o "denied"), por lo que typeof devuelve "string".' },
      { text: '"boolean"', correct: false, feedback: "❌ No es un booleano." },
      { text: '"function"', correct: false, feedback: "❌ Es una propiedad, no una función." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`typeof Notification.permission` es `\"string\"`.",
  },
  {
    code: "// Se pide Notification.requestPermission() dentro de un click de botón:\nbutton.addEventListener(\"click\", () => {\n  Notification.requestPermission();\n});",
    question: "¿Por qué se recomienda solicitar el permiso en respuesta a una acción del usuario (como un clic)?",
    hint: "Los navegadores esperan que el pedido de permiso ocurra por una interacción del usuario y no de forma intrusiva al cargar.",
    options: [
      { text: "Porque responde a una interacción intencional del usuario y evita solicitudes intrusivas o bloqueadas al cargar la página", correct: true, feedback: "✅ Pedir permiso ante un gesto del usuario es una práctica recomendada y alineada con las políticas de los navegadores." },
      { text: "Porque addEventListener solo existe en el objeto Notification", correct: false, feedback: "❌ addEventListener pertenece a EventTarget (como un botón o elemento del DOM)." },
      { text: "Porque así no hace falta comprobar el permiso", correct: false, feedback: "❌ Siempre conviene revisar el estado del permiso y el resultado obtenido." },
      { text: "Porque convierte el permiso en permanente e inmodificable por el usuario", correct: false, feedback: "❌ El usuario siempre puede cambiar los permisos del sitio en la configuración del navegador." },
    ],
    explanation: "Solicitar permisos tras una acción explícita del usuario es una buena práctica clave en Web Notifications.",
  },
  {
    code: "// El permiso se evalúa por origen (origin), por ejemplo https://ejemplo.com",
    question: "¿A qué ámbito se asocia el valor de `Notification.permission`?",
    hint: "Al origen actual (protocolo + dominio + puerto si aplica).",
    options: [
      { text: "Al origen actual", correct: true, feedback: "✅ Notification.permission refleja el permiso concedido para el origen actual." },
      { text: "A todos los sitios web de internet por igual", correct: false, feedback: "❌ Cada origen tiene su propio estado de permiso." },
      { text: "A una sola etiqueta <div>", correct: false, feedback: "❌ No depende de un elemento HTML concreto, sino del origen." },
      { text: "Solo a la sesión de un único bucle for", correct: false, feedback: "❌ Es un estado de permiso del origen en el navegador." },
    ],
    explanation: "`Notification.permission` indica el permiso correspondiente al origen actual.",
  },
  {
    code: 'if ("Notification" in window) {\n  console.log(Notification.permission);\n}',
    question: "¿Por qué se comprueba `\"Notification\" in window` antes de leer `Notification.permission`?",
    hint: "Algunos entornos o navegadores pueden no exponer Notification.",
    options: [
      { text: "Para evitar un ReferenceError si Notification no está disponible en el entorno", correct: true, feedback: "✅ Verificar si existe Notification evita errores en entornos donde la API no está soportada." },
      { text: "Porque 'in' modifica el valor de Notification.permission", correct: false, feedback: "❌ El operador in solo comprueba existencia de propiedad." },
      { text: "Porque Notification.permission solo funciona dentro de un if", correct: false, feedback: "❌ Puede leerse en cualquier lugar donde exista Notification." },
      { text: "Para solicitar permiso automáticamente", correct: false, feedback: "❌ No solicita permiso." },
    ],
    explanation: "Comprobar la existencia de `Notification` previene errores en entornos sin soporte.",
  },
  {
    code: "// El usuario cambia manualmente el permiso del sitio en los ajustes del navegador",
    question: "¿Puede cambiar el valor de `Notification.permission` con el tiempo?",
    hint: "Sí, por ejemplo al responder a requestPermission() o modificar la configuración del sitio en el navegador.",
    options: [
      { text: "Sí, puede cambiar cuando el usuario responde a una solicitud o ajusta los permisos del sitio en el navegador", correct: true, feedback: "✅ El permiso del origen puede cambiar si el usuario responde a requestPermission() o modifica los ajustes del navegador." },
      { text: "No, una vez leído nunca puede cambiar mientras viva el navegador", correct: false, feedback: "❌ Puede cambiar si el usuario otorga/deniega permiso o ajusta la configuración del sitio." },
      { text: "Solo cambia si se reinicia el sistema operativo", correct: false, feedback: "❌ No requiere reiniciar el sistema operativo." },
      { text: "Cambia cada vez que se hace scroll", correct: false, feedback: "❌ Hacer scroll no cambia el permiso." },
    ],
    explanation: "Consultá `Notification.permission` cuando necesites conocer el estado vigente del permiso para el origen.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: 'Dominás Notification.permission: "default", "granted" y "denied", solo lectura y flujo seguro de permisos.' };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de estados o flujo que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los tres estados en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: 'Recordá: Notification.permission es de solo lectura y vale "default", "granted" o "denied".' };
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

function NotificationPermissionChallenge() {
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
  permission: {
    emoji: "🔐",
    title: "Notification.permission",
    desc: 'propiedad estática de solo lectura: "default", "granted" o "denied"',
    color: "#38bdf8",
    code: 'if (Notification.permission === "granted") {\n  new Notification("Mensaje nuevo");\n}',
    role: "Centro de esta página: expone el permiso vigente del usuario para el origen actual.",
    extremo: "ESTADO DE PERMISO",
    accion: "INFORMA DECISIÓN DEL ORIGEN",
    retorno: '"default" | "granted" | "denied"',
    muta: "Solo lectura",
    costo: "O(1)",
  },
  requestPermission: {
    emoji: "🙋",
    title: "Notification.requestPermission()",
    desc: "solicita permiso al usuario para mostrar notificaciones del origen",
    color: "#4ade80",
    code: 'Notification.requestPermission().then((perm) => {\n  console.log(perm);\n});',
    role: "Método estático usado cuando el permiso aún no fue concedido para pedirlo al usuario.",
    extremo: "SOLICITUD DE PERMISO",
    accion: "PIDE AUTORIZACIÓN",
    retorno: "Promise<NotificationPermission>",
    muta: "Solo lectura en .permission",
    costo: "Asíncrono (interacción)",
  },
  NotificationCtor: {
    emoji: "🔔",
    title: "new Notification()",
    desc: "crea una notificación del sistema cuando hay permiso concedido",
    color: "#fbbf24",
    code: 'const n = new Notification("Título", { body: "Cuerpo" });',
    role: "Requiere que el permiso del origen sea 'granted' para mostrar notificaciones.",
    extremo: "CREACIÓN DE AVISO",
    accion: "MUESTRA NOTIFICACIÓN",
    retorno: "Instancia Notification",
    muta: "NO",
    costo: "Asíncrono (sistema)",
  },
  originScope: {
    emoji: "🌐",
    title: "Origen (Origin)",
    desc: "el permiso se evalúa por origen actual del sitio web",
    color: "#c084fc",
    code: '// Cada origen tiene su propio estado de permiso en el navegador',
    role: "Delimita el alcance del permiso: lo concedido o denegado aplica a ese origen.",
    extremo: "ALCANCE DEL PERMISO",
    accion: "AÍSLA POR ORIGEN",
    retorno: "Contexto del origen",
    muta: "NO",
    costo: "O(1)",
  },
};

function NotificationPermissionConceptMap() {
  const [selected, setSelected] = useState("permission");

  const positions = {
    permission: { x: 330, y: 170 },
    requestPermission: { x: 40, y: 20 },
    NotificationCtor: { x: 620, y: 20 },
    originScope: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "permissionConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-rp", target: "requestPermission", sh: "l", th: "b", label: "se consulta antes/tras pedir", color: "#4ade80", animated: true },
    { id: "e-nc", target: "NotificationCtor", sh: "r", th: "b", label: 'habilita al ser "granted"', color: "#fbbf24" },
    { id: "e-os", target: "originScope", sh: "b", th: "t", label: "válido para el origen", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "permission",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "permission" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:notification-permission") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:notification-permission", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Notification.permission aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NotificationPermissionPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔐</div>
        <div>
          <span className="push-hero-badge">📄 Web Notifications API</span>
          <h1 className="push-hero-title">Notification.permission</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Notification.permission</code> es una propiedad estática de <strong>solo lectura</strong> de la interfaz <code>Notification</code> que indica el permiso actual concedido por el usuario al <strong>origen actual</strong> para mostrar notificaciones web, devolviendo <code>&quot;default&quot;</code>, <code>&quot;granted&quot;</code> o <code>&quot;denied&quot;</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el indicador de estado de autorización de notificaciones para el origen del sitio. Permite saber si ya se tiene permiso (<code>&quot;granted&quot;</code>), si fue rechazado (<code>&quot;denied&quot;</code>) o si aún no hay respuesta del usuario (<code>&quot;default&quot;</code>).
        </p>
        <CodeBlock code={'if ("Notification" in window) {\n  console.log("Permiso actual:", Notification.permission);\n}'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Decidir si se puede mostrar una notificación directamente o si primero hay que solicitar permiso.</li>
          <li>Adaptar la interfaz (por ejemplo, mostrar u ocultar un botón de &quot;Activar notificaciones&quot; según el estado).</li>
          <li>Evitar insistir con solicitudes de permiso cuando el usuario ya eligió <code>&quot;denied&quot;</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al leer <code>Notification.permission</code>, se obtiene una cadena con uno de tres valores: <code>&quot;granted&quot;</code> (permiso concedido para el origen), <code>&quot;denied&quot;</code> (permiso denegado) o <code>&quot;default&quot;</code> (decisión desconocida, en cuyo caso la aplicación actúa como si el permiso estuviera denegado). Al ser de solo lectura, el estado se consulta pero no se sobrescribe asignándole un valor.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Tipo / Acceso</h4>
            <p><code>string</code> (solo lectura)</p>
            <p className="param-note">
              Propiedad estática de <code>Notification</code>; no se modifica asignándole un valor directamente.
            </p>
          </div>
          <div className="param-card">
            <h4>Valores posibles</h4>
            <p><code>&quot;default&quot;</code> | <code>&quot;granted&quot;</code> | <code>&quot;denied&quot;</code></p>
            <p className="param-note">
              <code>&quot;granted&quot;</code>: permitido. <code>&quot;denied&quot;</code>: denegado. <code>&quot;default&quot;</code>: aún no decidido (actúa como denegado).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Alterná entre <code>&quot;default&quot;</code>, <code>&quot;granted&quot;</code> y <code>&quot;denied&quot;</code> para observar cómo cambia la lógica de envío y solicitud de permiso.
        </p>
        <NotificationPermissionSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NotificationPermissionExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de evaluación de permiso</h3>
        <NotificationPermissionDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Enviar notificación solo si el permiso está concedido</h4>
            <CodeBlock code={'if ("Notification" in window && Notification.permission === "granted") {\n  new Notification("Recordatorio", {\n    body: "Tenés una tarea pendiente.",\n  });\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Consultar permiso y pedirlo si aún está en &quot;default&quot;</h4>
            <CodeBlock code={'function asegurarPermiso() {\n  if (!("Notification" in window)) return;\n\n  if (Notification.permission === "granted") {\n    new Notification("Notificaciones activas");\n  } else if (Notification.permission !== "denied") {\n    Notification.requestPermission().then((permission) => {\n      if (permission === "granted") {\n        new Notification("¡Permiso concedido!");\n      }\n    });\n  }\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: intentar cambiar Notification.permission por asignación</h4>
            <CodeBlock code={'// Incorrecto: Notification.permission es de solo lectura\n// Notification.permission = "granted";\n\n// Correcto: se solicita al usuario mediante Notification.requestPermission()'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar &quot;default&quot; como permiso concedido</strong>
              Cuando el valor es <code>&quot;default&quot;</code>, la decisión aún no fue tomada y la app actúa como si estuviera denegado hasta obtener <code>&quot;granted&quot;</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar asignar un valor a Notification.permission</strong>
              Es una propiedad de solo lectura; los permisos se obtienen a través de la decisión del usuario y <code>Notification.requestPermission()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pedir permiso repetidamente cuando el estado ya es &quot;denied&quot;</strong>
              Si el usuario denegó el permiso para el origen, conviene respetar esa elección y no insistir en cada visita.
            </div>
          </div>
        </div>

        <NotificationPermissionChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Flujos de alertas y recordatorios:</strong> verificar si hay autorización antes de disparar avisos del sistema.</li>
          <li><Briefcase size={14} /> <strong>Configuración de usuario en apps web:</strong> mostrar el estado actual del permiso y habilitar la activación bajo demanda.</li>
          <li><Briefcase size={14} /> <strong>Control de UX respetuoso:</strong> evitar cuadros de diálogo intrusivos cuando el permiso ya está concedido o denegado.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NotificationPermissionConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Notification.permission</code> es como <strong>el cartel de acceso en la puerta del sitio para enviar avisos</strong>: puede decir <code>&quot;granted&quot;</code> (pase habilitado), <code>&quot;denied&quot;</code> (acceso denegado) o <code>&quot;default&quot;</code> (aún no consultado, por lo que no podés pasar directo sin pedir permiso).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Notification/permission_static" target="_blank" rel="noreferrer">
              Notification: permission static property
            </a>{" "}
           
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API" target="_blank" rel="noreferrer">
              Using the Notifications API
            </a>{" "}
           
          </li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}