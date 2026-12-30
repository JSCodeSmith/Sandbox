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
import "./NotificationRequestPermissionPage.css";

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
function ReqPermFlowNode({ data }) {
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

function ReqPermConceptNode({ data }) {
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

const nodeTypes = { reqPermFlow: ReqPermFlowNode, reqPermConcept: ReqPermConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const MOCK_CHOICES = [
  {
    value: "granted",
    label: 'Simular: "granted"',
    summary: 'La Promise resuelve con "granted": el usuario permitió notificaciones para este origen.',
  },
  {
    value: "denied",
    label: 'Simular: "denied"',
    summary: 'La Promise resuelve con "denied": el usuario bloqueó/denegó notificaciones para este origen.',
  },
  {
    value: "default",
    label: 'Simular: "default"',
    summary: 'La Promise resuelve con "default": la decisión quedó sin definir y la app actúa como denegado.',
  },
];

function NotificationRequestPermissionSimulator() {
  const supported = typeof window !== "undefined" && "Notification" in window && typeof Notification.requestPermission === "function";
  const [mockOutcome, setMockOutcome] = useState("granted");
  const [resolvedPermission, setResolvedPermission] = useState(
    supported ? Notification.permission : "default"
  );
  const [resolving, setResolving] = useState(false);
  const [logText, setLogText] = useState(
    'Elegí una respuesta simulada (o usá "Pedir permiso real") y hacé clic en "Llamar requestPermission()" para ver cómo resuelve la Promise.'
  );
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const simulateRequest = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setResolving(true);
    setLogText("Promise pendiente: esperando respuesta del diálogo de permiso del usuario...");

    timerRef.current = setTimeout(() => {
      const choice = MOCK_CHOICES.find((c) => c.value === mockOutcome) || MOCK_CHOICES[0];
      setResolvedPermission(choice.value);
      setResolving(false);
      setLogText(`Promise resuelta con "${choice.value}". ${choice.summary}`);
    }, 550);
  };

  const requestNativePermission = async () => {
    if (!supported) {
      setLogText("Notification.requestPermission() no está disponible en este entorno; usá la simulación.");
      return;
    }
    try {
      setResolving(true);
      setLogText("Solicitando permiso real al navegador mediante Notification.requestPermission()...");
      const result = await Notification.requestPermission();
      setResolvedPermission(result);
      setResolving(false);
      setLogText(`Respuesta real del navegador: "${result}" (Notification.permission actual: "${Notification.permission}").`);
    } catch (err) {
      setResolving(false);
      setLogText(`La llamada devolvió un error: ${err?.message || "no se pudo solicitar el permiso"}.`);
    }
  };

  const resetSim = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setResolving(false);
    setResolvedPermission(supported ? Notification.permission : "default");
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {MOCK_CHOICES.map((ch) => (
            <button
              key={ch.value}
              className={`fe-pill-btn ${mockOutcome === ch.value ? "active" : ""}`}
              onClick={() => setMockOutcome(ch.value)}
            >
              {ch.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>const perm = await Notification.requestPermission()</code>
          </div>

          <div className="nrp-eval-card">
            <div className="nrp-value-display">
              <span className="nrp-value-raw">resultado: &quot;{resolvedPermission}&quot;</span>
              <span className="nrp-value-type">
                retorno: Promise&lt;string&gt; · gesto de usuario: recomendado
              </span>
            </div>
            <div
              className={`state-value state-badge ${
                resolving
                  ? "nrp-default"
                  : resolvedPermission === "granted"
                  ? "nrp-granted"
                  : resolvedPermission === "denied"
                  ? "nrp-denied"
                  : "nrp-default"
              }`}
            >
              {resolving ? "PENDING" : resolvedPermission.toUpperCase()}
            </div>
          </div>

          <div className="nrp-checks-row">
            <div className="nrp-check-pill info">
              <span className="nrp-check-label">1. Tipo retorno</span>
              <span className="nrp-check-val">Promise</span>
            </div>
            <div className={`nrp-check-pill ${resolvedPermission === "granted" ? "pass" : "warn"}`}>
              <span className="nrp-check-label">2. Permiso final</span>
              <span className="nrp-check-val">&quot;{resolvedPermission}&quot;</span>
            </div>
            <div className="nrp-check-pill pass">
              <span className="nrp-check-label">3. Disparador</span>
              <span className="nrp-check-val">Clic / Acción</span>
            </div>
          </div>

          <div className="nrp-controls-bar">
            <button className="sim-btn-primary" onClick={simulateRequest} disabled={resolving}>
              <Play size={14} /> Llamar requestPermission()
            </button>
            <button className="sim-btn-ghost" onClick={requestNativePermission} disabled={resolving}>
              Pedir permiso real
            </button>
            <button className="sim-btn-ghost" onClick={resetSim}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="nrp-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${resolvedPermission === "granted" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resolución de la Promise</div>
          <div className="pop-return-value">&quot;{resolvedPermission}&quot;</div>
          <div className="pop-return-type">
            <code>Notification.requestPermission()</code> devuelve una <code>Promise</code> que se resuelve con la cadena elegida (<code>&quot;granted&quot;</code>, <code>&quot;denied&quot;</code> o <code>&quot;default&quot;</code>).
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">promise</span>
          <motion.span
            key={String(resolving)}
            className={`state-value ${resolving ? "nrp-default" : "nrp-granted"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 12 }}
          >
            {resolving ? "PENDING" : "FULFILLED"}
          </motion.span>
          <span className="state-desc">Estado de la promesa.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resolución</span>
          <span className="state-value" style={{ fontSize: 12 }}>&quot;{resolvedPermission}&quot;</span>
          <span className="state-desc">Cadena devuelta.</span>
        </div>
        <div className="state-card">
          <span className="state-label">sintaxis</span>
          <span className="state-value" style={{ fontSize: 11 }}>Promise / async</span>
          <span className="state-desc">Callback obsoleto.</span>
        </div>
        <div className="state-card">
          <span className="state-label">interacción</span>
          <span className="state-value" style={{ fontSize: 11 }}>User gesture</span>
          <span className="state-desc">Ante acción del usuario.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · invocar dentro de una interacción del usuario", line: 'btn.addEventListener("click", async () => { // respuesta a interacción' },
  { tag: "paso 2 · llamar a Notification.requestPermission()", line: "const permission = await Notification.requestPermission(); // devuelve Promise" },
  { tag: "paso 3 · esperar decisión del usuario", line: '// el usuario elige permitir o denegar (o deja sin definir)' },
  { tag: "paso 4 · actuar según la cadena resuelta", line: 'if (permission === "granted") { new Notification("¡Activado!"); }' },
];

function NotificationRequestPermissionExecutionFlow() {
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
      id: "r1", type: "reqPermFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · GESTO", title: "Responder a interacción del usuario", desc: "Por ejemplo, el clic en un botón de activar", color: "#38bdf8", state: stateOf("r1") },
    },
    {
      id: "r2", type: "reqPermFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SOLICITAR", title: "Notification.requestPermission()", desc: "Devuelve una Promise que solicita permiso", color: "#fbbf24", state: stateOf("r2") },
    },
    {
      id: "r3", type: "reqPermFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RESOLVER", title: "Recibir decisión del usuario", desc: 'Resuelve con "granted", "denied" o "default"', color: "#c084fc", state: stateOf("r3") },
    },
    {
      id: "r4", type: "reqPermFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · EJECUTAR", title: "Aplicar lógica según permiso", desc: 'Muestra notificación si es "granted"', color: "#4ade80", state: stateOf("r4") },
    },
  ];

  const edges = [
    ["r1", "r2", "acción del usuario"],
    ["r2", "r3", "Promise en curso"],
    ["r3", "r4", "permiso resuelto"],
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
          <div className="exec-code-header">🖥️ Lógica de Notification.requestPermission()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de solicitud de permiso."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · devuelve una Promise con el permiso elegido"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SOLICITUD DE PERMISO
   ══════════════════════════════════════════════ */
function NotificationRequestPermissionDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Solicitando…" : "Simular requestPermission()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🙋 SOLICITUD</span>
            <span className="mut-side-title">origen actual</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>Notification.requestPermission()</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Promise</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✅ RESUELTA" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">estado del permiso</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resuelve con</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? '"granted" | "denied" | "default"' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular requestPermission() para ver qué devuelve el método."}
        {phase === "running" && "⚙️ Esperando resolución de la Promise de permiso..."}
        {phase === "done" && '✅ Listo: devuelve una Promise que resuelve con "granted", "denied" o "default".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const promesa = Notification.requestPermission();",
    question: "¿Qué devuelve `Notification.requestPermission()` en su forma estándar moderna?",
    hint: "Devuelve una Promise que resuelve con una cadena que indica el permiso.",
    options: [
      { text: 'Una Promise que resuelve con un string ("granted", "denied" o "default")', correct: true, feedback: '✅ Notification.requestPermission() devuelve una Promise que se resuelve con la cadena del permiso elegido.' },
      { text: "Un booleano true o false de forma síncrona", correct: false, feedback: "❌ Devuelve una Promise (asíncrona) con una cadena, no un booleano síncrono." },
      { text: "Una instancia de Notification", correct: false, feedback: "❌ Las notificaciones se crean con new Notification(...) cuando hay permiso." },
      { text: "Un número entero", correct: false, feedback: "❌ Resuelve con una cadena de texto." },
    ],
    explanation: "`Notification.requestPermission()` retorna una `Promise` que resuelve con el estado del permiso (`\"granted\"`, `\"denied\"` o `\"default\"`).",
  },
  {
    code: "// Sintaxis antigua con callback:\nNotification.requestPermission((perm) => {\n  console.log(perm);\n});",
    question: "⚠️ Caso trampa: ¿qué ocurre con el uso de `Notification.requestPermission(callback)` con un argumento callback?",
    hint: "Está obsoleto (deprecated) en favor de la sintaxis basada en Promise.",
    options: [
      { text: "Está obsoleto (deprecated) en favor de la sintaxis que devuelve una Promise", correct: true, feedback: "✅ Pasar un callback está en desuso/obsoleto; se prefiere usar la Promise devuelta por Notification.requestPermission()." },
      { text: "Es la única forma válida en JavaScript moderno", correct: false, feedback: "❌ La forma moderna y recomendada es usar la Promise (.then() o await)." },
      { text: "Hace que la función sea síncrona", correct: false, feedback: "❌ No convierte la solicitud en síncrona." },
      { text: "Cancela el permiso automáticamente", correct: false, feedback: "❌ No cancela el permiso." },
    ],
    explanation: "La sintaxis con callback está obsoleta en favor del retorno de `Promise` (`then` / `async-await`).",
  },
  {
    code: 'button.addEventListener("click", async () => {\n  const permission = await Notification.requestPermission();\n  if (permission === "granted") {\n    new Notification("¡Notificaciones habilitadas!");\n  }\n});',
    question: "¿Por qué conviene llamar a `Notification.requestPermission()` dentro de un manejador de evento de usuario (como `click`)?",
    hint: "La solicitud debe hacerse en respuesta a la interacción del usuario.",
    options: [
      { text: "Porque responde a una interacción intencional del usuario y evita pedidos automáticos o intrusivos al cargar", correct: true, feedback: "✅ Solicitar el permiso ante una interacción del usuario sigue las buenas prácticas y políticas de los navegadores." },
      { text: "Porque await no funciona fuera de addEventListener", correct: false, feedback: "❌ await funciona dentro de cualquier función async." },
      { text: "Porque así no hace falta comprobar el valor de permission", correct: false, feedback: "❌ Siempre debés comprobar si el permiso fue concedido ('granted')." },
      { text: "Porque oculta el botón automáticamente", correct: false, feedback: "❌ No modifica elementos del DOM por sí solo." },
    ],
    explanation: "Solicitar permisos ante una acción explícita del usuario es una práctica recomendada y esperada por los navegadores.",
  },
  {
    code: 'const perm = await Notification.requestPermission();\n// Supongamos que el usuario cierra o ignora sin decidir ("default")',
    question: "⚠️ Caso trampa: si el resultado es `\"default\"`, ¿qué significa?",
    hint: "La decisión del usuario es desconocida y la aplicación actúa como si el permiso estuviera denegado.",
    options: [
      { text: "La decisión del usuario es desconocida y la app actúa como si el permiso estuviera denegado", correct: true, feedback: '✅ Cuando el estado es "default", la decisión es desconocida y se actúa como si el permiso estuviera denegado.' },
      { text: "Que el permiso quedó aprobado temporalmente por 5 minutos", correct: false, feedback: '❌ "default" no concede permiso para mostrar notificaciones.' },
      { text: "Que se lanzó una excepción", correct: false, feedback: '❌ "default" es un valor válido de estado.' },
      { text: "Que ya podés mostrar notificaciones sin permiso", correct: false, feedback: "❌ Requiere permiso concedido ('granted')." },
    ],
    explanation: 'Con `"default"`, la decisión es desconocida y la aplicación actúa como si el permiso estuviera denegado.',
  },
  {
    code: 'if (Notification.permission !== "denied") {\n  Notification.requestPermission().then((perm) => {\n    console.log("Permiso:", perm);\n  });\n}',
    question: "¿Por qué se suele revisar `Notification.permission !== \"denied\"` antes de invocar `Notification.requestPermission()`?",
    hint: 'Si ya fue denegado ("denied"), no conviene insistir pidiendo permiso.',
    options: [
      { text: 'Para evitar insistir pidiendo permiso cuando ya fue denegado ("denied")', correct: true, feedback: '✅ Si el permiso ya está en "denied", no conviene molestar al usuario repitiendo solicitudes.' },
      { text: "Porque .then() no existe en Promise", correct: false, feedback: "❌ Promise sí cuenta con .then()." },
      { text: "Porque requestPermission() es una propiedad y no un método", correct: false, feedback: "❌ requestPermission() es un método estático de Notification." },
      { text: "Porque !== 'denied' garantiza 'granted'", correct: false, feedback: "❌ 'default' también cumple !== 'denied' sin haber sido concedido." },
    ],
    explanation: 'Comprobar `Notification.permission !== "denied"` evita insistir cuando el usuario ya denegó el permiso.',
  },
  {
    code: "console.log(typeof Notification.requestPermission);",
    question: "¿Qué devuelve `typeof Notification.requestPermission`?",
    hint: "Es un método (una función).",
    options: [
      { text: '"function"', correct: true, feedback: '✅ Notification.requestPermission es un método estático (una función), por lo que typeof devuelve "function".' },
      { text: '"string"', correct: false, feedback: "❌ Notification.permission es string; requestPermission es una función." },
      { text: '"boolean"', correct: false, feedback: "❌ No es un booleano." },
      { text: '"undefined"', correct: false, feedback: "❌ Es una función definida en Notification." },
    ],
    explanation: "`Notification.requestPermission` es una función (`\"function\"`).",
  },
  {
    code: "new NotificationRequestPermission();",
    question: "⚠️ Caso trampa: ¿se llama sobre una instancia (`new Notification().requestPermission()`) o como método estático (`Notification.requestPermission()`)?",
    hint: "Es un método estático de la interfaz Notification.",
    options: [
      { text: "Como método estático sobre Notification: Notification.requestPermission()", correct: true, feedback: "✅ requestPermission() es un método estático de Notification, no un constructor ni un método de instancia." },
      { text: "Con new NotificationRequestPermission()", correct: false, feedback: "❌ Esa clase no existe." },
      { text: "Solo en instancias creadas con new Notification()", correct: false, feedback: "❌ Es un método estático de Notification." },
      { text: "Llamando a window.requestPermission()", correct: false, feedback: "❌ Se invoca sobre Notification.requestPermission()." },
    ],
    explanation: "`requestPermission()` es un método estático de `Notification` (`Notification.requestPermission()`).",
  },
  {
    code: "// Se llama a Notification.requestPermission() dentro de un contexto no seguro o bloqueado",
    question: "¿En qué tipo de contexto está disponible/permitida la solicitud de permisos de notificaciones?",
    hint: "En contextos seguros (como HTTPS).",
    options: [
      { text: "En contextos seguros (HTTPS)", correct: true, feedback: "✅ Las notificaciones web y la solicitud de permiso requieren un contexto seguro (HTTPS)." },
      { text: "Solo en conexiones HTTP sin cifrar", correct: false, feedback: "❌ Los contextos no seguros (HTTP) no cumplen los requisitos de contexto seguro." },
      { text: "Solo dentro de hojas de estilo CSS", correct: false, feedback: "❌ Es una API de JavaScript / Web APIs." },
      { text: "No tiene restricciones de contexto", correct: false, feedback: "❌ Requiere contexto seguro." },
    ],
    explanation: "La API de notificaciones y `requestPermission()` se aplican en contextos seguros (HTTPS).",
  },
  {
    code: 'async function activarAvisos() {\n  const state = await Notification.requestPermission();\n  return state;\n}',
    question: "¿Qué hace `await Notification.requestPermission()` dentro de una función `async`?",
    hint: "Espera a que la Promise se resuelva y entrega el string del permiso.",
    options: [
      { text: "Espera a que la Promise resuelva y devuelve la cadena con el estado del permiso", correct: true, feedback: '✅ await espera la resolución de la Promise y entrega el string ("granted", "denied" o "default").' },
      { text: "Bloquea el navegador de forma síncrona durante 10 segundos", correct: false, feedback: "❌ await pausa la ejecución de la función async de forma no bloqueante para el resto del hilo." },
      { text: "Devuelve siempre undefined", correct: false, feedback: "❌ Resuelve con la cadena del permiso elegido." },
      { text: "Crea una notificación sin preguntar al usuario", correct: false, feedback: "❌ Solicita permiso; crear una notificación se hace con new Notification(...) si fue concedido." },
    ],
    explanation: "`await Notification.requestPermission()` devuelve el string resuelto por la `Promise`.",
  },
  {
    code: '// Una vez que el usuario ya eligió "granted" o "denied" para el origen:\n// se vuelve a invocar Notification.requestPermission()',
    question: "¿Qué suele ocurrir si el usuario ya respondió previamente a la solicitud de permiso para ese origen?",
    hint: "La Promise resuelve con el estado ya establecido sin necesidad de mostrar de nuevo el diálogo.",
    options: [
      { text: "La Promise resuelve con el permiso ya establecido para el origen sin mostrar nuevamente el cuadro de diálogo", correct: true, feedback: "✅ Cuando ya hay una decisión persistida para el origen, la Promise resuelve con ese estado sin reabrir el cuadro de permiso." },
      { text: "Borra el permiso y vuelve a 'default'", correct: false, feedback: "❌ No restablece el permiso a 'default'." },
      { text: "Cierra el navegador", correct: false, feedback: "❌ No cierra el navegador." },
      { text: "Devuelve un objeto Error", correct: false, feedback: "❌ Resuelve con el string del estado." },
    ],
    explanation: "Si el origen ya tiene un permiso definido, `Notification.requestPermission()` resuelve con ese estado.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Notification.requestPermission(): Promise, valores resueltos, gesto de usuario y buenas prácticas." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de Promise o flujo que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá las distintas respuestas en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Notification.requestPermission() devuelve una Promise que resuelve con el permiso elegido." };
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

function NotificationRequestPermissionChallenge() {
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
  requestPermission: {
    emoji: "🙋",
    title: "Notification.requestPermission()",
    desc: "solicita permiso al usuario para mostrar notificaciones del origen y devuelve una Promise",
    color: "#38bdf8",
    code: 'Notification.requestPermission().then((permission) => {\n  console.log("Permiso:", permission);\n});',
    role: "Centro de esta página: inicia la solicitud de permiso para el origen actual y resuelve con la elección.",
    extremo: "PEDIR PERMISO",
    accion: "SOLICITA AUTORIZACIÓN",
    retorno: "Promise<string>",
    muta: "No altera directamente",
    costo: "Asíncrono (Promise)",
  },
  permissionProp: {
    emoji: "🔐",
    title: "Notification.permission",
    desc: "propiedad estática de solo lectura que refleja el estado actual del permiso",
    color: "#4ade80",
    code: 'if (Notification.permission === "granted") { /* ... */ }',
    role: "Permite consultar el estado vigente sin disparar una solicitud de permiso.",
    extremo: "ESTADO VIGENTE",
    accion: "LEE PERMISO ACTUAL",
    retorno: '"default" | "granted" | "denied"',
    muta: "Solo lectura",
    costo: "O(1)",
  },
  userGesture: {
    emoji: "👆",
    title: "Interacción del usuario",
    desc: "solicitar permiso en respuesta a un evento del usuario evita prompts intrusivos",
    color: "#fbbf24",
    code: 'btn.addEventListener("click", () => Notification.requestPermission());',
    role: "Buena práctica clave: pedir permiso cuando el usuario decide activar notificaciones.",
    extremo: "BUENA PRÁCTICA UX",
    accion: "DISPARA ANTE ACCIÓN",
    retorno: "Evento de usuario",
    muta: "NO",
    costo: "Inmediato",
  },
  NotificationCtor: {
    emoji: "🔔",
    title: "new Notification()",
    desc: "crea una notificación del sistema una vez concedido el permiso",
    color: "#c084fc",
    code: 'if (perm === "granted") new Notification("Aviso");',
    role: "Paso posterior cuando el permiso se encuentra en 'granted'.",
    extremo: "MOSTRAR AVISO",
    accion: "CREA NOTIFICACIÓN",
    retorno: "Instancia Notification",
    muta: "NO",
    costo: "Asíncrono",
  },
};

function NotificationRequestPermissionConceptMap() {
  const [selected, setSelected] = useState("requestPermission");

  const positions = {
    requestPermission: { x: 330, y: 170 },
    permissionProp: { x: 40, y: 20 },
    userGesture: { x: 620, y: 20 },
    NotificationCtor: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "reqPermConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-pp", target: "permissionProp", sh: "l", th: "b", label: "actualiza estado leído", color: "#4ade80", animated: true },
    { id: "e-ug", target: "userGesture", sh: "r", th: "b", label: "ideal tras clic/acción", color: "#fbbf24" },
    { id: "e-nc", target: "NotificationCtor", sh: "b", th: "t", label: 'habilita si es "granted"', color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "requestPermission",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "requestPermission" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:notification-requestpermission") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:notification-requestpermission", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Notification.requestPermission() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NotificationRequestPermissionPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🙋</div>
        <div>
          <span className="push-hero-badge">📄 Web Notifications API</span>
          <h1 className="push-hero-title">Notification.requestPermission()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Notification.requestPermission()</code> es un método estático de la interfaz <code>Notification</code> que solicita permiso al usuario para que el origen actual pueda mostrar notificaciones del sistema y devuelve una <code>Promise</code> que se resuelve con una cadena que indica el permiso elegido (<code>&quot;granted&quot;</code>, <code>&quot;denied&quot;</code> o <code>&quot;default&quot;</code>).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método estándar para pedir autorización al usuario antes de mostrar notificaciones web para el origen actual. Se recomienda invocarlo en respuesta a una interacción del usuario (como un clic) y manejar su resolución mediante la <code>Promise</code> devuelta.
        </p>
        <CodeBlock code={'btn.addEventListener("click", async () => {\n  const permission = await Notification.requestPermission();\n  if (permission === "granted") {\n    new Notification("¡Listo! Notificaciones activadas.");\n  }\n});'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Solicitar autorización al usuario para mostrar alertas o avisos del sistema desde el origen actual</li>
          <li>Conocer de forma asíncrona (mediante una Promise) si el usuario concedió o denegó el permiso</li>
          <li>Activar notificaciones bajo demanda cuando el usuario interactúa con la aplicación</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>Notification.requestPermission()</code>, el método devuelve una <code>Promise</code> que se resuelve con una cadena que indica el permiso elegido por el usuario (<code>&quot;granted&quot;</code> si lo concedió, <code>&quot;denied&quot;</code> si lo denegó, o <code>&quot;default&quot;</code> si la decisión es desconocida y la aplicación actúa como denegado). La sintaxis anterior basada en un argumento <code>callback</code> está en desuso (<em>deprecated</em>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>sin parámetros (callback obsoleto)</code></p>
            <p className="param-note">
              No requiere parámetros en su uso moderno; un argumento <code>callback</code> opcional está en desuso (<em>deprecated</em>) en favor de la <code>Promise</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise&lt;string&gt;</code></p>
            <p className="param-note">
              Devuelve una <code>Promise</code> que resuelve con <code>&quot;granted&quot;</code>, <code>&quot;denied&quot;</code> o <code>&quot;default&quot;</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá distintas resoluciones de la <code>Promise</code> o solicitá el permiso real del navegador en una acción de clic.
        </p>
        <NotificationRequestPermissionSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NotificationRequestPermissionExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de solicitud de permiso</h3>
        <NotificationRequestPermissionDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Solicitar permiso con Promise (.then) en el clic de un botón</h4>
            <CodeBlock code={'document.querySelector("#enable-btn").addEventListener("click", () => {\n  if (!("Notification" in window)) return;\n\n  if (Notification.permission === "granted") {\n    new Notification("Ya tenés permiso activo.");\n  } else if (Notification.permission !== "denied") {\n    Notification.requestPermission().then((permission) => {\n      if (permission === "granted") {\n        new Notification("¡Permiso concedido!");\n      }\n    });\n  }\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Uso con async / await</h4>
            <CodeBlock code={'async function pedirPermisoNotificaciones() {\n  if (!("Notification" in window)) return "default";\n  const permission = await Notification.requestPermission();\n  return permission;\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: usar el callback obsoleto o pedir permiso sin gesto del usuario</h4>
            <CodeBlock code={'// Evitá la sintaxis con callback obsoleta:\n// Notification.requestPermission((perm) => { ... });\n\n// Preferí la Promise en respuesta a una interacción del usuario:\n// Notification.requestPermission().then((perm) => { ... });'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar &quot;default&quot; como permiso concedido</strong>
              Cuando la resolución es <code>&quot;default&quot;</code>, la decisión del usuario es desconocida y la aplicación actúa como si el permiso estuviera denegado.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Solicitar permiso sin responder a una interacción del usuario</strong>
              La solicitud debe realizarse en respuesta a la interacción del usuario (como un clic) y no de forma intrusiva.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Depender del parámetro callback en desuso</strong>
              La sintaxis con <code>callback</code> está <em>deprecated</em>; trabajá con la <code>Promise</code> devuelta.
            </div>
          </div>
        </div>

        <NotificationRequestPermissionChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Botón de activar avisos:</strong> pedir permiso cuando el usuario decide habilitar recordatorios o alertas</li>
          <li><Briefcase size={14} /> <strong>Onboarding de aplicaciones web:</strong> solicitar autorización en el momento en que el usuario activa funciones de notificación</li>
          <li><Briefcase size={14} /> <strong>Flujos asíncronos con async/await:</strong> esperar la respuesta del permiso antes de mostrar una notificación inicial</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NotificationRequestPermissionConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Notification.requestPermission()</code> es como <strong>tocar el timbre para pedir permiso de entrar a mandar avisos</strong>: le hacés la consulta al usuario en un momento oportuno y esperás su respuesta (la <code>Promise</code>) para saber si te dio luz verde (<code>&quot;granted&quot;</code>) o no.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Notification/requestPermission_static" target="_blank" rel="noreferrer">
              Notification: requestPermission() static method
            </a>{" "}
           
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API" target="_blank" rel="noreferrer">
              Notifications API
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