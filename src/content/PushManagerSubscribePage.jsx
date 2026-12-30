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
import "./PushManagerSubscribePage.css";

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
function SubscribeFlowNode({ data }) {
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

function SubscribeConceptNode({ data }) {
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

const nodeTypes = { subscribeFlow: SubscribeFlowNode, subscribeConcept: SubscribeConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const SAMPLE_VAPID_KEY = "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U";

function PushManagerSubscribeSimulator() {
  const hasPushApi = typeof navigator !== "undefined" && "serviceWorker" in navigator && "PushManager" in window;
  const [userVisibleOnly, setUserVisibleOnly] = useState(true);
  const [appServerKey, setAppServerKey] = useState(SAMPLE_VAPID_KEY);
  const [promiseStatus, setPromiseStatus] = useState("IDLE"); // IDLE | PENDING | RESOLVED | REJECTED
  const [subscriptionInfo, setSubscriptionInfo] = useState(null);
  const [logText, setLogText] = useState(
    'Configurá userVisibleOnly y applicationServerKey, luego hacé clic en "Llamar subscribe()" para simular o consultar la suscripción.'
  );
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const runSubscribeSimulation = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPromiseStatus("PENDING");
    setLogText("Promise pendiente: solicitando suscripción al servicio push con options...");

    timerRef.current = setTimeout(() => {
      if (!userVisibleOnly) {
        setPromiseStatus("REJECTED");
        setSubscriptionInfo(null);
        setLogText(
          'Promise rechazada: varios navegadores (como Chrome y Edge) exigen userVisibleOnly: true y rechazan la Promise si es false u omitido.'
        );
        return;
      }

      const trimmedKey = appServerKey.trim();
      const mockEndpoint = "https://push.example.org/subscriptions/sub_9482a1";
      setPromiseStatus("RESOLVED");
      setSubscriptionInfo({
        endpoint: mockEndpoint,
        userVisibleOnly: true,
        hasKey: Boolean(trimmedKey),
      });
      setLogText(
        `Promise resuelta en PushSubscription:\n• endpoint: "${mockEndpoint}"\n• userVisibleOnly: true\n• applicationServerKey: ${trimmedKey ? "configurada (P-256)" : "no indicada"}`
      );
    }, 550);
  };

  const checkExistingSubscription = async () => {
    if (!hasPushApi) {
      setLogText("ServiceWorker / PushManager no está disponible en este entorno; usá el simulador.");
      return;
    }
    try {
      setPromiseStatus("PENDING");
      setLogText("Consultando navigator.serviceWorker.ready y pushManager.getSubscription()...");
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        setPromiseStatus("RESOLVED");
        setSubscriptionInfo({
          endpoint: existing.endpoint,
          userVisibleOnly: Boolean(existing.options?.userVisibleOnly),
          hasKey: Boolean(existing.options?.applicationServerKey),
        });
        setLogText(`Suscripción activa encontrada: ${existing.endpoint}`);
      } else {
        setPromiseStatus("IDLE");
        setSubscriptionInfo(null);
        setLogText("No hay una PushSubscription activa registrada todavía en este Service Worker.");
      }
    } catch (err) {
      setPromiseStatus("REJECTED");
      setLogText(`Error al consultar PushManager: ${err?.message || "falló la operación"}`);
    }
  };

  const resetSim = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setPromiseStatus("IDLE");
    setSubscriptionInfo(null);
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${userVisibleOnly ? "active" : ""}`}
            onClick={() => setUserVisibleOnly(true)}
          >
            userVisibleOnly: true
          </button>
          <button
            className={`fe-pill-btn ${!userVisibleOnly ? "active" : ""}`}
            onClick={() => setUserVisibleOnly(false)}
          >
            userVisibleOnly: false
          </button>
          <button
            className="fe-pill-btn"
            onClick={() => setAppServerKey(SAMPLE_VAPID_KEY)}
          >
            Cargar clave VAPID ejemplo
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>registration.pushManager.subscribe({"{"} userVisibleOnly: {String(userVisibleOnly)}, applicationServerKey {"}"})</code>
          </div>

          <div className="pm-eval-card">
            <div className="pm-value-display">
              <span className="pm-value-raw">
                {subscriptionInfo ? "PushSubscription" : "Promise<PushSubscription>"}
              </span>
              <span className="pm-value-type">
                {subscriptionInfo
                  ? `endpoint: ${subscriptionInfo.endpoint}`
                  : `contexto seguro (HTTPS) · userVisibleOnly: ${userVisibleOnly}`}
              </span>
            </div>
            <div
              className={`state-value state-badge ${
                promiseStatus === "RESOLVED"
                  ? "pm-ok"
                  : promiseStatus === "REJECTED"
                  ? "pm-err"
                  : "pm-pending"
              }`}
            >
              {promiseStatus}
            </div>
          </div>

          <div className="pm-checks-row">
            <div className={`pm-check-pill ${userVisibleOnly ? "pass" : "bad"}`}>
              <span className="pm-check-label">1. userVisibleOnly</span>
              <span className="pm-check-val">{String(userVisibleOnly)}</span>
            </div>
            <div className={`pm-check-pill ${appServerKey.trim() ? "pass" : "warn"}`}>
              <span className="pm-check-label">2. Server Key</span>
              <span className="pm-check-val">{appServerKey.trim() ? "Definida" : "Omitida"}</span>
            </div>
            <div className={`pm-check-pill ${promiseStatus === "RESOLVED" ? "pass" : "info"}`}>
              <span className="pm-check-label">3. Retorno</span>
              <span className="pm-check-val">PushSubscription</span>
            </div>
          </div>

          <div className="pm-controls-bar">
            <input
              type="text"
              className="pm-input"
              value={appServerKey}
              onChange={(e) => setAppServerKey(e.target.value)}
              placeholder="applicationServerKey (clave pública ECDSA P-256 en Base64)"
              aria-label="applicationServerKey"
            />
          </div>

          <div className="pm-controls-bar">
            <button className="sim-btn-primary" onClick={runSubscribeSimulation} disabled={promiseStatus === "PENDING"}>
              <Play size={14} /> Llamar subscribe()
            </button>
            <button className="sim-btn-ghost" onClick={checkExistingSubscription} disabled={promiseStatus === "PENDING"}>
              Consultar getSubscription()
            </button>
            <button className="sim-btn-ghost" onClick={resetSim}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="pm-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${promiseStatus === "RESOLVED" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno del método</div>
          <div className="pop-return-value">
            {promiseStatus === "RESOLVED"
              ? "Promise resuelta → PushSubscription"
              : promiseStatus === "REJECTED"
              ? "Promise rechazada (revisar opciones / permiso)"
              : "Promise<PushSubscription>"}
          </div>
          <div className="pop-return-type">
            <code>pushManager.subscribe(options)</code> devuelve una <code>Promise</code> que resuelve en un objeto <code>PushSubscription</code> (con detalles como <code>endpoint</code>) para enviarlo a tu servidor de aplicaciones.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">promise</span>
          <motion.span
            key={promiseStatus}
            className={`state-value ${
              promiseStatus === "RESOLVED"
                ? "pm-ok"
                : promiseStatus === "REJECTED"
                ? "pm-err"
                : "pm-pending"
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 11 }}
          >
            {promiseStatus}
          </motion.span>
          <span className="state-desc">Estado de la promesa.</span>
        </div>
        <div className="state-card">
          <span className="state-label">visibleOnly</span>
          <span className="state-value" style={{ fontSize: 12 }}>{String(userVisibleOnly)}</span>
          <span className="state-desc">Mensajes visibles.</span>
        </div>
        <div className="state-card">
          <span className="state-label">contexto</span>
          <span className="state-value" style={{ fontSize: 12 }}>HTTPS</span>
          <span className="state-desc">Contexto seguro.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resuelve en</span>
          <span className="state-value" style={{ fontSize: 10 }}>PushSubscription</span>
          <span className="state-desc">Contiene endpoint.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · registrar y esperar Service Worker listo", line: "const reg = await navigator.serviceWorker.ready; // acceso a pushManager" },
  { tag: "paso 2 · configurar options (userVisibleOnly y clave)", line: "const options = { userVisibleOnly: true, applicationServerKey }; // opciones" },
  { tag: "paso 3 · invocar reg.pushManager.subscribe(options)", line: "const subscription = await reg.pushManager.subscribe(options); // devuelve Promise" },
  { tag: "paso 4 · obtener PushSubscription y enviarla al servidor", line: "console.log(subscription.endpoint); // enviar al backend con fetch()" },
];

function PushManagerSubscribeExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "s4"];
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
      id: "s1", type: "subscribeFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · WORKER", title: "Obtener registro del Service Worker", desc: "Asegura el registro donde vive pushManager", color: "#38bdf8", state: stateOf("s1") },
    },
    {
      id: "s2", type: "subscribeFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · OPCIONES", title: "Definir options de suscripción", desc: "userVisibleOnly y applicationServerKey", color: "#fbbf24", state: stateOf("s2") },
    },
    {
      id: "s3", type: "subscribeFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SUSCRIBIR", title: "pushManager.subscribe(options)", desc: "Devuelve una Promise que negocia con el servicio push", color: "#c084fc", state: stateOf("s3") },
    },
    {
      id: "s4", type: "subscribeFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RESULTADO", title: "Recibir PushSubscription", desc: "Resuelve con endpoint y datos de suscripción", color: "#4ade80", state: stateOf("s4") },
    },
  ];

  const edges = [
    ["s1", "s2", "registro listo"],
    ["s2", "s3", "options listas"],
    ["s3", "s4", "Promise resuelta"],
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
          <div className="exec-code-header">🖥️ Lógica asíncrona de pushManager.subscribe()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de pushManager.subscribe()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · devuelve una Promise resuelta en PushSubscription"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SUSCRIPCIÓN PUSH
   ══════════════════════════════════════════════ */
function PushManagerSubscribeDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Suscribiendo…" : "Simular pushManager.subscribe(options)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📡 PUSHMANAGER</span>
            <span className="mut-side-title">options de suscripción</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>{"{ userVisibleOnly, applicationServerKey }"}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">subscribe()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📬 SUSCRIPCIÓN" : "⏳ PROMISE"}
            </span>
            <span className="mut-side-title">resultado resuelto</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resuelve en</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "PushSubscription" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular pushManager.subscribe(options) para ver el resultado de la suscripción."}
        {phase === "running" && "⚙️ Solicitando suscripción al servicio push…"}
        {phase === "done" && "✅ Resuelto: la Promise entrega un objeto PushSubscription con los datos de suscripción."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const sub = await registration.pushManager.subscribe({\n  userVisibleOnly: true,\n  applicationServerKey\n});",
    question: "¿A qué resuelve la `Promise` devuelta por `pushManager.subscribe()` cuando tiene éxito?",
    hint: "Resuelve en un objeto PushSubscription que contiene los detalles de la suscripción push.",
    options: [
      { text: "A un objeto PushSubscription con los detalles de la suscripción push", correct: true, feedback: "✅ pushManager.subscribe() devuelve una Promise que resuelve en un objeto PushSubscription." },
      { text: "A un booleano true de forma síncrona", correct: false, feedback: "❌ Devuelve una Promise que resuelve en un PushSubscription, no un booleano síncrono." },
      { text: "A un objeto ServiceWorkerRegistration", correct: false, feedback: "❌ El registro del Service Worker ya existe antes; subscribe() resuelve en un PushSubscription." },
      { text: "A una cadena vacía", correct: false, feedback: "❌ Resuelve en un objeto PushSubscription." },
    ],
    explanation: "`PushManager.subscribe()` devuelve una `Promise` que resuelve en un objeto `PushSubscription`.",
  },
  {
    code: "// Chrome o Edge con:\nregistration.pushManager.subscribe({ userVisibleOnly: false });",
    question: "⚠️ Caso trampa: ¿qué ocurre en navegadores como Chrome y Edge si `userVisibleOnly` no es `true` (por ejemplo es `false` o se omite)?",
    hint: "En navegadores como Chrome y Edge se exige userVisibleOnly: true y se rechaza la Promise si no se cumple.",
    options: [
      { text: "Rechazan la Promise porque requieren que userVisibleOnly esté establecido en true", correct: true, feedback: "✅ En navegadores como Chrome y Edge, la Promise se rechaza si userVisibleOnly no es true." },
      { text: "Permiten envíos push silenciosos ilimitados sin rechazar", correct: false, feedback: "❌ En Chrome y Edge se rechaza la Promise si userVisibleOnly no es true." },
      { text: "Devuelven null de forma síncrona", correct: false, feedback: "❌ subscribe() devuelve una Promise, y en esos casos se rechaza." },
      { text: "Cambian automáticamente el valor a true sin error", correct: false, feedback: "❌ La Promise es rechazada." },
    ],
    explanation: "En navegadores como Chrome y Edge, `userVisibleOnly: true` es requerido y si no se pasa en `true` la `Promise` es rechazada.",
  },
  {
    code: "const options = {\n  userVisibleOnly: true,\n  applicationServerKey // clave pública ECDSA P-256\n};",
    question: "¿Qué representa `applicationServerKey` dentro de las opciones de `subscribe()`?",
    hint: "Una clave pública (en Base64 o ArrayBuffer) sobre curva ECDSA P-256 que el servidor push usa para autenticar a tu servidor de aplicaciones.",
    options: [
      { text: "Una clave pública ECDSA P-256 (Base64 o ArrayBuffer) usada por el servicio push para autenticar al servidor de aplicaciones", correct: true, feedback: "✅ applicationServerKey contiene la clave pública ECDSA P-256 que autentica al servidor de aplicaciones ante el servicio push." },
      { text: "La contraseña de la base de datos del usuario", correct: false, feedback: "❌ No es una contraseña de base de datos." },
      { text: "Una URL de imagen para el ícono de la notificación", correct: false, feedback: "❌ Los íconos de notificación van en las opciones de la notificación, no en applicationServerKey." },
      { text: "El tiempo máximo en milisegundos de la conexión", correct: false, feedback: "❌ No es un timeout." },
    ],
    explanation: "`applicationServerKey` es una clave pública ECDSA P-256 (codificada en Base64 o `ArrayBuffer`) para autenticar al servidor de aplicaciones.",
  },
  {
    code: 'btn.addEventListener("click", async () => {\n  const reg = await navigator.serviceWorker.ready;\n  const sub = await reg.pushManager.subscribe(options);\n});',
    question: "¿Por qué se recomienda llamar a `subscribe()` en respuesta a una acción del usuario (como un clic)?",
    hint: "Es una buena práctica para no enviar notificaciones no solicitadas y porque los navegadores restringen flujos no iniciados por gesto del usuario.",
    options: [
      { text: "Porque responde a un gesto del usuario, evita suscripciones/notificaciones no deseadas y respeta las restricciones de los navegadores", correct: true, feedback: "✅ Invocar subscribe() ante una interacción del usuario es una práctica recomendada y alineada con las políticas del navegador." },
      { text: "Porque addEventListener solo funciona con pushManager", correct: false, feedback: "❌ addEventListener pertenece a elementos/objetos EventTarget como un botón." },
      { text: "Porque evita que subscribe() devuelva una Promise", correct: false, feedback: "❌ subscribe() siempre devuelve una Promise." },
      { text: "Porque elimina la necesidad de HTTPS", correct: false, feedback: "❌ La API requiere un contexto seguro (HTTPS)." },
    ],
    explanation: "Llamar a `subscribe()` en respuesta a un gesto del usuario es una práctica recomendada y exigida/restringida en distintos navegadores.",
  },
  {
    code: "// Contexto no seguro (por ejemplo http:// en lugar de https://):\nregistration.pushManager.subscribe({ userVisibleOnly: true });",
    question: "¿En qué tipo de contexto está disponible `PushManager.subscribe()`?",
    hint: "Solo en contextos seguros (HTTPS).",
    options: [
      { text: "Únicamente en contextos seguros (HTTPS)", correct: true, feedback: "✅ Esta característica está disponible solo en contextos seguros (HTTPS)." },
      { text: "En cualquier origen HTTP sin cifrar de internet", correct: false, feedback: "❌ Requiere un contexto seguro (HTTPS)." },
      { text: "Solo dentro de archivos CSS", correct: false, feedback: "❌ Es una API de JavaScript / Web Workers." },
      { text: "Solo en modo sin conexión sin Service Worker", correct: false, feedback: "❌ Requiere contexto seguro y se usa con Service Worker / Web Workers." },
    ],
    explanation: "`PushManager.subscribe()` está disponible solo en contextos seguros (HTTPS).",
  },
  {
    code: "// El Service Worker ya tiene una suscripción push activa:\nconst sub = await registration.pushManager.subscribe(options);",
    question: "⚠️ Caso trampa: ¿qué sucede si el Service Worker actual ya cuenta con una suscripción existente al llamar a `subscribe()`?",
    hint: "Se crea una nueva suscripción solo si el Service Worker actual no tiene una existente.",
    options: [
      { text: "Solo se crea una nueva suscripción si el Service Worker actual no tiene una existente (conviene revisar getSubscription() o reutilizar/gestionar según el caso)", correct: true, feedback: "✅ Se crea una nueva suscripción push si el Service Worker actual no tiene una suscripción existente." },
      { text: "Borra automáticamente la base de datos del usuario", correct: false, feedback: "❌ No borra datos de la aplicación." },
      { text: "Devuelve un número entero con la cantidad de suscripciones", correct: false, feedback: "❌ Resuelve en un PushSubscription." },
      { text: "Desinstala el Service Worker", correct: false, feedback: "❌ No desinstala el Service Worker." },
    ],
    explanation: "Una nueva suscripción push se crea si el Service Worker actual no tiene una existente; suele combinarse con `getSubscription()`.",
  },
  {
    code: "reg.pushManager.subscribe(options).then((pushSubscription) => {\n  console.log(pushSubscription.endpoint);\n});",
    question: "¿Qué dato clave de `pushSubscription` se suele enviar al servidor de aplicaciones tras suscribirse?",
    hint: "El endpoint de la suscripción (pushSubscription.endpoint).",
    options: [
      { text: "Los detalles de la suscripción, incluido pushSubscription.endpoint, para que el servidor pueda enviar mensajes push", correct: true, feedback: "✅ pushSubscription.endpoint identifica la suscripción en el servicio push y se envía al servidor de aplicaciones." },
      { text: "El código HTML completo de la página", correct: false, feedback: "❌ No contiene el HTML de la página." },
      { text: "El historial de navegación del usuario", correct: false, feedback: "❌ No expone el historial de navegación." },
      { text: "La clave privada del servidor", correct: false, feedback: "❌ La clave privada nunca debe exponerse ni enviarse desde el cliente." },
    ],
    explanation: "Los detalles de `PushSubscription` (como `endpoint`) se envían al servidor de aplicaciones para dirigir los mensajes push.",
  },
  {
    code: "console.log(typeof registration.pushManager.subscribe);",
    question: "¿Qué devuelve `typeof registration.pushManager.subscribe`?",
    hint: "Es un método de la interfaz PushManager.",
    options: [
      { text: '"function"', correct: true, feedback: '✅ subscribe() es un método de instancia de PushManager, por lo que typeof devuelve "function".' },
      { text: '"string"', correct: false, feedback: "❌ No es una cadena." },
      { text: '"boolean"', correct: false, feedback: "❌ No es un booleano." },
      { text: '"number"', correct: false, feedback: "❌ No es un número." },
    ],
    explanation: "`pushManager.subscribe` es una función (`\"function\"`).",
  },
  {
    code: "// ¿Dónde se puede utilizar esta funcionalidad además de en la ventana principal?",
    question: "¿En qué otro entorno además del hilo principal está disponible `PushManager.subscribe()`?",
    hint: "También está disponible en Web Workers.",
    options: [
      { text: "También está disponible en Web Workers", correct: true, feedback: "✅ Esta API también está disponible en Web Workers (en contextos seguros)." },
      { text: "Solo en hojas de estilo", correct: false, feedback: "❌ No aplica a hojas de estilo." },
      { text: "Solo en código SQL", correct: false, feedback: "❌ Es una Web API de JavaScript." },
      { text: "En ningún worker", correct: false, feedback: "❌ Sí está disponible en Web Workers." },
    ],
    explanation: "Además del contexto principal, está disponible en Web Workers en contextos seguros.",
  },
  {
    code: "reg.pushManager.subscribe(options).catch((error) => {\n  console.error(error);\n});",
    question: "¿Por qué es importante manejar el rechazo (`.catch()` o `try/catch`) de `pushManager.subscribe()`?",
    hint: "Porque devuelve una Promise que puede rechazarse si faltan requisitos, se deniega el permiso o falla la suscripción.",
    options: [
      { text: "Porque devuelve una Promise que puede rechazarse si no se cumplen opciones, permisos o condiciones del entorno", correct: true, feedback: "✅ Manejar el rechazo de la Promise permite capturar y diagnosticar fallos de suscripción de forma segura." },
      { text: "Porque .catch() hace que subscribe() sea síncrono", correct: false, feedback: "❌ .catch() maneja rechazos de la Promise; no vuelve síncrona la llamada." },
      { text: "Porque sin .catch() el navegador no crea el Service Worker", correct: false, feedback: "❌ El registro del Service Worker es independiente del .catch() de subscribe()." },
      { text: "Porque .catch() reemplaza a userVisibleOnly: true", correct: false, feedback: "❌ No reemplaza las opciones requeridas por el navegador." },
    ],
    explanation: "Capturar el rechazo de la `Promise` es fundamental para manejar errores al suscribirse al servicio push.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás pushManager.subscribe(): Promise, PushSubscription, userVisibleOnly, applicationServerKey y HTTPS." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de opciones o asincronía que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá las configuraciones en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: pushManager.subscribe(options) devuelve una Promise que resuelve en un PushSubscription." };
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

function PushManagerSubscribeChallenge() {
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
  subscribe: {
    emoji: "📬",
    title: "pushManager.subscribe()",
    desc: "suscribe a un servicio push y devuelve una Promise resuelta en PushSubscription",
    color: "#38bdf8",
    code: 'const sub = await reg.pushManager.subscribe({\n  userVisibleOnly: true,\n  applicationServerKey,\n});',
    role: "Centro de esta página: inicia la suscripción push para el Service Worker y devuelve una Promise con PushSubscription.",
    extremo: "SUSCRIPCIÓN PUSH",
    accion: "CREA SUSCRIPCIÓN",
    retorno: "Promise<PushSubscription>",
    muta: "Registra suscripción push",
    costo: "Asíncrono (Promise)",
  },
  subscription: {
    emoji: "🔑",
    title: "PushSubscription",
    desc: "contiene los detalles de la suscripción, como endpoint, para enviar mensajes",
    color: "#4ade80",
    code: 'console.log(pushSubscription.endpoint); // enviar al servidor',
    role: "Objeto resuelto por subscribe(); incluye los datos necesarios para que tu servidor envíe mensajes push.",
    extremo: "DATOS DE SUSCRIPCIÓN",
    accion: "PROVEE ENDPOINT",
    retorno: "Objeto PushSubscription",
    muta: "NO",
    costo: "O(1) al leer propiedades",
  },
  options: {
    emoji: "⚙️",
    title: "options (userVisibleOnly / key)",
    desc: "configura visibilidad al usuario y clave pública del servidor de aplicaciones",
    color: "#fbbf24",
    code: '{ userVisibleOnly: true, applicationServerKey }',
    role: "Indica que los mensajes son visibles para el usuario y provee la clave pública ECDSA P-256.",
    extremo: "PARÁMETROS OPCIONALES",
    accion: "CONFIGURA SUSCRIPCIÓN",
    retorno: "Objeto de opciones",
    muta: "NO",
    costo: "O(1)",
  },
  getSubscription: {
    emoji: "🔍",
    title: "pushManager.getSubscription()",
    desc: "recupera una suscripción push existente asociada al Service Worker",
    color: "#c084fc",
    code: 'const currentSub = await reg.pushManager.getSubscription();',
    role: "Permite consultar si ya existe una PushSubscription antes de crear una nueva.",
    extremo: "CONSULTA PREVIA",
    accion: "OBTIENE SUSCRIPCIÓN",
    retorno: "Promise<PushSubscription | null>",
    muta: "NO",
    costo: "Asíncrono (Promise)",
  },
};

function PushManagerSubscribeConceptMap() {
  const [selected, setSelected] = useState("subscribe");

  const positions = {
    subscribe: { x: 330, y: 170 },
    subscription: { x: 40, y: 20 },
    options: { x: 620, y: 20 },
    getSubscription: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "subscribeConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sb", target: "subscription", sh: "l", th: "b", label: "resuelve en", color: "#4ade80", animated: true },
    { id: "e-op", target: "options", sh: "r", th: "b", label: "recibe options", color: "#fbbf24" },
    { id: "e-gs", target: "getSubscription", sh: "b", th: "t", label: "se consulta junto a", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "subscribe",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "subscribe" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:pushmanager-subscribe") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:pushmanager-subscribe", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre pushManager.subscribe() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function PushManagerSubscribePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📬</div>
        <div>
          <span className="push-hero-badge">📄 PushManager</span>
          <h1 className="push-hero-title">pushManager.subscribe()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>PushManager.subscribe()</code> es un método de la interfaz <code>PushManager</code> que suscribe el <code>ServiceWorker</code> a un servicio push y devuelve una <code>Promise</code> que resuelve en un objeto <code>PushSubscription</code> con los detalles de la suscripción push.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método que registra una suscripción push sobre el registro de un <code>ServiceWorker</code> en un contexto seguro (HTTPS). Si el Service Worker actual aún no tiene una suscripción existente, se crea una nueva y el objeto <code>PushSubscription</code> resuelto provee los datos (como <code>endpoint</code>) que tu servidor de aplicaciones necesita para enviar mensajes push.
        </p>
        <CodeBlock code={'const reg = await navigator.serviceWorker.ready;\nconst subscription = await reg.pushManager.subscribe({\n  userVisibleOnly: true,\n  applicationServerKey,\n});\nconsole.log(subscription.endpoint);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Suscribir el cliente a un servicio push y obtener el objeto <code>PushSubscription</code></li>
          <li>Enviar los datos de suscripción (como <code>endpoint</code>) al servidor de aplicaciones para dirigir mensajes push</li>
          <li>Autenticar al servidor de aplicaciones ante el servicio push mediante <code>applicationServerKey</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>pushManager.subscribe(options)</code> en un contexto seguro (HTTPS) —preferiblemente en respuesta a un gesto del usuario—, se devuelve una <code>Promise</code> que se resuelve en un <code>PushSubscription</code> (creando una nueva suscripción si el Service Worker actual no tiene una existente). El objeto <code>options</code> acepta <code>userVisibleOnly</code> (booleano que indica que los mensajes serán visibles para el usuario; requerido en <code>true</code> en navegadores como Chrome y Edge) y <code>applicationServerKey</code> (clave pública ECDSA P-256 en Base64 o <code>ArrayBuffer</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>options (opcional)</code></p>
            <p className="param-note">
              Objeto con <code>userVisibleOnly</code> (booleano; exigido en <code>true</code> en Chrome y Edge) y <code>applicationServerKey</code> (clave pública ECDSA P-256 en Base64 o <code>ArrayBuffer</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise&lt;PushSubscription&gt;</code></p>
            <p className="param-note">
              Devuelve una <code>Promise</code> que resuelve en un objeto <code>PushSubscription</code> con los detalles de la suscripción push.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá distintas opciones de <code>userVisibleOnly</code> y <code>applicationServerKey</code> para observar cómo resuelve o se rechaza la <code>Promise</code>.
        </p>
        <PushManagerSubscribeSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <PushManagerSubscribeExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de suscripción a servicio push</h3>
        <PushManagerSubscribeDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Suscribirse tras registrar y esperar serviceWorker.ready</h4>
            <CodeBlock code={'navigator.serviceWorker.register("/serviceworker.js");\n\nnavigator.serviceWorker.ready.then((serviceWorkerRegistration) => {\n  const options = {\n    userVisibleOnly: true,\n    applicationServerKey,\n  };\n\n  return serviceWorkerRegistration.pushManager.subscribe(options);\n}).then((pushSubscription) => {\n  console.log(pushSubscription.endpoint);\n}).catch((error) => {\n  console.error(error);\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Llamar a subscribe() ante la interacción del usuario</h4>
            <CodeBlock code={'subscribeBtn.addEventListener("click", async () => {\n  const registration = await navigator.serviceWorker.ready;\n  const pushSubscription = await registration.pushManager.subscribe({\n    userVisibleOnly: true,\n    applicationServerKey,\n  });\n\n  await fetch("/api/save-subscription", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify(pushSubscription),\n  });\n});'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: omitir userVisibleOnly: true o pasarlo en false en Chrome/Edge</h4>
            <CodeBlock code={'// En Chrome y Edge, la Promise será rechazada si userVisibleOnly no es true:\n// registration.pushManager.subscribe({ userVisibleOnly: false });\n\n// Incluí userVisibleOnly: true en las opciones:\nregistration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No establecer userVisibleOnly: true en Chrome y Edge</strong>
              Esos navegadores rechazan la <code>Promise</code> si <code>userVisibleOnly</code> no está configurado en <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Invocar subscribe() fuera de un contexto seguro (HTTPS)</strong>
              La suscripción push requiere un contexto seguro (HTTPS) para funcionar.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No responder a un gesto del usuario o ignorar rechazos de la Promise</strong>
              Conviene invocarlo ante una acción del usuario y manejar posibles rechazos de la <code>Promise</code>.
            </div>
          </div>
        </div>

        <PushManagerSubscribeChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Activación de notificaciones push:</strong> suscribir el Service Worker cuando el usuario activa avisos en la app.</li>
          <li><Briefcase size={14} /> <strong>Registro de endpoints en backend:</strong> enviar el objeto <code>PushSubscription</code> al servidor de aplicaciones para programar envíos push.</li>
          <li><Briefcase size={14} /> <strong>Autenticación de remitente con VAPID:</strong> asociar la clave pública <code>applicationServerKey</code> a la suscripción.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <PushManagerSubscribeConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>pushManager.subscribe(options)</code> es como <strong>dar de alta una casilla de correo push para tu Service Worker con tu credencial pública (<code>applicationServerKey</code>)</strong>: el servicio push te devuelve tu dirección de entrega (<code>PushSubscription.endpoint</code>) para que tu servidor sepa dónde enviar los avisos.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/PushManager/subscribe" target="_blank" rel="noreferrer">
              PushManager: subscribe() method
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/PushSubscriptionOptions/userVisibleOnly" target="_blank" rel="noreferrer">
              PushSubscriptionOptions: userVisibleOnly property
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