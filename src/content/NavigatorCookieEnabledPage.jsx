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
import "./NavigatorCookieEnabledPage.css";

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
function CookieFlowNode({ data }) {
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

function CookieConceptNode({ data }) {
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

const nodeTypes = { nceFlow: CookieFlowNode, nceConcept: CookieConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const SCENARIOS = [
  {
    id: "ENABLED",
    tag: "COOKIES ACTIVAS",
    title: "Cookies habilitadas",
    sample: "navigator.cookieEnabled === true",
    boolValue: true,
    note: "El navegador permite establecer/usar cookies en este contexto.",
  },
  {
    id: "DISABLED",
    tag: "COOKIES BLOQUEADAS",
    title: "Cookies deshabilitadas",
    sample: "navigator.cookieEnabled === false",
    boolValue: false,
    note: "Se devolverá false si el navegador bloquea o no admite cookies.",
  },
  {
    id: "SAMESITE_CAVEAT",
    tag: "MATIZ SAMESITE / HTTPS",
    title: "Restricción SameSite=None",
    sample: "cookieEnabled puede ser true",
    boolValue: true,
    note: "Aunque cookieEnabled sea true, escribir cookies con SameSite=None requiere HTTPS y Secure.",
  },
  {
    id: "REAL_ENV",
    tag: "ENTORNO ACTUAL",
    title: "Leer navegador real",
    sample: "Boolean(navigator.cookieEnabled)",
    boolValue: typeof navigator !== "undefined" ? Boolean(navigator.cookieEnabled) : true,
    note: "Lectura directa de la propiedad de solo lectura en el navegador actual.",
  },
];

function NavigatorCookieEnabledSimulator() {
  const [selectedId, setSelectedId] = useState("ENABLED");

  const current = SCENARIOS.find((s) => s.id === selectedId) || SCENARIOS[0];
  const boolVal =
    current.id === "REAL_ENV" && typeof navigator !== "undefined"
      ? Boolean(navigator.cookieEnabled)
      : current.boolValue;

  const snippet = `if (navigator.cookieEnabled) {\n  // ${boolVal ? "Cookies habilitadas: continuar con lógica de cookies" : "Cookies deshabilitadas: usar alternativa"}\n} else {\n  // Mostrar aviso o mecanismo alternativo\n}`;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              className={`fe-pill-btn ${selectedId === sc.id ? "active" : ""}`}
              onClick={() => setSelectedId(sc.id)}
            >
              {sc.title}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Escenarios de evaluación de <code>navigator.cookieEnabled</code>:
          </div>

          <div className="nce-modes-grid">
            {SCENARIOS.map((sc) => {
              const val =
                sc.id === "REAL_ENV" && typeof navigator !== "undefined"
                  ? Boolean(navigator.cookieEnabled)
                  : sc.boolValue;
              const isSel = sc.id === selectedId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  className={`nce-mode-card ${isSel ? "selected" : ""} ${val ? "is-true" : "is-false"}`}
                  onClick={() => setSelectedId(sc.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="nce-mode-top">
                    <span>{sc.tag}</span>
                    <span>{String(val)}</span>
                  </div>
                  <div className="nce-mode-key">{sc.title}</div>
                  <div className="nce-mode-val">{sc.sample}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={snippet} />
          </div>

          <div className="nce-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${boolVal ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor de navigator.cookieEnabled</div>
          <div className="pop-return-value">{String(boolVal)}</div>
          <div className="pop-return-type">
            Propiedad de solo lectura (<code>read-only</code>) que devuelve un <code>Boolean</code> (<code>true</code> o <code>false</code>).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setSelectedId("ENABLED")}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">tipo</span>
          <span className="state-value accent" style={{ fontSize: 11 }}>boolean</span>
          <span className="state-desc">Valor booleano.</span>
        </div>
        <div className="state-card">
          <span className="state-label">acceso</span>
          <span className="state-value" style={{ fontSize: 10 }}>read-only</span>
          <span className="state-desc">Propiedad de solo lectura.</span>
        </div>
        <div className="state-card">
          <span className="state-label">valor</span>
          <motion.span
            key={String(boolVal)}
            className={`state-value state-badge ${boolVal ? "nce-true" : "nce-false"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 12 }}
          >
            {String(boolVal)}
          </motion.span>
          <span className="state-desc">Estado simulado/actual.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo consulta el estado.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer navigator.cookieEnabled (solo lectura)", line: "const cookiesActivas = navigator.cookieEnabled; // devuelve Boolean" },
  { tag: "paso 2 · evaluar condición booleana", line: "if (cookiesActivas) {" },
  { tag: "paso 3 · ruta cuando es true", line: "  // el navegador tiene cookies habilitadas; tener en cuenta atributos como SameSite/HTTPS" },
  { tag: "paso 4 · ruta cuando es false", line: "} else { /* las cookies están deshabilitadas o no se pueden establecer */ }" },
];

function NavigatorCookieEnabledExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ce1", "ce2", "ce3", "ce4"];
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
      id: "ce1", type: "nceFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PROPIEDAD READ-ONLY", title: "Leer navigator.cookieEnabled", desc: "Devuelve true o false", color: "#38bdf8", state: stateOf("ce1") },
    },
    {
      id: "ce2", type: "nceFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CONDICIONAL", title: "Evaluar booleano", desc: "Comprueba si están habilitadas", color: "#fbbf24", state: stateOf("ce2") },
    },
    {
      id: "ce3", type: "nceFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SI ES true", title: "Cookies habilitadas", desc: "Respetar restricciones de atributos", color: "#4ade80", state: stateOf("ce3") },
    },
    {
      id: "ce4", type: "nceFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · SI ES false", title: "Cookies bloqueadas", desc: "Aplicar plan alternativo", color: "#f87171", state: stateOf("ce4") },
    },
  ];

  const edges = [
    ["ce1", "ce2", "obtiene Boolean"],
    ["ce2", "ce3", "si es true"],
    ["ce3", "ce4", "o si es false"],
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
          <div className="exec-code-header">🖥️ Lógica de navigator.cookieEnabled</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se evalúa navigator.cookieEnabled."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · lee el booleano de solo lectura navigator.cookieEnabled"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EVALUACIÓN BOOLEANA
   ══════════════════════════════════════════════ */
function NavigatorCookieEnabledDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : "Simular lectura de cookieEnabled"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🌐 NAVIGATOR</span>
            <span className="mut-side-title">cookieEnabled</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>read-only property</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">lee</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔎 BOOLEAN" : "⏳ CONSULTA"}
            </span>
            <span className="mut-side-title">valor</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">devuelve</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "true / false" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular lectura de cookieEnabled para ver el resultado de la propiedad."}
        {phase === "running" && "⚙️ Consultando si las cookies están habilitadas en el navegador…"}
        {phase === "done" && "✅ Leído: navigator.cookieEnabled devuelve un valor booleano de solo lectura que indica si las cookies están habilitadas."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const enabled = navigator.cookieEnabled;",
    question: "¿Qué indica `navigator.cookieEnabled`?",
    hint: "Devuelve un valor booleano que indica si las cookies están habilitadas o no.",
    options: [
      { text: "Un valor booleano que indica si las cookies están habilitadas en el navegador", correct: true, feedback: "✅ navigator.cookieEnabled devuelve un Boolean que indica si las cookies están habilitadas o no." },
      { text: "Una cadena de texto con todas las cookies almacenadas", correct: false, feedback: "❌ Devuelve un Boolean (true o false), no las cookies almacenadas." },
      { text: "Una Promise que se resuelve al crear una cookie", correct: false, feedback: "❌ Es una propiedad booleana síncrona, no un método que devuelva Promise." },
      { text: "La cantidad máxima de cookies permitidas", correct: false, feedback: "❌ Indica si las cookies están habilitadas." },
    ],
    explanation: "`navigator.cookieEnabled` devuelve un `Boolean` indicando si las cookies están habilitadas.",
  },
  {
    code: "// ¿Se puede reasignar directamente navigator.cookieEnabled = false?",
    question: "⚠️ Caso trampa: ¿qué característica de acceso tiene `navigator.cookieEnabled`?",
    hint: "Es una propiedad de solo lectura (read-only).",
    options: [
      { text: "Es una propiedad de solo lectura (read-only), por lo que no está pensada para modificarse como configuración del navegador", correct: true, feedback: "✅ navigator.cookieEnabled es una propiedad de solo lectura." },
      { text: "Es una función que hay que invocar con paréntesis navigator.cookieEnabled()", correct: false, feedback: "❌ Es una propiedad, no un método." },
      { text: "Es un arreglo con nombres de cookies", correct: false, feedback: "❌ Devuelve un valor booleano." },
      { text: "Solo existe en Node.js", correct: false, feedback: "❌ Es una propiedad de la interfaz Navigator en el navegador." },
    ],
    explanation: "`navigator.cookieEnabled` es una propiedad de solo lectura (`read-only`).",
  },
  {
    code: "if (!navigator.cookieEnabled) {\n  mostrarMensajeCookiesDeshabilitadas();\n}",
    question: "¿Qué significa que `navigator.cookieEnabled` valga `false`?",
    hint: "Que las cookies están deshabilitadas o no se permiten en ese contexto.",
    options: [
      { text: "Que las cookies están deshabilitadas o no se permiten establecer en el navegador", correct: true, feedback: "✅ Cuando es false, las cookies están deshabilitadas o bloqueadas." },
      { text: "Que el usuario no tiene conexión a internet", correct: false, feedback: "❌ El estado de red en línea corresponde a navigator.onLine, no a cookieEnabled." },
      { text: "Que el navegador está en modo pantalla completa", correct: false, feedback: "❌ No indica pantalla completa." },
      { text: "Que JavaScript está desactivado", correct: false, feedback: "❌ Si estás ejecutando este código en el navegador, JavaScript sí está ejecutándose." },
    ],
    explanation: "`false` indica que las cookies están deshabilitadas o bloqueadas.",
  },
  {
    code: "// ¿Qué ocurre al intentar crear una cookie con SameSite=None sin HTTPS y Secure?",
    question: "⚠️ Caso trampa: ¿garantiza `navigator.cookieEnabled === true` que cualquier cookie podrá crearse en cualquier escenario?",
    hint: "Los navegadores pueden impedir escribir ciertas cookies en escenarios concretos (como SameSite=None sin HTTPS y Secure).",
    options: [
      { text: "No necesariamente: los navegadores pueden impedir escribir ciertas cookies según atributos y contexto (por ejemplo, SameSite=None sin HTTPS y Secure)", correct: true, feedback: "✅ Aunque cookieEnabled sea true, ciertos escenarios o atributos (como SameSite=None sin HTTPS/Secure) pueden impedir escribir cookies." },
      { text: "Sí, siempre permite escribir cualquier cookie sin importar atributos ni protocolo", correct: false, feedback: "❌ Existen restricciones de seguridad y atributos (como SameSite=None con HTTPS y Secure)." },
      { text: "No, porque cookieEnabled siempre devuelve undefined", correct: false, feedback: "❌ Devuelve un Boolean." },
      { text: "Sí, porque desactiva las políticas del navegador", correct: false, feedback: "❌ No desactiva políticas del navegador." },
    ],
    explanation: "Los navegadores pueden impedir crear ciertas cookies en escenarios específicos (p. ej., `SameSite=None` sin `HTTPS` y `Secure`).",
  },
  {
    code: "console.log(typeof navigator.cookieEnabled);",
    question: "¿Qué devuelve `typeof navigator.cookieEnabled`?",
    hint: '"boolean".',
    options: [
      { text: '"boolean"', correct: true, feedback: "✅ navigator.cookieEnabled es de tipo boolean." },
      { text: '"function"', correct: false, feedback: "❌ Es una propiedad, no una función." },
      { text: '"object"', correct: false, feedback: "❌ Es un primitivo booleano." },
      { text: '"number"', correct: false, feedback: "❌ Es un booleano." },
    ],
    explanation: "`navigator.cookieEnabled` devuelve un valor `boolean`.",
  },
  {
    code: "// ¿En qué interfaz se define cookieEnabled?",
    question: "¿A qué interfaz pertenece la propiedad `cookieEnabled`?",
    hint: "A la interfaz Navigator.",
    options: [
      { text: "Navigator", correct: true, feedback: "✅ cookieEnabled es una propiedad de la interfaz Navigator." },
      { text: "Location", correct: false, feedback: "❌ Location representa la URL actual." },
      { text: "Screen", correct: false, feedback: "❌ Screen representa información de la pantalla." },
      { text: "Console", correct: false, feedback: "❌ Console provee métodos de depuración." },
    ],
    explanation: "`cookieEnabled` es una propiedad de la interfaz `Navigator`.",
  },
  {
    code: "if (navigator.cookieEnabled) {\n  console.log('Habilitadas');\n} else {\n  console.log('No habilitadas');\n}",
    question: "¿Qué se imprime cuando `navigator.cookieEnabled` es `true`?",
    hint: "Entra en la rama if.",
    options: [
      { text: "'Habilitadas'", correct: true, feedback: "✅ Al evaluar a true, entra en la primera rama del if." },
      { text: "'No habilitadas'", correct: false, feedback: "❌ Eso ocurre cuando es false." },
      { text: "Lanza un TypeError", correct: false, feedback: "❌ Es una evaluación condicional válida." },
      { text: "No imprime nada", correct: false, feedback: "❌ Imprime 'Habilitadas'." },
    ],
    explanation: "Si `navigator.cookieEnabled` es `true`, se ejecuta el bloque del `if`.",
  },
  {
    code: "// ¿Qué propiedad de Navigator indica si el navegador está en línea (no si las cookies están activas)?",
    question: "¿Cuál es la diferencia entre `navigator.cookieEnabled` y `navigator.onLine`?",
    hint: "cookieEnabled indica si las cookies están habilitadas; onLine indica si el navegador está en línea.",
    options: [
      { text: "navigator.cookieEnabled indica si las cookies están habilitadas; navigator.onLine indica si el navegador está en línea", correct: true, feedback: "✅ Son propiedades distintas de Navigator con propósitos diferentes." },
      { text: "Son sinónimos exactos", correct: false, feedback: "❌ Una refiere a cookies y la otra al estado en línea del navegador." },
      { text: "navigator.onLine borra las cookies", correct: false, feedback: "❌ No borra cookies." },
      { text: "navigator.cookieEnabled indica la velocidad de red", correct: false, feedback: "❌ Indica si las cookies están habilitadas." },
    ],
    explanation: "`navigator.cookieEnabled` informa sobre cookies; `navigator.onLine` informa sobre el estado en línea.",
  },
  {
    code: "// ¿Se llama con paréntesis o se accede como propiedad?",
    question: "¿Cuál es la forma correcta de acceder a `cookieEnabled`?",
    hint: "Como propiedad: navigator.cookieEnabled.",
    options: [
      { text: "navigator.cookieEnabled (como propiedad, sin paréntesis)", correct: true, feedback: "✅ Se accede como propiedad en navigator.cookieEnabled." },
      { text: "navigator.cookieEnabled()", correct: false, feedback: "❌ No es un método; intentar invocarla lanzaría TypeError." },
      { text: "document.cookieEnabled()", correct: false, feedback: "❌ Está en navigator, no en document." },
      { text: "window.cookies.enabled", correct: false, feedback: "❌ La propiedad estándar es navigator.cookieEnabled." },
    ],
    explanation: "Se accede como propiedad: `navigator.cookieEnabled`.",
  },
  {
    code: "// Comprobación defensiva antes de depender de cookies:\nconst puedeUsarCookies = Boolean(navigator.cookieEnabled);",
    question: "¿Para qué resulta útil comprobar `navigator.cookieEnabled` en una aplicación web?",
    hint: "Para detectar de forma rápida si las cookies están habilitadas y adaptar la experiencia o mostrar un aviso.",
    options: [
      { text: "Para comprobar si las cookies están habilitadas y mostrar un aviso o alternativa cuando estén deshabilitadas", correct: true, feedback: "✅ Permite detectar si las cookies están habilitadas y guiar o informar al usuario si están desactivadas." },
      { text: "Para cifrar automáticamente todas las cookies del servidor", correct: false, feedback: "❌ No cifra cookies." },
      { text: "Para habilitar cookies a la fuerza contra la configuración del usuario", correct: false, feedback: "❌ No modifica la configuración del usuario." },
      { text: "Para reemplazar el protocolo HTTPS", correct: false, feedback: "❌ No reemplaza HTTPS." },
    ],
    explanation: "`navigator.cookieEnabled` permite comprobar rápidamente si las cookies están habilitadas.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás navigator.cookieEnabled: retorno booleano, solo lectura y matices del navegador." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de solo lectura o restricciones que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: navigator.cookieEnabled es una propiedad booleana de solo lectura en Navigator." };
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

function NavigatorCookieEnabledChallenge() {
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
  cookieEnabled: {
    emoji: "🔎",
    title: "navigator.cookieEnabled",
    desc: "propiedad booleana de solo lectura que indica si las cookies están habilitadas",
    color: "#38bdf8",
    code: "const ok = navigator.cookieEnabled; // true o false",
    role: "Centro de esta página: propiedad read-only de Navigator que devuelve un booleano indicando si las cookies están habilitadas.",
    extremo: "ESTADO DE COOKIES",
    accion: "CONSULTA HABILITACIÓN",
    retorno: "boolean (read-only)",
    muta: "NO",
    costo: "O(1)",
  },
  sameSiteHttps: {
    emoji: "🔐",
    title: "Atributos y HTTPS",
    desc: "restricciones adicionales al crear cookies (p. ej., SameSite=None con HTTPS y Secure)",
    color: "#fbbf24",
    code: "// Algunas cookies (como SameSite=None) requieren HTTPS y Secure",
    role: "Un booleano true en cookieEnabled no elimina restricciones de atributos ni contexto seguro.",
    extremo: "POLÍTICAS DEL NAVEGADOR",
    accion: "CONDICIONA ESCRITURA",
    retorno: "Reglas de seguridad",
    muta: "NO",
    costo: "O(1)",
  },
  navigatorObj: {
    emoji: "🧭",
    title: "Interfaz Navigator",
    desc: "expone el estado y propiedades del agente de usuario en el navegador",
    color: "#4ade80",
    code: "window.navigator.cookieEnabled",
    role: "Contiene propiedades como cookieEnabled, onLine, language, entre otras.",
    extremo: "WEB API",
    accion: "EXPONE ESTADO",
    retorno: "Navigator",
    muta: "NO",
    costo: "O(1)",
  },
  fallbackFlow: {
    emoji: "🛟",
    title: "Manejo de bloqueo",
    desc: "aviso o ruta alternativa cuando las cookies están deshabilitadas",
    color: "#c084fc",
    code: "if (!navigator.cookieEnabled) {\n  // mostrar aviso al usuario\n}",
    role: "Permite informar o adaptar la interfaz cuando las cookies no están habilitadas.",
    extremo: "EXPERIENCIA DE USUARIO",
    accion: "ADAPTA FLUJO",
    retorno: "Lógica condicional",
    muta: "NO",
    costo: "O(1)",
  },
};

function NavigatorCookieEnabledConceptMap() {
  const [selected, setSelected] = useState("cookieEnabled");

  const positions = {
    cookieEnabled: { x: 330, y: 170 },
    sameSiteHttps: { x: 40, y: 20 },
    navigatorObj: { x: 620, y: 20 },
    fallbackFlow: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "nceConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sh", target: "sameSiteHttps", sh: "l", th: "b", label: "matiz SameSite / HTTPS", color: "#fbbf24", animated: true },
    { id: "e-no", target: "navigatorObj", sh: "r", th: "b", label: "pertenece a Navigator", color: "#4ade80" },
    { id: "e-ff", target: "fallbackFlow", sh: "b", th: "t", label: "si es false", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "cookieEnabled",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "cookieEnabled" || selected === e.target ? 2.2 : 1.2,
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
            ["Retorno / Tipo", info.retorno],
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
  const [note, setNote] = useState(() => localStorage.getItem("note:navigator-cookie-enabled") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:navigator-cookie-enabled", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre navigator.cookieEnabled aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NavigatorCookieEnabledPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔎</div>
        <div>
          <span className="push-hero-badge">📄 Navigator API</span>
          <h1 className="push-hero-title">navigator.cookieEnabled</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          La propiedad de solo lectura <code>navigator.cookieEnabled</code> devuelve un valor booleano que indica si las cookies están habilitadas o no en el navegador.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una propiedad booleana de solo lectura de la interfaz <strong>Navigator</strong> que permite consultar de forma directa si las cookies están habilitadas en el entorno del navegador.
        </p>
        <CodeBlock code={'if (!navigator.cookieEnabled) {\n  console.warn("Las cookies están deshabilitadas o bloqueadas en el navegador.");\n}'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar de forma rápida si las cookies están habilitadas en el navegador</li>
          <li>Mostrar avisos o ajustar el comportamiento cuando las cookies estén deshabilitadas</li>
          <li>Evitar suposiciones sin comprobar antes el estado de habilitación de cookies</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al consultarse, devuelve un <code>Boolean</code> (<code>true</code> si las cookies están habilitadas o <code>false</code> si están deshabilitadas/no permitidas). Es una propiedad de solo lectura (<code>read-only</code>). Tené en cuenta que los navegadores pueden impedir escribir ciertas cookies en escenarios específicos (por ejemplo, cookies con el atributo <code>SameSite=None</code> si no se crean sobre <code>HTTPS</code> y con el atributo <code>Secure</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Tipo de acceso</h4>
            <p><code>read-only</code></p>
            <p className="param-note">
              Propiedad de solo lectura en <code>Navigator</code>; no recibe argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Valor</h4>
            <p><code>Boolean</code></p>
            <p className="param-note">
              Devuelve <code>true</code> o <code>false</code> indicando si las cookies están habilitadas.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Explorá distintos escenarios de <code>navigator.cookieEnabled</code>, incluyendo la lectura del navegador actual y el matiz de restricciones como <code>SameSite=None</code>.
        </p>
        <NavigatorCookieEnabledSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NavigatorCookieEnabledExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de evaluación booleana</h3>
        <NavigatorCookieEnabledDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Comprobar si las cookies están habilitadas</h4>
            <CodeBlock code={'const cookiesHabilitadas = navigator.cookieEnabled;\nconsole.log("Cookies habilitadas:", cookiesHabilitadas);'} />
          </div>
          <div className="example-item">
            <h4>2. Mostrar un aviso cuando navigator.cookieEnabled es false</h4>
            <CodeBlock code={'if (!navigator.cookieEnabled) {\n  alert("Activá las cookies en tu navegador para continuar.");\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Caso trampa: restricciones adicionales al crear cookies</h4>
            <CodeBlock code={'// Aunque navigator.cookieEnabled sea true, ciertos escenarios o atributos\n// (como SameSite=None sin HTTPS y Secure) pueden impedir crear la cookie.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que cookieEnabled === true habilita cualquier cookie sin restricciones</strong>
              Los navegadores pueden impedir escribir ciertas cookies en escenarios concretos (como <code>SameSite=None</code> sin <code>HTTPS</code> y <code>Secure</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar invocarla como método o modificarla como ajuste</strong>
              Es una propiedad booleana de solo lectura (<code>read-only</code>) de <code>navigator</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el estado de cookies con el estado de conexión</strong>
              <code>navigator.cookieEnabled</code> indica si las cookies están habilitadas; el estado en línea del navegador corresponde a <code>navigator.onLine</code>.
            </div>
          </div>
        </div>

        <NavigatorCookieEnabledChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Mensajes de diagnóstico:</strong> informar al usuario cuando tiene las cookies deshabilitadas en el navegador.</li>
          <li><Briefcase size={14} /> <strong>Verificación inicial de entorno:</strong> comprobar el estado booleano de <code>navigator.cookieEnabled</code> al iniciar la aplicación.</li>
          <li><Briefcase size={14} /> <strong>Revisión de compatibilidad de cookies:</strong> combinar la comprobación con pruebas de escritura y atributos adecuados (como <code>HTTPS</code> y <code>Secure</code> para <code>SameSite=None</code>).</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NavigatorCookieEnabledConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>navigator.cookieEnabled</code> es como <strong>mirar el cartel en la puerta de un local que dice si aceptan vales o no</strong>: te da la respuesta rápida (<code>true</code> o <code>false</code>), aunque ciertos vales especiales puedan tener condiciones extra como pedir <code>HTTPS</code> y <code>Secure</code> en <code>SameSite=None</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Navigator/cookieEnabled" target="_blank" rel="noreferrer">
              Navigator: cookieEnabled property
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Navigator" target="_blank" rel="noreferrer">
              Navigator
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