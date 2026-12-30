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
import "./NotificationConstructorPage.css";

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
function ConstructorFlowNode({ data }) {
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

function ConstructorConceptNode({ data }) {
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

const nodeTypes = { constructorFlow: ConstructorFlowNode, constructorConcept: ConstructorConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { id: "msg", label: "Mensaje nuevo", title: "Nuevo mensaje", body: "Tenés una actualización pendiente.", tag: "chat-alert" },
  { id: "task", label: "Recordatorio", title: "Recordatorio de tarea", body: "Revisá el avance del módulo.", tag: "reminder" },
];

function NotificationConstructorSimulator() {
  const hasNativeApi = typeof window !== "undefined" && "Notification" in window;
  const [simPermission, setSimPermission] = useState("granted");
  const [title, setTitle] = useState("Nuevo mensaje");
  const [body, setBody] = useState("Tenés una actualización pendiente.");
  const [tag, setTag] = useState("chat-alert");
  const [silent, setSilent] = useState(false);
  const [createdCount, setCreatedCount] = useState(0);
  const [lastPreview, setLastPreview] = useState(null);
  const [logText, setLogText] = useState(
    'Configurá título, cuerpo y opciones, y probá "Crear new Notification()" con permiso "granted" o "denied".'
  );

  const canCreate = simPermission === "granted";

  const triggerSimulatedConstructor = () => {
    const cleanTitle = title.trim() || "Aviso";
    if (!canCreate) {
      setLogText(
        `Bloqueado: Notification.permission es "${simPermission}". Para mostrar notificaciones se requiere permiso "granted".`
      );
      return;
    }
    const nextNum = createdCount + 1;
    setCreatedCount(nextNum);
    setLastPreview({ title: cleanTitle, body, tag, silent, num: nextNum });
    setLogText(
      `Instancia #${nextNum} creada: new Notification(${JSON.stringify(cleanTitle)}, { body: ${JSON.stringify(body)}, tag: ${JSON.stringify(tag)}, silent: ${silent} }).`
    );
  };

  const triggerRealBrowserNotification = () => {
    if (!hasNativeApi) {
      setLogText("La API Notification no está disponible en este entorno; usá la creación simulada.");
      return;
    }
    if (Notification.permission !== "granted") {
      setLogText(
        `El permiso real del navegador es "${Notification.permission}" (no "granted"). Cambiá el estado simulado o solicitá permiso primero.`
      );
      return;
    }
    try {
      const n = new Notification(title.trim() || "Aviso", { body, tag, silent });
      n.onclick = () => {
        window.focus();
        n.close();
      };
      setCreatedCount((c) => c + 1);
      setLastPreview({ title: title.trim() || "Aviso", body, tag, silent, num: createdCount + 1 });
      setLogText(`Notificación real disparada con new Notification("${title.trim() || "Aviso"}").`);
    } catch (err) {
      setLogText(`El constructor lanzó una excepción en este entorno: ${err?.message || "TypeError"}.`);
    }
  };

  const resetSim = () => {
    setCreatedCount(0);
    setLastPreview(null);
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`fe-pill-btn ${title === p.title ? "active" : ""}`}
              onClick={() => {
                setTitle(p.title);
                setBody(p.body);
                setTag(p.tag);
              }}
            >
              {p.label}
            </button>
          ))}
          <button
            className={`fe-pill-btn ${simPermission === "granted" ? "active" : ""}`}
            onClick={() => setSimPermission("granted")}
          >
            permiso: &quot;granted&quot;
          </button>
          <button
            className={`fe-pill-btn ${simPermission === "denied" ? "active" : ""}`}
            onClick={() => setSimPermission("denied")}
          >
            permiso: &quot;denied&quot;
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>new Notification(&quot;{title || "Aviso"}&quot;, {"{ body, tag, silent }"})</code>
          </div>

          <div className="nc-eval-card">
            <div className="nc-value-display">
              <span className="nc-value-raw">
                {lastPreview ? `🔔 ${lastPreview.title}` : "Sin notificación creada aún"}
              </span>
              <span className="nc-value-type">
                {lastPreview
                  ? `${lastPreview.body || "(sin body)"} · tag: "${lastPreview.tag || ""}" · silent: ${lastPreview.silent}`
                  : `permiso simulado: "${simPermission}" · tipo: no persistente`}
              </span>
            </div>
            <div className={`state-value state-badge ${canCreate ? "nc-granted" : "nc-blocked"}`}>
              {canCreate ? "GRANTED" : "NO PERMITIDO"}
            </div>
          </div>

          <div className="nc-checks-row">
            <div className={`nc-check-pill ${canCreate ? "pass" : "bad"}`}>
              <span className="nc-check-label">1. Permiso</span>
              <span className="nc-check-val">&quot;{simPermission}&quot;</span>
            </div>
            <div className="nc-check-pill info">
              <span className="nc-check-label">2. Tipo</span>
              <span className="nc-check-val">No persistente</span>
            </div>
            <div className="nc-check-pill warn">
              <span className="nc-check-label">3. Creadas</span>
              <span className="nc-check-val">{createdCount}</span>
            </div>
          </div>

          <div className="nc-controls-bar">
            <input
              type="text"
              className="nc-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título de la notificación"
              aria-label="Título"
            />
            <input
              type="text"
              className="nc-input"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Texto del cuerpo (body)"
              aria-label="Cuerpo"
            />
            <button className="fe-pill-btn active" onClick={() => setSilent((s) => !s)}>
              silent: {String(silent)}
            </button>
          </div>

          <div className="nc-controls-bar">
            <button className="sim-btn-primary" onClick={triggerSimulatedConstructor}>
              <Play size={14} /> Crear new Notification()
            </button>
            <button className="sim-btn-ghost" onClick={triggerRealBrowserNotification}>
              Probar en navegador
            </button>
            <button className="sim-btn-ghost" onClick={resetSim}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="nc-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${createdCount > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Instancia de notificación</div>
          <div className="pop-return-value">
            {createdCount > 0 ? `Notification (${createdCount} creada${createdCount > 1 ? "s" : ""})` : "Requiere permiso granted"}
          </div>
          <div className="pop-return-type">
            <code>new Notification(title, options)</code> crea una notificación no persistente ligada al contexto de navegación y admite eventos como <code>click</code> y <code>close</code>.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">permiso</span>
          <motion.span
            key={simPermission}
            className={`state-value ${canCreate ? "nc-granted" : "nc-blocked"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 12 }}
          >
            &quot;{simPermission}&quot;
          </motion.span>
          <span className="state-desc">Estado evaluado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">creadas</span>
          <span className="state-value">{createdCount}</span>
          <span className="state-desc">Instancias generadas.</span>
        </div>
        <div className="state-card">
          <span className="state-label">alcance</span>
          <span className="state-value" style={{ fontSize: 11 }}>Página / Tab</span>
          <span className="state-desc">No persistente.</span>
        </div>
        <div className="state-card">
          <span className="state-label">móviles</span>
          <span className="state-value" style={{ fontSize: 11 }}>SW recomendado</span>
          <span className="state-desc">showNotification()</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · comprobar permiso concedido", line: 'if (Notification.permission !== "granted") { return; } // verificamos permiso' },
  { tag: "paso 2 · preparar título y objeto options", line: 'const options = { body: "Detalle del aviso", tag: "aviso-1" }; // opciones' },
  { tag: "paso 3 · instanciar new Notification(title, options)", line: 'const n = new Notification("Título", options); // crea notificación no persistente' },
  { tag: "paso 4 · escuchar eventos de la instancia", line: "n.onclick = () => { console.log('Clic en la notificación'); }; // interacción" },
];

function NotificationConstructorExecutionFlow() {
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
      id: "c1", type: "constructorFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PERMISO", title: 'Verificar "granted"', desc: 'Confirma que Notification.permission === "granted"', color: "#38bdf8", state: stateOf("c1") },
    },
    {
      id: "c2", type: "constructorFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · OPCIONES", title: "Definir title y options", desc: "Título obligatorio y ajustes como body, icon o tag", color: "#fbbf24", state: stateOf("c2") },
    },
    {
      id: "c3", type: "constructorFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · INSTANCIAR", title: "new Notification(title, opts)", desc: "Crea una notificación no persistente en la página", color: "#c084fc", state: stateOf("c3") },
    },
    {
      id: "c4", type: "constructorFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · EVENTOS", title: "Manejar click / close / show", desc: "Responde a eventos de la instancia creada", color: "#4ade80", state: stateOf("c4") },
    },
  ];

  const edges = [
    ["c1", "c2", "permiso válido"],
    ["c2", "c3", "argumentos listos"],
    ["c3", "c4", "instancia creada"],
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
          <div className="exec-code-header">🖥️ Lógica del constructor new Notification()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se crea una notificación con new Notification()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · instancia de Notification creada y vinculada a eventos"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CREACIÓN DE NOTIFICACIÓN
   ══════════════════════════════════════════════ */
function NotificationConstructorDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Creando…" : "Simular new Notification(title, opts)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📝 ENTRADA</span>
            <span className="mut-side-title">title + options</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>&quot;Aviso&quot;, {"{ body, tag }"}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">new Notification()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔔 NOTIFICACIÓN" : "⏳ PROCESANDO"}
            </span>
            <span className="mut-side-title">instancia creada</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resultado</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "Objeto Notification" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular new Notification(title, opts) para ver cómo se instancia una notificación."}
        {phase === "running" && "⚙️ Construyendo la instancia de notificación a partir del título y las opciones…"}
        {phase === "done" && "✅ Instancia creada: representa una notificación no persistente asociada al contexto de navegación."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const n = new Notification("Nuevo mensaje", {\n  body: "Tenés una actualización pendiente."\n});',
    question: "¿Qué crea el constructor `new Notification(title, options)`?",
    hint: "Crea una instancia de Notification que representa una notificación no persistente ligada al contexto de navegación.",
    options: [
      { text: "Una instancia de Notification que representa una notificación no persistente ligada al contexto de la página", correct: true, feedback: "✅ new Notification() crea una notificación no persistente vinculada al ciclo de vida de la página/pestaña." },
      { text: "Una notificación persistente ejecutada desde un Service Worker", correct: false, feedback: "❌ Las notificaciones persistentes se crean desde un Service Worker mediante ServiceWorkerRegistration.showNotification()." },
      { text: "Una promesa que resuelve con el permiso del usuario", correct: false, feedback: "❌ Para solicitar permiso se usa Notification.requestPermission()." },
      { text: "Un elemento HTML agregado automáticamente al DOM", correct: false, feedback: "❌ Es una notificación del sistema renderizada fuera del viewport HTML, no un nodo del DOM." },
    ],
    explanation: "El constructor `Notification()` crea una notificación no persistente asociada al contexto de navegación actual.",
  },
  {
    code: 'new Notification("Alerta");',
    question: "¿Cuál es el único argumento obligatorio del constructor `Notification()`?",
    hint: "El título (title) de la notificación; el objeto options es opcional.",
    options: [
      { text: "title (una cadena con el título de la notificación); options es opcional", correct: true, feedback: "✅ El primer parámetro title define el título y el segundo objeto options es opcional." },
      { text: "Un objeto { title, body } obligatorio siempre", correct: false, feedback: "❌ El título va como primer argumento y options es opcional." },
      { text: "Un callback obligatorio como segundo argumento", correct: false, feedback: "❌ El segundo parámetro es un objeto de opciones, no un callback." },
      { text: "Un ServiceWorkerRegistration obligatorio", correct: false, feedback: "❌ El constructor de Notification no recibe un ServiceWorkerRegistration." },
    ],
    explanation: "`new Notification(title, options)` requiere `title` y acepta un objeto `options` opcional.",
  },
  {
    code: "// Entorno: navegador móvil (donde el constructor no es soportado)\n// y se intenta llamar directamente a new Notification('Hola')",
    question: "⚠️ Caso trampa: ¿qué ocurre en la mayoría de los navegadores móviles al llamar directamente al constructor `new Notification()`?",
    hint: "El constructor arroja un TypeError en casi todos los navegadores móviles; en móviles se usa ServiceWorkerRegistration.showNotification().",
    options: [
      { text: "Lanza un TypeError en la mayoría de los navegadores móviles; conviene usar ServiceWorkerRegistration.showNotification()", correct: true, feedback: "✅ En casi todos los navegadores móviles new Notification() lanza un TypeError; para móviles se usa ServiceWorkerRegistration.showNotification()." },
      { text: "Funciona idéntico sin restricciones en todos los teléfonos", correct: false, feedback: "❌ En la mayoría de los navegadores móviles el constructor lanza un TypeError." },
      { text: "Solicita automáticamente el permiso al usuario", correct: false, feedback: "❌ No solicita permiso; el permiso se obtiene con Notification.requestPermission()." },
      { text: "Devuelve null sin error", correct: false, feedback: "❌ Lanza un TypeError en la mayoría de los navegadores móviles." },
    ],
    explanation: "El constructor `Notification()` lanza un `TypeError` en casi todos los navegadores móviles; en ese caso debe usarse `ServiceWorkerRegistration.showNotification()`.",
  },
  {
    code: 'new Notification("Aviso", {\n  renotify: true\n  // sin especificar `tag`\n});',
    question: "⚠️ Caso trampa: ¿qué condición aplica si pasás `renotify: true` sin definir un `tag`?",
    hint: "Si renotify es true, también debe establecerse tag; de lo contrario se lanza una excepción.",
    options: [
      { text: "Lanza una excepción si renotify es true pero tag está vacío o no se especifica", correct: true, feedback: "✅ Cuando renotify es true, la opción tag no puede estar vacía o el constructor lanzará un error." },
      { text: "Genera un tag aleatorio automáticamente sin error", correct: false, feedback: "❌ Requiere que tag esté definido si renotify es true." },
      { text: "Silencia la notificación automáticamente", correct: false, feedback: "❌ El silencio se controla con silent, no con renotify." },
      { text: "Convierte la notificación en persistente", correct: false, feedback: "❌ No cambia el tipo de notificación." },
    ],
    explanation: "Si `renotify` es `true` y `tag` está vacío/omitido, el constructor `Notification()` lanza una excepción.",
  },
  {
    code: 'new Notification("Aviso silencioso", {\n  silent: true,\n  vibrate: [200, 100, 200]\n});',
    question: "⚠️ Caso trampa: ¿qué pasa si se especifica `silent: true` junto con `vibrate`?",
    hint: "No es válido combinar silent: true con la opción vibrate en el constructor.",
    options: [
      { text: "Lanza una excepción porque silent es true y se especifica vibrate", correct: true, feedback: "✅ Especificar vibrate cuando silent es true provoca que el constructor lance una excepción." },
      { text: "Vibra pero no muestra texto", correct: false, feedback: "❌ Combinar silent: true con vibrate lanza un error en el constructor." },
      { text: "Ignora silent y vibra normalmente", correct: false, feedback: "❌ Lanza una excepción en el constructor." },
      { text: "Reinicia el dispositivo", correct: false, feedback: "❌ No reinicia el dispositivo." },
    ],
    explanation: "Si `silent` es `true` y se especifica `vibrate`, `new Notification()` lanza una excepción.",
  },
  {
    code: 'const n = new Notification("Título", {\n  body: "Cuerpo del mensaje",\n  requireInteraction: true\n});',
    question: "¿Qué indica la opción `requireInteraction: true`?",
    hint: "Indica que la notificación debe permanecer activa hasta que el usuario haga clic o la descarte.",
    options: [
      { text: "Que la notificación permanezca activa hasta que el usuario haga clic o la descarte (en pantallas compatibles)", correct: true, feedback: "✅ requireInteraction: true solicita que la notificación no se cierre sola automáticamente hasta que el usuario interactúe o la descarte." },
      { text: "Que el usuario está obligado a responder un formulario", correct: false, feedback: "❌ No agrega formularios ni bloquea la navegación." },
      { text: "Que se cierre tras 10 milisegundos", correct: false, feedback: "❌ Su propósito es evitar el cierre automático prematuro." },
      { text: "Que se envíe por correo electrónico", correct: false, feedback: "❌ No envía correos." },
    ],
    explanation: "`requireInteraction: true` indica que la notificación debe mantenerse activa hasta que el usuario haga clic o la cierre.",
  },
  {
    code: "const n = new Notification('Hola');\nn.close();",
    question: "¿Para qué sirve el método de instancia `n.close()`?",
    hint: "Cierra o elimina la notificación programáticamente.",
    options: [
      { text: "Para cerrar/retirar la notificación de forma programática", correct: true, feedback: "✅ n.close() cierra la notificación desde el código." },
      { text: "Para revocar el permiso del usuario en el navegador", correct: false, feedback: "❌ No revoca permisos del navegador." },
      { text: "Para cerrar la pestaña actual", correct: false, feedback: "❌ Cierra la notificación, no la pestaña." },
      { text: "Para reiniciar el Service Worker", correct: false, feedback: "❌ No reinicia el Service Worker." },
    ],
    explanation: "`close()` cierra la instancia de `Notification`.",
  },
  {
    code: 'if (Notification.permission === "granted") {\n  const n = new Notification("Aviso");\n  n.onclick = () => {\n    console.log("Notificación clicada");\n  };\n}',
    question: "¿Qué evento se dispara al hacer clic sobre una notificación no persistente creada con `new Notification()`?",
    hint: "El evento click (manejador onclick / addEventListener('click', ...)).",
    options: [
      { text: "El evento click", correct: true, feedback: "✅ En una notificación no persistente creada con new Notification(), se dispara el evento click al activarla." },
      { text: "El evento submit", correct: false, feedback: "❌ submit es de formularios." },
      { text: "El evento focus en window", correct: false, feedback: "❌ El evento de la notificación es click." },
      { text: "El evento change", correct: false, feedback: "❌ change no es el evento de clic en la notificación." },
    ],
    explanation: "Las notificaciones no persistentes creadas con `new Notification()` disparan `click` en la instancia al activarse.",
  },
  {
    code: "// Se llama a new Notification('Hola') dentro de un ServiceWorkerGlobalScope",
    question: "¿Qué sucede si se invoca `new Notification()` dentro de un `ServiceWorkerGlobalScope`?",
    hint: "Lanza una excepción; dentro de un Service Worker se usa registration.showNotification().",
    options: [
      { text: "Lanza una excepción; en un Service Worker debe usarse ServiceWorkerRegistration.showNotification()", correct: true, feedback: "✅ Llamar al constructor Notification() dentro de un ServiceWorkerGlobalScope lanza una excepción." },
      { text: "Funciona como notificación persistente por defecto", correct: false, feedback: "❌ En ServiceWorkerGlobalScope lanza una excepción; las persistentes se crean con showNotification()." },
      { text: "Devuelve true", correct: false, feedback: "❌ Lanza una excepción." },
      { text: "No hace nada sin error", correct: false, feedback: "❌ Lanza una excepción." },
    ],
    explanation: "Invocar `new Notification()` dentro de un `ServiceWorkerGlobalScope` lanza una excepción.",
  },
  {
    code: "// Una notificación no persistente creada en una pestaña:\n// ¿qué ocurre con su ciclo de vida si se cierra esa pestaña?",
    question: "¿De qué depende el ciclo de vida de una notificación creada con `new Notification()`?",
    hint: "Está ligada al contexto de navegación (página/pestaña) que la creó.",
    options: [
      { text: "Está ligada a la vida del contexto de navegación (página/pestaña) que la creó", correct: true, feedback: "✅ Las notificaciones no persistentes están ligadas al contexto de navegación; las persistentes sobreviven más allá de la página mediante Service Worker." },
      { text: "Vive eternamente aunque el dispositivo se apague", correct: false, feedback: "❌ Está vinculada al contexto de navegación." },
      { text: "Solo existe mientras el mouse esté quieto", correct: false, feedback: "❌ No depende de que el mouse esté quieto." },
      { text: "Se guarda en localStorage automáticamente", correct: false, feedback: "❌ No se guarda en localStorage." },
    ],
    explanation: "Las notificaciones no persistentes creadas con `new Notification()` están ligadas al contexto de navegación de la página.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás new Notification(): título, opciones, permisos, eventos y límites en móviles/Service Workers." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de opciones o soporte que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá las opciones en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: new Notification(title, options) requiere permiso 'granted' y crea una notificación no persistente." };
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

function NotificationConstructorChallenge() {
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
  constructor: {
    emoji: "🔔",
    title: "new Notification()",
    desc: "crea una notificación no persistente desde el contexto de la página",
    color: "#38bdf8",
    code: 'const n = new Notification("Aviso", { body: "Detalle" });',
    role: "Centro de esta página: instancia una notificación vinculada al contexto de navegación cuando hay permiso.",
    extremo: "CREAR NOTIFICACIÓN",
    accion: "INSTANCIA AVISO",
    retorno: "Instancia Notification",
    muta: "NO",
    costo: "No persistente (página)",
  },
  permission: {
    emoji: "🔐",
    title: "Notification.permission",
    desc: "debe ser 'granted' para mostrar notificaciones del origen",
    color: "#4ade80",
    code: 'if (Notification.permission === "granted") { new Notification("OK"); }',
    role: "Condición previa habitual antes de crear o mostrar una notificación.",
    extremo: "AUTORIZACIÓN PREVIA",
    accion: "VALIDA PERMISO",
    retorno: '"default" | "granted" | "denied"',
    muta: "Solo lectura",
    costo: "O(1)",
  },
  options: {
    emoji: "⚙️",
    title: "Opciones (options)",
    desc: "objeto opcional con body, icon, badge, tag, silent y más",
    color: "#fbbf24",
    code: 'new Notification("Título", { body: "Texto", tag: "id-1", silent: true });',
    role: "Configura el contenido visual, la agrupación por etiqueta o el comportamiento sonoro de la notificación.",
    extremo: "CONFIGURACIÓN",
    accion: "PERSONALIZA AVISO",
    retorno: "Objeto opcional",
    muta: "NO",
    costo: "O(1)",
  },
  showNotification: {
    emoji: "📱",
    title: "ServiceWorkerRegistration.showNotification()",
    desc: "alternativa persistente y recomendada para móviles / Service Workers",
    color: "#c084fc",
    code: 'await registration.showNotification("Aviso", { body: "Persistente" });',
    role: "Complementa o reemplaza al constructor en entornos móviles o desde un Service Worker.",
    extremo: "NOTIFICACIÓN PERSISTENTE",
    accion: "MUESTRA DESDE SW",
    retorno: "Promise<void>",
    muta: "NO",
    costo: "Service Worker",
  },
};

function NotificationConstructorConceptMap() {
  const [selected, setSelected] = useState("constructor");

  const positions = {
    constructor: { x: 330, y: 170 },
    permission: { x: 40, y: 20 },
    options: { x: 620, y: 20 },
    showNotification: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "constructorConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-pm", target: "permission", sh: "l", th: "b", label: 'requiere "granted"', color: "#4ade80", animated: true },
    { id: "e-op", target: "options", sh: "r", th: "b", label: "acepta body, tag, silent…", color: "#fbbf24" },
    { id: "e-sw", target: "showNotification", sh: "b", th: "t", label: "persistente / móviles", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "constructor",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "constructor" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:notification-constructor") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:notification-constructor", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre new Notification() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NotificationConstructorPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔔</div>
        <div>
          <span className="push-hero-badge">📄 Web Notifications API</span>
          <h1 className="push-hero-title">new Notification()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El constructor <code>Notification(title, options)</code> crea una nueva instancia de <code>Notification</code> que representa una <strong>notificación no persistente</strong> vinculada al contexto de navegación actual (como una pestaña o página), mostrando un título y opciones configurables cuando el permiso del origen está concedido.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la forma directa de instanciar una notificación desde una página web (en contextos seguros HTTPS y con permiso concedido). Al ser no persistente, su ciclo de vida está ligado al contexto de navegación y permite escuchar eventos como <code>click</code> y <code>close</code> directamente en la instancia.
        </p>
        <CodeBlock code={'if (Notification.permission === "granted") {\n  const aviso = new Notification("Recordatorio", {\n    body: "Tenés una tarea lista para revisar.",\n  });\n}'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar avisos del sistema al usuario desde la página actual cuando el permiso es <code>&quot;granted&quot;</code></li>
          <li>Incluir detalles adicionales como <code>body</code>, <code>icon</code>, <code>tag</code> o <code>silent</code> mediante el objeto <code>options</code></li>
          <li>Reaccionar a la interacción del usuario mediante eventos en la instancia (por ejemplo, enfocar la ventana al hacer clic)</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un <code>title</code> (título de la notificación) y un objeto <code>options</code> opcional (con propiedades como <code>body</code>, <code>icon</code>, <code>badge</code>, <code>tag</code>, <code>renotify</code>, <code>requireInteraction</code> o <code>silent</code>). Requiere permiso concedido mediante <code>Notification.requestPermission()</code>; en la mayoría de los navegadores móviles o dentro de un <code>ServiceWorkerGlobalScope</code> lanzar este constructor provoca una excepción, por lo que en esos casos se emplea <code>ServiceWorkerRegistration.showNotification()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>title, options</code></p>
            <p className="param-note">
              <code>title</code>: título mostrado en la notificación. <code>options</code> (opcional): objeto de configuración (<code>body</code>, <code>icon</code>, <code>badge</code>, <code>tag</code>, <code>silent</code>, etc.).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno / Alcance</h4>
            <p><code>Notification (no persistente)</code></p>
            <p className="param-note">
              Devuelve una instancia de <code>Notification</code> asociada al contexto de navegación actual; en la mayoría de móviles se usa <code>ServiceWorkerRegistration.showNotification()</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá crear instancias con distintos títulos, cuerpos y opciones (o probá en el navegador si ya concediste permiso).
        </p>
        <NotificationConstructorSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NotificationConstructorExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de creación de notificación</h3>
        <NotificationConstructorDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Crear una notificación con body y manejar el clic</h4>
            <CodeBlock code={'if ("Notification" in window && Notification.permission === "granted") {\n  const n = new Notification("Nuevo mensaje", {\n    body: "Hacé clic para volver a la aplicación.",\n    tag: "mensajes",\n  });\n\n  n.onclick = () => {\n    window.focus();\n    n.close();\n  };\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Combinar verificación de permiso y solicitud previa</h4>
            <CodeBlock code={'async function notificarSiEsPosible(titulo, opciones) {\n  if (!("Notification" in window)) return;\n\n  let perm = Notification.permission;\n  if (perm !== "granted" && perm !== "denied") {\n    perm = await Notification.requestPermission();\n  }\n\n  if (perm === "granted") {\n    return new Notification(titulo, opciones);\n  }\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: usar el constructor en Service Worker o móviles sin showNotification()</h4>
            <CodeBlock code={'// Dentro de un Service Worker o en móviles, preferí:\n// await registration.showNotification("Título", { body: "Texto" });\n// El constructor Notification() lanza TypeError en la mayoría de navegadores móviles.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar new Notification() en móviles o dentro de un Service Worker</strong>
              En la mayoría de los navegadores móviles el constructor lanza un <code>TypeError</code>, y dentro de un <code>ServiceWorkerGlobalScope</code> también arroja error; usá <code>ServiceWorkerRegistration.showNotification()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Combinaciones inválidas en options</strong>
              Si <code>renotify</code> es <code>true</code> sin <code>tag</code>, o si <code>silent</code> es <code>true</code> junto con <code>vibrate</code>, se lanza una excepción.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Crear notificaciones sin comprobar el permiso del origen</strong>
              Asegurate de verificar o solicitar el permiso con <code>Notification.requestPermission()</code> antes de mostrar avisos.
            </div>
          </div>
        </div>

        <NotificationConstructorChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Avisos en aplicaciones de escritorio:</strong> notificar eventos o mensajes mientras el usuario está en otra pestaña o ventana</li>
          <li><Briefcase size={14} /> <strong>Recordatorios de sesión o tareas:</strong> alertar cuando se cumple un tiempo o condición en la app web</li>
          <li><Briefcase size={14} /> <strong>Reemplazo de avisos agrupados:</strong> usar <code>tag</code> para actualizar o sustituir una notificación relacionada</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NotificationConstructorConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>new Notification(title, options)</code> es como <strong>emitir una tarjeta de aviso en el escritorio con un título y un mensaje</strong>: sale desde la pestaña actual cuando tenés permiso y te avisa al instante, aunque el ciclo de vida de esa tarjeta depende de la página que la creó.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Notification/Notification" target="_blank" rel="noreferrer">
              Notification() constructor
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