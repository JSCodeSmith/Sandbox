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
import "./FileReaderReadAsDataURLPage.css";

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
function DataUrlFlowNode({ data }) {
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

function DataUrlConceptNode({ data }) {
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

const nodeTypes = { dataUrlFlow: DataUrlFlowNode, dataUrlConcept: DataUrlConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const SVG_SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60" viewBox="0 0 120 60">
  <rect width="120" height="60" rx="10" fill="#1e293b"/>
  <circle cx="34" cy="30" r="14" fill="#38bdf8"/>
  <text x="56" y="35" fill="#f8fafc" font-family="sans-serif" font-size="14" font-weight="700">SVG</text>
</svg>`;

const SAMPLES = [
  {
    id: "svg",
    label: "icono.svg",
    mime: "image/svg+xml",
    content: SVG_SAMPLE,
    isImage: true,
  },
  {
    id: "nota",
    label: "mensaje.txt",
    mime: "text/plain",
    content: "Hola desde FileReader.readAsDataURL()",
    isImage: false,
  },
];

function FileReaderReadAsDataURLSimulator() {
  const [sampleId, setSampleId] = useState("svg");
  const [customFile, setCustomFile] = useState(null);
  const [readyState, setReadyState] = useState(0); // 0=EMPTY, 1=LOADING, 2=DONE
  const [dataUrl, setDataUrl] = useState("");
  const [infoText, setInfoText] = useState(
    'Elegí una muestra o subí un archivo y hacé clic en Llamar readAsDataURL() para generar una data: URL.'
  );
  const inputRef = useRef(null);

  const sample = SAMPLES.find((s) => s.id === sampleId) || SAMPLES[0];
  const activeName = customFile ? customFile.name : sample.label;
  const activeMime = customFile ? (customFile.type || "application/octet-stream") : sample.mime;
  const isImageResult =
    typeof dataUrl === "string" && dataUrl.startsWith("data:image/");

  const getSourceBlob = () => {
    if (customFile) return customFile;
    return new Blob([sample.content], { type: sample.mime });
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCustomFile(f);
    setReadyState(0);
    setDataUrl("");
    setInfoText(`Archivo "${f.name}" (${f.size} bytes) seleccionado. Listo para readAsDataURL().`);
  };

  const runReadAsDataURL = () => {
    const blob = getSourceBlob();
    const reader = new FileReader();
    setReadyState(1);
    setInfoText(`Leyendo "${activeName}" (readyState = 1 LOADING)...`);

    reader.onload = () => {
      setReadyState(2);
      const out = typeof reader.result === "string" ? reader.result : "";
      setDataUrl(out);
      setInfoText(`Lectura completada (readyState = 2 DONE). reader.result contiene la data: URL codificada en Base64.`);
    };

    reader.onerror = () => {
      setReadyState(reader.readyState);
      setInfoText(`Error al leer "${activeName}": ${reader.error?.message || "falló la lectura"}.`);
    };

    reader.readAsDataURL(blob);
  };

  const resetSim = () => {
    setCustomFile(null);
    setReadyState(0);
    setDataUrl("");
    if (inputRef.current) inputRef.current.value = "";
    setInfoText("Simulador restablecido.");
  };

  const stateName = readyState === 1 ? "LOADING" : readyState === 2 ? "DONE" : "EMPTY";
  const prefix = dataUrl ? dataUrl.slice(0, Math.min(dataUrl.indexOf(",") + 1, 64)) : "data:<mime>;base64,";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {SAMPLES.map((s) => (
            <button
              key={s.id}
              className={`fe-pill-btn ${!customFile && sampleId === s.id ? "active" : ""}`}
              onClick={() => {
                setCustomFile(null);
                setSampleId(s.id);
                setReadyState(0);
                setDataUrl("");
                setInfoText(`Muestra "${s.label}" seleccionada.`);
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>reader.readAsDataURL(blob)</code>
          </div>

          <div className="du-eval-card">
            <div className="du-value-display">
              <span className="du-value-raw">archivo: {activeName}</span>
              <span className="du-value-type">
                MIME: {activeMime} · formato: data:[&lt;mediatype&gt;][;base64],&lt;data&gt;
              </span>
            </div>
            <div
              className={`state-value state-badge ${
                readyState === 1 ? "du-loading" : readyState === 2 ? "du-done" : ""
              }`}
            >
              {stateName}
            </div>
          </div>

          <div className="du-checks-row">
            <div className="du-check-pill info">
              <span className="du-check-label">1. Entrada</span>
              <span className="du-check-val">Blob / File</span>
            </div>
            <div className="du-check-pill warn">
              <span className="du-check-label">2. Codificación</span>
              <span className="du-check-val">Base64</span>
            </div>
            <div className={`du-check-pill ${readyState === 2 ? "pass" : "info"}`}>
              <span className="du-check-label">3. Salida</span>
              <span className="du-check-val">data: URL</span>
            </div>
          </div>

          <div className="du-controls-bar">
            <button className="sim-btn-primary" onClick={runReadAsDataURL}>
              <Play size={14} /> Llamar readAsDataURL()
            </button>
            <button className="sim-btn-ghost" onClick={() => inputRef.current?.click()}>
              Subir archivo…
            </button>
            <button className="sim-btn-ghost" onClick={resetSim}>
              <RotateCcw size={14} /> Reset
            </button>
            <input
              ref={inputRef}
              type="file"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
          </div>

          {isImageResult && (
            <div className="du-img-preview">
              <img src={dataUrl} alt="Vista previa desde Data URL" />
              <span className="muted" style={{ fontSize: 12 }}>
                Renderizado en <code>&lt;img src={prefix}…&gt;</code>
              </span>
            </div>
          )}

          <div className="du-preview-box">
            {dataUrl ? dataUrl : `// ${infoText}`}
          </div>
        </div>

        <div className={`pop-return ${readyState === 2 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno y resultado</div>
          <div className="pop-return-value">
            {readyState === 2 ? `string (${dataUrl.length} chars) · empieza con "data:"` : "undefined (método) / data: URL (en onload)"}
          </div>
          <div className="pop-return-type">
            <code>readAsDataURL()</code> devuelve <code>undefined</code>; al terminar la lectura, <code>reader.result</code> expone una cadena <code>data:</code> codificada en Base64.
          </div>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">readyState</span>
          <motion.span
            key={readyState}
            className={`state-value ${
              readyState === 1 ? "du-loading" : readyState === 2 ? "du-done" : ""
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 13 }}
          >
            {readyState} ({stateName})
          </motion.span>
          <span className="state-desc">Estado de FileReader.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{dataUrl.length}</span>
          <span className="state-desc">Caracteres del Data URL.</span>
        </div>
        <div className="state-card">
          <span className="state-label">formato</span>
          <span className="state-value" style={{ fontSize: 12 }}>Base64</span>
          <span className="state-desc">Codificación en URL.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <span className="state-value" style={{ fontSize: 12 }}>reader.result</span>
          <span className="state-desc">Cadena data:...</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · instanciar FileReader y registrar onload", line: "const reader = new FileReader(); // preparamos el manejador load" },
  { tag: "paso 2 · llamar a readAsDataURL(blob)", line: "reader.readAsDataURL(fileOrBlob); // comienza lectura asíncrona" },
  { tag: "paso 3 · codificar contenido a data: URL (Base64)", line: "// el navegador lee el Blob/File y arma data:<tipo>;base64,<datos>" },
  { tag: "paso 4 · usar reader.result al completarse", line: "reader.onload = () => { img.src = reader.result; }; // listo para usar" },
];

function FileReaderReadAsDataURLExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["d1", "d2", "d3", "d4"];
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
      id: "d1", type: "dataUrlFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PREPARAR", title: "Crear FileReader y onload", desc: "Registra qué hacer cuando termine de leer", color: "#38bdf8", state: stateOf("d1") },
    },
    {
      id: "d2", type: "dataUrlFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INICIAR", title: "reader.readAsDataURL(blob)", desc: "Inicia lectura asíncrona (readyState = 1)", color: "#fbbf24", state: stateOf("d2") },
    },
    {
      id: "d3", type: "dataUrlFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CODIFICAR", title: "Generar data: URL en Base64", desc: "Incluye tipo MIME y datos en Base64", color: "#c084fc", state: stateOf("d3") },
    },
    {
      id: "d4", type: "dataUrlFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · COMPLETAR", title: "Consumir reader.result", desc: "readyState = 2 · string 'data:...'", color: "#4ade80", state: stateOf("d4") },
    },
  ];

  const edges = [
    ["d1", "d2", "onload listo"],
    ["d2", "d3", "leyendo Blob/File"],
    ["d3", "d4", "Data URL generada"],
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
          <div className="exec-code-header">🖥️ Lógica asíncrona de FileReader.readAsDataURL()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se genera una data: URL."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · expone la data: URL en reader.result"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONVERSIÓN A DATA URL
   ══════════════════════════════════════════════ */
function FileReaderReadAsDataURLDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Codificando…" : "Simular readAsDataURL(file)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 BLOB / FILE</span>
            <span className="mut-side-title">archivo o blob origen</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>imagen / archivo (Blob/File)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">readAsDataURL()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔗 DATA URL" : "⏳ CODIFICANDO"}
            </span>
            <span className="mut-side-title">reader.result</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resultado</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "data:...;base64,..." : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular readAsDataURL(file) para ver cómo se convierte un Blob/File en Data URL."}
        {phase === "running" && "⚙️ Leyendo el Blob/File y codificando en Base64…"}
        {phase === "done" && "✅ Listo: reader.result contiene una cadena data: URL codificada en Base64."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const reader = new FileReader();\nreader.onload = () => console.log(reader.result);\nreader.readAsDataURL(imageFile);",
    question: "¿Qué formato tiene la cadena resultante en `reader.result` tras usar `readAsDataURL()`?",
    hint: "Es una URL de datos (data: URL) codificada en Base64.",
    options: [
      { text: "Una URL de datos (data:...) que representa el archivo codificado en Base64", correct: true, feedback: "✅ readAsDataURL() produce una data: URL codificada en Base64 en reader.result." },
      { text: "Una ruta del sistema de archivos local (C:\\...)", correct: false, feedback: "❌ Por seguridad, el navegador no expone rutas locales del disco." },
      { text: "Un objeto File con el archivo comprimido", correct: false, feedback: "❌ reader.result es una cadena de texto (data: URL), no un File." },
      { text: "Un arreglo de bytes Uint8Array", correct: false, feedback: "❌ readAsDataURL() produce un string con formato data: URL." },
    ],
    explanation: "`readAsDataURL()` codifica el contenido del `Blob`/`File` en Base64 dentro de una `data:` URL.",
  },
  {
    code: "const reader = new FileReader();\nconst ret = reader.readAsDataURL(blob);\nconsole.log(ret);",
    question: "⚠️ Caso trampa: ¿qué devuelve directamente la llamada a `reader.readAsDataURL(blob)`?",
    hint: "Es un método asíncrono; el resultado se lee en reader.result al dispararse load.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ readAsDataURL() devuelve undefined; la data: URL queda en reader.result cuando termina la lectura." },
      { text: "La cadena 'data:...' de inmediato", correct: false, feedback: "❌ La lectura es asíncrona y no retorna el resultado directamente." },
      { text: "El tamaño en bytes del archivo", correct: false, feedback: "❌ No devuelve el tamaño." },
      { text: "Una Promise", correct: false, feedback: "❌ FileReader trabaja con eventos como load / loadend." },
    ],
    explanation: "`readAsDataURL()` siempre devuelve `undefined`; el resultado aparece en `reader.result` al completarse.",
  },
  {
    code: "reader.onload = () => {\n  imgElement.src = reader.result;\n};",
    question: "¿Por qué es habitual asignar `reader.result` de `readAsDataURL()` a `img.src`?",
    hint: "Un elemento <img> acepta una data: URL directamente en su atributo src para mostrar una vista previa.",
    options: [
      { text: "Porque el navegador puede renderizar directamente una data: URL en el atributo src de una imagen", correct: true, feedback: "✅ Una data: URL puede usarse como src en <img> para previsualizar imágenes locales sin subirlas antes." },
      { text: "Porque convierte automáticamente la imagen a formato PDF", correct: false, feedback: "❌ No convierte imágenes a PDF." },
      { text: "Porque borra el archivo original del disco", correct: false, feedback: "❌ No elimina archivos." },
      { text: "Porque solo funciona con archivos de texto", correct: false, feedback: "❌ Funciona con cualquier Blob o File, incluidas imágenes." },
    ],
    explanation: "Asignar `reader.result` a `img.src` permite previsualizar imágenes seleccionadas al instante en el navegador.",
  },
  {
    code: "const reader = new FileReader();\nreader.readAsDataURL(file);\nconsole.log(reader.result); // en la línea siguiente",
    question: "⚠️ Caso trampa: ¿qué ocurre si consultás `reader.result` justo en la línea siguiente a `readAsDataURL(file)`?",
    hint: "La lectura asíncrona aún no ha finalizado.",
    options: [
      { text: "Suele ser null porque la lectura aún no terminó", correct: true, feedback: "✅ Al iniciarse la lectura asíncrona, reader.result es null hasta que se completa." },
      { text: "Siempre contiene la imagen ya decodificada en píxeles", correct: false, feedback: "❌ Es un string con formato data: URL y se completa de forma asíncrona." },
      { text: "Lanza un ReferenceError", correct: false, feedback: "❌ reader.result es una propiedad válida, pero aún no tiene el valor final." },
      { text: "Devuelve el nombre del archivo", correct: false, feedback: "❌ No devuelve el nombre del archivo." },
    ],
    explanation: "Leé `reader.result` dentro de `onload` o `onloadend`, nunca asumiendo que ya terminó en la línea siguiente.",
  },
  {
    code: "// Comparación conceptual:\n// Base64 aumenta el tamaño respecto a los bytes binarios originales (~33% aprox.)",
    question: "¿Qué desventaja práctica tiene trabajar con cadenas Base64 / Data URL frente a `URL.createObjectURL(blob)` para previsualizaciones grandes?",
    hint: "Base64 ocupa más espacio en memoria/texto que los bytes originales y genera cadenas largas.",
    options: [
      { text: "Codificar en Base64 incrementa el tamaño en caracteres (~33% mayor que los bytes crudos) y consume más memoria con archivos grandes", correct: true, feedback: "✅ Base64 expande el tamaño en ~33%, por lo que en archivos grandes o vistas previas pesadas suele ser menos eficiente que URL.createObjectURL()." },
      { text: "Base64 reduce el archivo a 0 bytes", correct: false, feedback: "❌ Al contrario, la codificación Base64 ocupa más caracteres que los bytes originales." },
      { text: "URL.createObjectURL() no funciona en ningún navegador", correct: false, feedback: "❌ URL.createObjectURL() es estándar en navegadores modernos." },
      { text: "readAsDataURL() no soporta archivos grandes ni pequeños", correct: false, feedback: "❌ Sí los lee, pero el string Base64 resultante puede ser muy largo." },
    ],
    explanation: "Base64 aumenta el tamaño en torno a un 33% frente a los datos binarios; para previsualizaciones de archivos grandes `URL.createObjectURL()` suele ser más ligero.",
  },
  {
    code: "const reader = new FileReader();\nreader.readAsDataURL(blob);",
    question: "¿Qué tipo de entrada acepta `readAsDataURL()`?",
    hint: "Acepta un objeto Blob o File.",
    options: [
      { text: "Un Blob o un File", correct: true, feedback: "✅ readAsDataURL() lee objetos Blob o File." },
      { text: "Solo un string con código HTML", correct: false, feedback: "❌ No recibe un string HTML; recibe un Blob o File." },
      { text: "Solo un objeto JSON", correct: false, feedback: "❌ Recibe Blob o File." },
      { text: "Un número", correct: false, feedback: "❌ Requiere un Blob o File." },
    ],
    explanation: "`FileReader.readAsDataURL(blob)` recibe un `Blob` o `File`.",
  },
  {
    code: "reader.onloadstart = () => console.log('Inicio');\nreader.onload = () => console.log('Listo');",
    question: "¿Qué evento indica que la lectura con `FileReader` finalizó correctamente?",
    hint: "load (y loadend cuando termina la operación, haya habido éxito o error).",
    options: [
      { text: "load", correct: true, feedback: "✅ El evento load se dispara cuando la lectura finaliza con éxito." },
      { text: "beforeunload", correct: false, feedback: "❌ beforeunload pertenece al cierre/descarga de la página." },
      { text: "keydown", correct: false, feedback: "❌ keydown es un evento de teclado." },
      { text: "scroll", correct: false, feedback: "❌ scroll es un evento de desplazamiento." },
    ],
    explanation: "`load` se dispara cuando `FileReader` completa la lectura sin error.",
  },
  {
    code: "const reader = new FileReader();\n// Si ocurre un error durante readAsDataURL:\nreader.onerror = () => console.error(reader.error);",
    question: "¿Qué propiedad expone detalles del error si `readAsDataURL()` falla?",
    hint: "reader.error.",
    options: [
      { text: "reader.error", correct: true, feedback: "✅ reader.error contiene el error (DOMException) si ocurre un fallo durante la lectura." },
      { text: "reader.statusCode", correct: false, feedback: "❌ statusCode no es una propiedad estándar de FileReader." },
      { text: "reader.mimeType", correct: false, feedback: "❌ No existe reader.mimeType en FileReader." },
      { text: "reader.encoding", correct: false, feedback: "❌ No existe reader.encoding en FileReader." },
    ],
    explanation: "Cuando falla una operación de `FileReader`, `reader.error` guarda la información del error.",
  },
  {
    code: "// Una data: URL típica comienza con el prefijo:\n// \"data:image/png;base64,iVBORw0KGgo...\"",
    question: "¿Qué dos partes principales suelen verse en el encabezado de una `data:` URL generada por `readAsDataURL()`?",
    hint: "El tipo MIME del recurso y el indicador ;base64 antes de los datos.",
    options: [
      { text: "El prefijo 'data:', el tipo MIME (por ejemplo image/png) y ';base64,' antes de los datos", correct: true, feedback: "✅ Una data: URL incluye el esquema data:, el tipo MIME y la marca base64 antes de los datos codificados." },
      { text: "Un protocolo ftp:// y un puerto de red", correct: false, feedback: "❌ No utiliza ftp:// ni puertos." },
      { text: "Un hash SHA-256 obligatorio al inicio", correct: false, feedback: "❌ No antepone un hash SHA-256." },
      { text: "El nombre de usuario del sistema operativo", correct: false, feedback: "❌ No incluye datos del sistema operativo." },
    ],
    explanation: "El formato general es `data:[<mediatype>][;base64],<data>`.",
  },
  {
    code: "const reader = new FileReader();\nreader.readAsDataURL(file);\nconsole.log(reader.readyState); // justo al llamar",
    question: "¿Qué valor toma `reader.readyState` inmediatamente después de invocar `readAsDataURL(file)`?",
    hint: "1 corresponde a LOADING.",
    options: [
      { text: "1 (LOADING)", correct: true, feedback: "✅ Al iniciarse la lectura, readyState pasa a 1 (LOADING)." },
      { text: "0 (EMPTY) siempre sin cambiar", correct: false, feedback: "❌ Al iniciar la lectura pasa a 1 (LOADING)." },
      { text: "2 (DONE) de forma síncrona", correct: false, feedback: "❌ 2 (DONE) ocurre cuando termina la lectura, no al iniciarla." },
      { text: "-1", correct: false, feedback: "❌ No existen estados negativos." },
    ],
    explanation: "`readyState` cambia a `1` (`LOADING`) mientras la lectura está en curso y pasa a `2` (`DONE`) al terminar.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás FileReader.readAsDataURL(): data: URL en Base64, asincronía, vistas previas y consideraciones de tamaño." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de asincronía o formato que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá leer muestras y archivos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: readAsDataURL() lee un Blob/File de forma asíncrona y expone una data: URL en Base64 en reader.result." };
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

function FileReaderReadAsDataURLChallenge() {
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
  readAsDataURL: {
    emoji: "🖼️",
    title: "FileReader.readAsDataURL()",
    desc: "lee un Blob o File y expone una data: URL en Base64 en reader.result",
    color: "#38bdf8",
    code: 'const reader = new FileReader();\nreader.onload = () => { img.src = reader.result; };\nreader.readAsDataURL(file);',
    role: "Centro de esta página: lee un Blob o File de forma asíncrona y produce una cadena data:... en Base64.",
    extremo: "DATA URL / BASE64",
    accion: "CODIFICA A DATA URL",
    retorno: "undefined (resultado en .result)",
    muta: "NO el archivo origen",
    costo: "Asíncrono + Base64",
  },
  dataUrl: {
    emoji: "🔗",
    title: "data: URL (Base64)",
    desc: "cadena que embebe el tipo MIME y el contenido codificado en Base64",
    color: "#4ade80",
    code: '// Ejemplo de estructura: data:image/png;base64,iVBORw0KGgo...',
    role: "Permite usar el contenido directamente donde se espera una URL de recurso (como src en <img>).",
    extremo: "FORMATO DE CADENA",
    accion: "EMBEBE CONTENIDO",
    retorno: "string ('data:...')",
    muta: "NO",
    costo: "~33% más grande que binario",
  },
  readAsText: {
    emoji: "📄",
    title: "readAsText()",
    desc: "lee un Blob o File como texto plano decodificado (UTF-8 por defecto)",
    color: "#fbbf24",
    code: 'reader.readAsText(file, "UTF-8"); // string de texto',
    role: "Alternativa de FileReader cuando necesitás el texto decodificado en vez de una data: URL en Base64.",
    extremo: "LECTURA DE TEXTO",
    accion: "DECODIFICA A STRING",
    retorno: "undefined (resultado en .result)",
    muta: "NO",
    costo: "Asíncrono",
  },
  objectUrl: {
    emoji: "⚡",
    title: "URL.createObjectURL()",
    desc: "crea una URL blob: apuntando al Blob/File sin codificar en Base64",
    color: "#c084fc",
    code: 'const url = URL.createObjectURL(file); // blob:...',
    role: "Alternativa útil para referencias temporales a archivos/blobs sin generar cadenas Base64 extensas.",
    extremo: "REFERENCIA BLOB",
    accion: "GENERA URL TEMPORAL",
    retorno: "string ('blob:...')",
    muta: "NO",
    costo: "Sin expansión Base64",
  },
};

function FileReaderReadAsDataURLConceptMap() {
  const [selected, setSelected] = useState("readAsDataURL");

  const positions = {
    readAsDataURL: { x: 330, y: 170 },
    dataUrl: { x: 40, y: 20 },
    readAsText: { x: 620, y: 20 },
    objectUrl: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "dataUrlConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-du", target: "dataUrl", sh: "l", th: "b", label: "produce en reader.result", color: "#4ade80", animated: true },
    { id: "e-rt", target: "readAsText", sh: "r", th: "b", label: "texto vs Base64", color: "#fbbf24" },
    { id: "e-ou", target: "objectUrl", sh: "b", th: "t", label: "alternativa de URL", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "readAsDataURL",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "readAsDataURL" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:filereader-readasdataurl") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:filereader-readasdataurl", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre FileReader.readAsDataURL() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function FileReaderReadAsDataURLPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🖼️</div>
        <div>
          <span className="push-hero-badge">📄 FileReader</span>
          <h1 className="push-hero-title">FileReader.readAsDataURL()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>FileReader.readAsDataURL()</code> es un método de <code>FileReader</code> que lee de forma asíncrona el contenido de un objeto <code>Blob</code> o <code>File</code> y, al completarse, expone el resultado como una <strong>URL de datos</strong> (<code>data:</code> URL codificada en <strong>Base64</strong>) en la propiedad <code>reader.result</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método de <code>FileReader</code> pensado para convertir un archivo o <code>Blob</code> en una cadena autocontenida con formato <code>data:&lt;mediatype&gt;;base64,&lt;datos&gt;</code>, útil cuando necesitás una URL de datos en memoria para mostrar vistas previas o serializar contenido como texto Base64.
        </p>
        <CodeBlock code={'const reader = new FileReader();\nreader.onload = () => {\n  console.log(reader.result); // "data:..."\n};\nreader.readAsDataURL(file);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Generar vistas previas inmediatas de imágenes seleccionadas por el usuario en un elemento <code>&lt;img&gt;</code>.</li>
          <li>Obtener una representación en Base64 dentro de una <code>data:</code> URL a partir de un <code>Blob</code> o <code>File</code>.</li>
          <li>Incrustar el contenido codificado de un archivo en una cadena de texto compatible con atributos o payloads que acepten <code>data:</code> URLs.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>reader.readAsDataURL(blob)</code>, el método devuelve <code>undefined</code>, establece <code>reader.readyState</code> en <code>1</code> (<code>LOADING</code>) y lee el <code>Blob</code> o <code>File</code> de manera asíncrona. Cuando finaliza la lectura, codifica los datos en Base64 formando una <code>data:</code> URL, asigna esa cadena a <code>reader.result</code>, actualiza <code>readyState</code> a <code>2</code> (<code>DONE</code>) y dispara <code>load</code> y <code>loadend</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>blob</code></p>
            <p className="param-note">
              Objeto <code>Blob</code> o <code>File</code> cuyo contenido se leerá y codificará como <code>data:</code> URL.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>undefined</code> (Data URL en <code>result</code>)</p>
            <p className="param-note">
              El método retorna <code>undefined</code>; la cadena <code>data:...</code> queda disponible en <code>reader.result</code> al completarse.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá con la muestra SVG, la muestra de texto o subí un archivo propio para inspeccionar la <code>data:</code> URL resultante.
        </p>
        <FileReaderReadAsDataURLSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <FileReaderReadAsDataURLExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de conversión a Data URL</h3>
        <FileReaderReadAsDataURLDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Previsualizar una imagen seleccionada en &lt;img&gt;</h4>
            <CodeBlock code={'function mostrarVistaPrevia(file, imgEl) {\n  const reader = new FileReader();\n  reader.onload = () => {\n    imgEl.src = String(reader.result);\n  };\n  reader.readAsDataURL(file);\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Manejar carga y error en un input de archivos</h4>
            <CodeBlock code={'const reader = new FileReader();\nreader.onload = () => console.log("Data URL:", reader.result);\nreader.onerror = () => console.error("Error:", reader.error);\nreader.readAsDataURL(file);'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: leer reader.result antes del evento load</h4>
            <CodeBlock code={'const reader = new FileReader();\nreader.readAsDataURL(file);\n// Incorrecto: acá reader.result aún suele ser null\n// console.log(reader.result);\n\nreader.onload = () => console.log(reader.result);'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Leer reader.result antes de que termine la lectura</strong>
              Como <code>readAsDataURL()</code> es asíncrono, <code>reader.result</code> solo tiene el valor final dentro de <code>onload</code> o <code>onloadend</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No considerar el tamaño extra de Base64 en archivos grandes</strong>
              La codificación Base64 aumenta el tamaño respecto a los bytes originales y produce cadenas muy extensas si el archivo es grande.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar undefined cuando no se seleccionó ningún archivo</strong>
              Asegurate de verificar que exista el <code>File</code> o <code>Blob</code> antes de llamar a <code>readAsDataURL()</code>.
            </div>
          </div>
        </div>

        <FileReaderReadAsDataURLChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Vista previa de imágenes o avatares:</strong> mostrar la imagen elegida por el usuario antes de enviarla al servidor.</li>
          <li><Briefcase size={14} /> <strong>Exportación o serialización como Data URL:</strong> obtener una cadena <code>data:...</code> a partir de un <code>Blob</code> o <code>File</code>.</li>
          <li><Briefcase size={14} /> <strong>Pruebas y demos interactivas en el cliente:</strong> cargar recursos locales en elementos compatibles con <code>data:</code> URLs.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <FileReaderReadAsDataURLConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>FileReader.readAsDataURL()</code> es como <strong>empacar un archivo físico dentro de una etiqueta de texto codificada en Base64</strong>: podés llevar esa cadena completa en un solo texto (<code>data:...</code>) y pegarla donde se acepte una URL de datos.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/FileReader/readAsDataURL" target="_blank" rel="noreferrer">
              FileReader.readAsDataURL()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/FileReader" target="_blank" rel="noreferrer">
              FileReader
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