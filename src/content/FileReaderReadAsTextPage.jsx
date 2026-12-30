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
import "./FileReaderReadAsTextPage.css";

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
function ReaderFlowNode({ data }) {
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

function ReaderConceptNode({ data }) {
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

const nodeTypes = { readerFlow: ReaderFlowNode, readerConcept: ReaderConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const SAMPLE_FILES = [
  {
    id: "notas",
    label: "notas.txt",
    mime: "text/plain;charset=utf-8",
    content: "Resumen de sesión:\n- Revisar esquema de base de datos\n- Probar flujo de lectura de archivos",
  },
  {
    id: "ventas",
    label: "ventas.csv",
    mime: "text/csv;charset=utf-8",
    content: "producto,cantidad,precio\nCuaderno,4,12.50\nMarcador,10,3.20",
  },
  {
    id: "config",
    label: "config.json",
    mime: "application/json;charset=utf-8",
    content: '{\n  "tema": "oscuro",\n  "codificacion": "UTF-8",\n  "activo": true\n}',
  },
];

function FileReaderReadAsTextSimulator() {
  const [sampleId, setSampleId] = useState("notas");
  const [customBlob, setCustomBlob] = useState(null);
  const [encoding, setEncoding] = useState("UTF-8");
  const [readyState, setReadyState] = useState(0); // 0=EMPTY, 1=LOADING, 2=DONE
  const [resultText, setResultText] = useState("");
  const [statusLog, setStatusLog] = useState(
    'Elegí una muestra o subí un archivo de texto y hacé clic en Llamar readAsText() para leerlo con FileReader.'
  );
  const fileInputRef = useRef(null);

  const selectedSample = SAMPLE_FILES.find((s) => s.id === sampleId) || SAMPLE_FILES[0];
  const fileName = customBlob ? customBlob.name : selectedSample.label;

  const buildBlob = () => {
    if (customBlob) return customBlob;
    return new Blob([selectedSample.content], { type: selectedSample.mime });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomBlob(file);
    setReadyState(0);
    setResultText("");
    setStatusLog(`Archivo seleccionado: ${file.name} (${file.size} bytes). Listo para leer con readAsText().`);
  };

  const runReadAsText = () => {
    const blob = buildBlob();
    const reader = new FileReader();
    setReadyState(1);
    setStatusLog(`Leyendo "${fileName}" con codificación "${encoding}" (readyState = 1 LOADING)...`);

    reader.onload = () => {
      setReadyState(2);
      setResultText(typeof reader.result === "string" ? reader.result : "");
      setStatusLog(`Lectura completada (readyState = 2 DONE). El contenido está disponible en reader.result como string.`);
    };

    reader.onerror = () => {
      setReadyState(reader.readyState);
      setStatusLog(`Error al leer "${fileName}": ${reader.error?.message || "falló la lectura"}.`);
    };

    reader.readAsText(blob, encoding);
  };

  const resetSim = () => {
    setCustomBlob(null);
    setReadyState(0);
    setResultText("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setStatusLog("Simulador restablecido.");
  };

  const stateLabel = readyState === 1 ? "LOADING" : readyState === 2 ? "DONE" : "EMPTY";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {SAMPLE_FILES.map((s) => (
            <button
              key={s.id}
              className={`fe-pill-btn ${!customBlob && sampleId === s.id ? "active" : ""}`}
              onClick={() => {
                setCustomBlob(null);
                setSampleId(s.id);
                setReadyState(0);
                setResultText("");
                setStatusLog(`Muestra "${s.label}" seleccionada.`);
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>reader.readAsText(blob, &quot;{encoding}&quot;)</code>
          </div>

          <div className="fr-eval-card">
            <div className="fr-value-display">
              <span className="fr-value-raw">origen: {fileName}</span>
              <span className="fr-value-type">
                codificación: {encoding} · tipo de reader.result: string
              </span>
            </div>
            <div
              className={`state-value state-badge ${
                readyState === 1 ? "fr-loading" : readyState === 2 ? "fr-done" : ""
              }`}
            >
              {stateLabel}
            </div>
          </div>

          <div className="fr-checks-row">
            <div className="fr-check-pill info">
              <span className="fr-check-label">1. Entrada</span>
              <span className="fr-check-val">Blob / File</span>
            </div>
            <div className="fr-check-pill warn">
              <span className="fr-check-label">2. Codificación</span>
              <span className="fr-check-val">{encoding}</span>
            </div>
            <div className={`fr-check-pill ${readyState === 2 ? "pass" : "info"}`}>
              <span className="fr-check-label">3. Salida</span>
              <span className="fr-check-val">reader.result</span>
            </div>
          </div>

          <div className="fr-controls-bar">
            <label className="muted" htmlFor="fr-encoding"><code>encoding</code>:</label>
            <select
              id="fr-encoding"
              className="fr-select"
              value={encoding}
              onChange={(e) => setEncoding(e.target.value)}
            >
              <option value="UTF-8">UTF-8</option>
              <option value="ISO-8859-1">ISO-8859-1</option>
              <option value="windows-1252">windows-1252</option>
            </select>

            <button className="sim-btn-primary" onClick={runReadAsText}>
              <Play size={14} /> Llamar readAsText()
            </button>
            <button className="sim-btn-ghost" onClick={() => fileInputRef.current?.click()}>
              Subir archivo…
            </button>
            <button className="sim-btn-ghost" onClick={resetSim}>
              <RotateCcw size={14} /> Reset
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.json,.md,.log,text/*"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
          </div>

          <div className="fr-preview-box">
            {resultText ? resultText : `// ${statusLog}`}
          </div>
        </div>

        <div className={`pop-return ${readyState === 2 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno y resultado</div>
          <div className="pop-return-value">
            {readyState === 2 ? `string (${resultText.length} caracteres)` : "undefined (método) / string (en onload)"}
          </div>
          <div className="pop-return-type">
            <code>readAsText()</code> devuelve <code>undefined</code>; el texto leído queda en <code>reader.result</code> cuando se dispara <code>load</code> / <code>loadend</code>.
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
              readyState === 1 ? "fr-loading" : readyState === 2 ? "fr-done" : ""
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 13 }}
          >
            {readyState} ({stateLabel})
          </motion.span>
          <span className="state-desc">Estado de FileReader.</span>
        </div>
        <div className="state-card">
          <span className="state-label">encoding</span>
          <span className="state-value" style={{ fontSize: 12 }}>{encoding}</span>
          <span className="state-desc">Codificación solicitada.</span>
        </div>
        <div className="state-card">
          <span className="state-label">caracteres</span>
          <span className="state-value">{resultText.length}</span>
          <span className="state-desc">Longitud del texto leído.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <span className="state-value" style={{ fontSize: 12 }}>reader.result</span>
          <span className="state-desc">Cadena de texto final.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · instanciar FileReader y registrar eventos", line: "const reader = new FileReader(); // escuchamos onload / onerror" },
  { tag: "paso 2 · invocar readAsText(blob, encoding)", line: "reader.readAsText(fileOrBlob, 'UTF-8'); // inicia lectura asíncrona" },
  { tag: "paso 3 · decodificar bytes a cadena de texto", line: "// el navegador lee el Blob/File y decodifica según encoding (UTF-8 por defecto)" },
  { tag: "paso 4 · consumir texto desde reader.result", line: "reader.onload = () => { console.log(reader.result); }; // string listo" },
];

function FileReaderReadAsTextExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["f1", "f2", "f3", "f4"];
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
      id: "f1", type: "readerFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PREPARAR", title: "Crear FileReader y handlers", desc: "Define onload / onerror antes de iniciar", color: "#38bdf8", state: stateOf("f1") },
    },
    {
      id: "f2", type: "readerFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INICIAR", title: "reader.readAsText(blob, enc)", desc: "Comienza la lectura asíncrona (readyState = 1)", color: "#fbbf24", state: stateOf("f2") },
    },
    {
      id: "f3", type: "readerFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · DECODIFICAR", title: "Convertir bytes a texto", desc: "Aplica la codificación (UTF-8 por defecto)", color: "#c084fc", state: stateOf("f3") },
    },
    {
      id: "f4", type: "readerFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · COMPLETAR", title: "Leer reader.result en load", desc: "readyState = 2 y resultado disponible como string", color: "#4ade80", state: stateOf("f4") },
    },
  ];

  const edges = [
    ["f1", "f2", "handlers listos"],
    ["f2", "f3", "lectura en curso"],
    ["f3", "f4", "texto decodificado"],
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
          <div className="exec-code-header">🖥️ Lógica asíncrona de FileReader.readAsText()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de lectura con readAsText()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · expone el contenido como string en reader.result"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE LECTURA DE ARCHIVO A TEXTO
   ══════════════════════════════════════════════ */
function FileReaderReadAsTextDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo…" : "Simular readAsText(file)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 BLOB / FILE</span>
            <span className="mut-side-title">datos binarios / archivo</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>archivo.txt (Blob/File)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">readAsText()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📝 STRING LISTO" : "⏳ DECODIFICANDO"}
            </span>
            <span className="mut-side-title">reader.result</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resultado</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "Cadena de texto (string)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular readAsText(file) para ver la transformación de Blob/File a texto."}
        {phase === "running" && "⚙️ Leyendo el Blob/File y decodificando caracteres…"}
        {phase === "done" && "✅ Lectura finalizada: reader.result contiene el texto decodificado."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const reader = new FileReader();\nreader.readAsText(blob);",
    question: "¿Qué tipo de objeto acepta `FileReader.readAsText()` como primer argumento?",
    hint: "Acepta un Blob o un File (que hereda de Blob).",
    options: [
      { text: "Un Blob o un File", correct: true, feedback: "✅ readAsText() recibe un objeto Blob o File." },
      { text: "Únicamente una URL de red (https://...)", correct: false, feedback: "❌ Para descargar recursos por URL se usa fetch(), no FileReader." },
      { text: "Un elemento <input> completo", correct: false, feedback: "❌ Se pasa un File/Blob (por ejemplo input.files[0]), no el elemento <input>." },
      { text: "Un número entero", correct: false, feedback: "❌ Requiere un Blob o File." },
    ],
    explanation: "`FileReader.readAsText(blob, encoding)` lee un `Blob` o `File`.",
  },
  {
    code: "const reader = new FileReader();\nconst ret = reader.readAsText(blob);\nconsole.log(ret);",
    question: "⚠️ Caso trampa: ¿qué devuelve directamente la llamada a `reader.readAsText(blob)`?",
    hint: "Es un método asíncrono basado en eventos; no devuelve el texto directamente en el retorno.",
    options: [
      { text: "undefined (el texto se obtiene en reader.result al completarse la lectura)", correct: true, feedback: "✅ readAsText() devuelve undefined; el texto leído queda en reader.result cuando se dispara load/loadend." },
      { text: "El contenido de texto del archivo de forma síncrona", correct: false, feedback: "❌ La lectura es asíncrona; no retorna el string directamente en la llamada." },
      { text: "Una Promise resuelta con el texto", correct: false, feedback: "❌ FileReader usa eventos/propiedades como onload y reader.result (para Promises existe blob.text())." },
      { text: "Un booleano true", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "`readAsText()` retorna `undefined`; el contenido decodificado aparece en `reader.result` al dispararse `load`.",
  },
  {
    code: "const reader = new FileReader();\nreader.readAsText(blob);\nconsole.log(reader.result); // inmediatamente en la línea siguiente",
    question: "⚠️ Caso trampa: ¿qué suele valer `reader.result` justo en la línea siguiente a `readAsText(blob)`?",
    hint: "La lectura comienza de forma asíncrona, por lo que aún no terminó.",
    options: [
      { text: "null (porque la lectura asíncrona aún no ha terminado)", correct: true, feedback: "✅ Justo al iniciar la lectura, reader.result es null hasta que finaliza la operación." },
      { text: "El texto completo del archivo ya listo", correct: false, feedback: "❌ Al ser asíncrona, la lectura no termina de inmediato en la línea siguiente." },
      { text: "El tamaño en bytes del archivo", correct: false, feedback: "❌ No devuelve el tamaño en bytes." },
      { text: "El nombre del archivo", correct: false, feedback: "❌ El nombre pertenece a file.name, no a reader.result." },
    ],
    explanation: "Consultá `reader.result` dentro de `onload` o `onloadend`, no inmediatamente tras llamar a `readAsText()`.",
  },
  {
    code: "// Si se omite el segundo parámetro encoding:\nreader.readAsText(file);",
    question: "¿Qué codificación de caracteres utiliza `readAsText()` por defecto si no se especifica?",
    hint: "Por defecto usa UTF-8.",
    options: [
      { text: "UTF-8", correct: true, feedback: "✅ Si no se pasa encoding, readAsText() utiliza 'utf-8' por defecto." },
      { text: "ASCII de 7 bits", correct: false, feedback: "❌ La codificación por defecto es UTF-8." },
      { text: "UTF-32 Big Endian", correct: false, feedback: "❌ Es UTF-8." },
      { text: "Base64", correct: false, feedback: "❌ Base64 no es una codificación de texto; para Data URLs existe readAsDataURL()." },
    ],
    explanation: "Si omitís `encoding`, `readAsText()` decodifica el contenido como `UTF-8`.",
  },
  {
    code: 'reader.readAsText(legacyFile, "ISO-8859-1");',
    question: "¿Para qué sirve el segundo parámetro opcional `encoding` en `readAsText(blob, encoding)`?",
    hint: "Indica el juego de caracteres con el que debe interpretarse el texto.",
    options: [
      { text: "Especificar la codificación de caracteres (por ejemplo 'UTF-8' o 'ISO-8859-1') al decodificar", correct: true, feedback: "✅ El segundo parámetro indica la codificación de texto a usar durante la lectura." },
      { text: "Comprimir el archivo en formato ZIP", correct: false, feedback: "❌ No comprime archivos." },
      { text: "Limitar el número de líneas del archivo", correct: false, feedback: "❌ No limita cantidad de líneas." },
      { text: "Cambiar el nombre del archivo en el disco", correct: false, feedback: "❌ No modifica archivos en el sistema de archivos." },
    ],
    explanation: "`encoding` define qué codificación usar para decodificar los bytes del `Blob`/`File` en una cadena de texto.",
  },
  {
    code: "reader.onload = (event) => {\n  const texto = event.target.result;\n  console.log(typeof texto);\n};",
    question: "¿Qué tipo de dato tiene `reader.result` cuando `readAsText()` finaliza con éxito?",
    hint: "Al leer como texto, el resultado es una cadena de caracteres.",
    options: [
      { text: '"string"', correct: true, feedback: '✅ readAsText() produce un string en reader.result al completar la lectura.' },
      { text: '"ArrayBuffer"', correct: false, feedback: "❌ ArrayBuffer corresponde a readAsArrayBuffer()." },
      { text: '"Blob"', correct: false, feedback: "❌ No devuelve otro Blob." },
      { text: '"number"', correct: false, feedback: "❌ Devuelve una cadena de texto." },
    ],
    explanation: "Cuando `readAsText()` completa la lectura, `reader.result` es un `string`.",
  },
  {
    code: "const reader = new FileReader();\nconsole.log(reader.readyState);",
    question: "¿Qué valor tiene `reader.readyState` en una instancia recién creada de `FileReader` antes de iniciar una lectura?",
    hint: "0 representa EMPTY.",
    options: [
      { text: "0 (EMPTY: no se ha cargado ningún dato todavía)", correct: true, feedback: "✅ Al crearse, readyState vale 0 (EMPTY)." },
      { text: "1 (LOADING)", correct: false, feedback: "❌ 1 indica que hay una lectura en progreso." },
      { text: "2 (DONE)", correct: false, feedback: "❌ 2 indica que la lectura terminó." },
      { text: "3", correct: false, feedback: "❌ Los estados estándar de FileReader son 0, 1 y 2." },
    ],
    explanation: "`FileReader.readyState` empieza en `0` (`EMPTY`), pasa a `1` (`LOADING`) al leer y llega a `2` (`DONE`) al terminar.",
  },
  {
    code: "const input = document.querySelector('input[type=\"file\"]');\nconst file = input.files[0];\n// Verificamos que file exista antes de llamar a readAsText(file)",
    question: "¿Por qué conviene verificar que `file` exista antes de llamar a `reader.readAsText(file)`?",
    hint: "Si el usuario cancela o no eligió archivo, input.files[0] puede ser undefined.",
    options: [
      { text: "Porque si no hay archivo seleccionado, input.files[0] es undefined y readAsText(undefined) lanzará un TypeError", correct: true, feedback: "✅ Pasar un valor que no es Blob/File (como undefined) a readAsText() arroja un TypeError." },
      { text: "Porque input.files es un objeto normal sin índices", correct: false, feedback: "❌ FileList es indexable numéricamente (input.files[0]), pero puede estar vacío." },
      { text: "Porque readAsText() solo funciona con imágenes", correct: false, feedback: "❌ readAsText() lee texto desde cualquier Blob/File." },
      { text: "Porque no se puede leer archivos locales", correct: false, feedback: "❌ Sí se puede leer el File seleccionado por el usuario." },
    ],
    explanation: "Comprobá que exista el `File`/`Blob` antes de llamar a `readAsText()` para evitar un `TypeError`.",
  },
  {
    code: "reader.onload = () => {\n  const datos = JSON.parse(reader.result);\n};",
    question: "¿Para qué se combina frecuentemente `FileReader.readAsText()` con `JSON.parse()`?",
    hint: "Al leer un archivo .json como texto se obtiene un string que luego podés parsear a objeto.",
    options: [
      { text: "Para convertir la cadena de texto leída desde un archivo JSON en un objeto o arreglo JavaScript", correct: true, feedback: "✅ readAsText() entrega el string JSON y JSON.parse() lo transforma en estructura de datos JS." },
      { text: "Para comprimir el archivo JSON en binario", correct: false, feedback: "❌ JSON.parse() analiza texto JSON, no comprime archivos." },
      { text: "Para descargar el archivo automáticamente", correct: false, feedback: "❌ No descarga archivos." },
      { text: "Para validar CSS", correct: false, feedback: "❌ JSON.parse() es para sintaxis JSON." },
    ],
    explanation: "Leer un `.json` con `readAsText()` da un `string` que podés parsear de forma segura dentro de `try { JSON.parse(reader.result) } catch ...`.",
  },
  {
    code: 'reader.onerror = () => {\n  console.error("Fallo de lectura:", reader.error);\n};',
    question: "¿Qué evento permite capturar un fallo durante la lectura de un `FileReader`?",
    hint: "El evento error / manejador onerror.",
    options: [
      { text: "El evento error (onerror)", correct: true, feedback: "✅ El evento error / onerror se dispara cuando ocurre un fallo al leer el archivo o Blob." },
      { text: "El evento load", correct: false, feedback: "❌ load se dispara cuando la lectura termina con éxito." },
      { text: "El evento resize", correct: false, feedback: "❌ resize pertenece al cambio de tamaño de ventana/elemento." },
      { text: "El evento submit", correct: false, feedback: "❌ submit pertenece al envío de formularios." },
    ],
    explanation: "Registrar `onerror` (o `addEventListener('error', ...)`) permite reaccionar ante errores de lectura.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás FileReader.readAsText(): Blob/File, codificación, reader.result, readyState y manejo de errores." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de asincronía o estados que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá leer distintas muestras en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: readAsText() lee un Blob/File de forma asíncrona y expone el string en reader.result al cargar." };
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

function FileReaderReadAsTextChallenge() {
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
  readAsText: {
    emoji: "📄",
    title: "FileReader.readAsText()",
    desc: "lee un Blob o File como cadena de texto con la codificación indicada",
    color: "#38bdf8",
    code: 'const reader = new FileReader();\nreader.onload = () => console.log(reader.result);\nreader.readAsText(file, "UTF-8");',
    role: "Centro de esta página: inicia una lectura asíncrona de un Blob o File y decodifica su contenido a string.",
    extremo: "LECTURA DE TEXTO",
    accion: "DECODIFICA A STRING",
    retorno: "undefined (resultado en .result)",
    muta: "NO el archivo origen",
    costo: "Asíncrono (basado en eventos)",
  },
  result: {
    emoji: "📝",
    title: "reader.result",
    desc: "contiene la cadena de texto resultante una vez completada la lectura",
    color: "#4ade80",
    code: 'reader.onload = () => {\n  const text = reader.result; // string\n};',
    role: "Almacena el resultado de la operación tras finalizar; vale null antes de completarse o si falló.",
    extremo: "SALIDA DE LECTURA",
    accion: "EXPONE EL CONTENIDO",
    retorno: "string | ArrayBuffer | null",
    muta: "NO",
    costo: "O(1) al leer propiedad",
  },
  onload: {
    emoji: "⚡",
    title: "onload / onerror",
    desc: "manejadores de eventos para reaccionar al éxito o fallo de lectura",
    color: "#fbbf24",
    code: 'reader.onload = () => { /* éxito */ };\nreader.onerror = () => { /* error */ };',
    role: "Permiten consumir reader.result cuando la lectura termina o manejar errores sin bloquear la UI.",
    extremo: "FLUJO ASÍNCRONO",
    accion: "NOTIFICA FIN O ERROR",
    retorno: "Evento de FileReader",
    muta: "NO",
    costo: "Basado en eventos",
  },
  blobFile: {
    emoji: "📦",
    title: "Blob y File",
    desc: "objetos que representan datos crudos o archivos seleccionados",
    color: "#c084fc",
    code: 'const file = input.files[0]; // File hereda de Blob',
    role: "Fuente de entrada de readAsText(): File extiende a Blob agregando metadatos como name y lastModified.",
    extremo: "FUENTE DE DATOS",
    accion: "PROVEE CONTENIDO A LEER",
    retorno: "Blob / File",
    muta: "NO",
    costo: "Inmutable en lectura",
  },
};

function FileReaderReadAsTextConceptMap() {
  const [selected, setSelected] = useState("readAsText");

  const positions = {
    readAsText: { x: 330, y: 170 },
    result: { x: 40, y: 20 },
    onload: { x: 620, y: 20 },
    blobFile: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "readerConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-res", target: "result", sh: "l", th: "b", label: "puebla al terminar", color: "#4ade80", animated: true },
    { id: "e-ev", target: "onload", sh: "r", th: "b", label: "dispara al completar", color: "#fbbf24" },
    { id: "e-bf", target: "blobFile", sh: "b", th: "t", label: "lee desde Blob/File", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "readAsText",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "readAsText" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:filereader-readastext") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:filereader-readastext", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre FileReader.readAsText() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function FileReaderReadAsTextPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📄</div>
        <div>
          <span className="push-hero-badge">📄 FileReader</span>
          <h1 className="push-hero-title">FileReader.readAsText()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>FileReader.readAsText()</code> es un método de <code>FileReader</code> que inicia de forma asíncrona la lectura del contenido de un objeto <code>Blob</code> o <code>File</code> como una <strong>cadena de texto</strong> (<code>string</code>), aplicando la codificación indicada (por defecto <code>UTF-8</code>) y colocando el resultado en <code>reader.result</code> cuando finaliza la operación.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la vía estándar basada en <code>FileReader</code> para inspeccionar o procesar en el cliente el contenido textual de archivos subidos o generados en memoria (como <code>.txt</code>, <code>.csv</code>, <code>.json</code> o <code>.md</code>) sin bloquear el hilo principal.
        </p>
        <CodeBlock code={'const reader = new FileReader();\nreader.onload = () => {\n  console.log(reader.result);\n};\nreader.readAsText(file, "UTF-8");'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar en pantalla el contenido de archivos de texto o notas cargadas por el usuario.</li>
          <li>Importar o previsualizar datos de archivos CSV, JSON o configuraciones locales en el navegador.</li>
          <li>Decodificar texto con una codificación específica (como <code>UTF-8</code> o <code>ISO-8859-1</code>) antes de procesarlo.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>reader.readAsText(blob, encoding)</code>, el método devuelve <code>undefined</code>, cambia <code>reader.readyState</code> a <code>1</code> (<code>LOADING</code>) y lee el <code>Blob</code> o <code>File</code> de forma asíncrona. Una vez decodificado el texto según <code>encoding</code> (<code>UTF-8</code> por defecto), asigna la cadena a <code>reader.result</code>, pasa <code>readyState</code> a <code>2</code> (<code>DONE</code>) y dispara los eventos <code>load</code> y <code>loadend</code> (o <code>error</code> si ocurre un fallo).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>blob, encoding</code></p>
            <p className="param-note">
              <code>blob</code>: objeto <code>Blob</code> o <code>File</code> a leer. <code>encoding</code> (opcional): codificación de texto (por defecto <code>&quot;UTF-8&quot;</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>undefined</code> (texto en <code>result</code>)</p>
            <p className="param-note">
              El método devuelve <code>undefined</code>; el <code>string</code> decodificado se obtiene en <code>reader.result</code> dentro de <code>onload</code> / <code>onloadend</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá leer muestras de texto, CSV o JSON (o subí un archivo propio) y observá el cambio de <code>readyState</code> y <code>reader.result</code>.
        </p>
        <FileReaderReadAsTextSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <FileReaderReadAsTextExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de lectura de archivo a texto</h3>
        <FileReaderReadAsTextDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Leer un archivo seleccionado en un &lt;input type=&quot;file&quot;&gt;</h4>
            <CodeBlock code={'input.addEventListener("change", () => {\n  const file = input.files?.[0];\n  if (!file) return;\n\n  const reader = new FileReader();\n  reader.onload = () => {\n    console.log("Contenido:", reader.result);\n  };\n  reader.readAsText(file, "UTF-8");\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Leer y parsear un archivo JSON de forma segura</h4>
            <CodeBlock code={'const reader = new FileReader();\nreader.onload = () => {\n  try {\n    const data = JSON.parse(String(reader.result));\n    console.log("JSON parseado:", data);\n  } catch (err) {\n    console.error("JSON inválido:", err);\n  }\n};\nreader.readAsText(jsonFile);'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: leer reader.result antes de que termine la carga</h4>
            <CodeBlock code={'const reader = new FileReader();\nreader.readAsText(file);\n// Incorrecto: acá reader.result aún suele ser null\n// console.log(reader.result);\n\n// Correcto: dentro de onload\nreader.onload = () => console.log(reader.result);'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Acceder a reader.result de forma síncrona</strong>
              <code>readAsText()</code> es asíncrono: debés leer <code>reader.result</code> dentro de <code>onload</code> o <code>onloadend</code>, no justo después de llamarlo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No validar si existe el archivo seleccionado</strong>
              Si <code>input.files[0]</code> es <code>undefined</code>, pasarlo a <code>readAsText()</code> provocará un <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que JSON.parse() siempre tendrá éxito</strong>
              Si el archivo de texto no contiene JSON válido, <code>JSON.parse(reader.result)</code> lanzará una excepción si no la capturás con <code>try / catch</code>.
            </div>
          </div>
        </div>

        <FileReaderReadAsTextChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Visor de archivos de texto o código:</strong> mostrar el contenido de documentos cargados por el usuario antes de enviarlos.</li>
          <li><Briefcase size={14} /> <strong>Importación de CSV o JSON:</strong> leer filas o estructuras locales para cargarlas en una tabla o estado de la app.</li>
          <li><Briefcase size={14} /> <strong>Validación previa de archivos:</strong> revisar el contenido textual en el cliente antes de procesarlo o guardarlo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <FileReaderReadAsTextConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>FileReader.readAsText()</code> es como <strong>entregarle un paquete sellado (el <code>Blob</code> o <code>File</code>) a un traductor con una clave de idioma (<code>encoding</code>)</strong>: él lo abre en segundo plano, lo convierte en texto legible y, cuando termina, te avisa (<code>onload</code>) para que leas el texto ya listo en su libreta (<code>reader.result</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/API/FileReader/readAsText" target="_blank" rel="noreferrer">
              FileReader.readAsText()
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