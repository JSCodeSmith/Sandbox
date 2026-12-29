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
import "./StringMatchPage.css";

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
function MatchFlowNode({ data }) {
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

function MatchConceptNode({ data }) {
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

const nodeTypes = { matchFlow: MatchFlowNode, matchConcept: MatchConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "Caja_01_Total_120_Caja_02_Total_85";

function parsePatternInput(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") && trimmed.lastIndexOf("/") > 0) {
    const lastSlash = trimmed.lastIndexOf("/");
    const body = trimmed.slice(1, lastSlash);
    const flags = trimmed.slice(lastSlash + 1);
    return { kind: "regex", pattern: body, flags, re: new RegExp(body, flags) };
  }
  return { kind: "string-coerced", pattern: raw, flags: "", re: new RegExp(raw) };
}

function computeMatch(source, patternInput) {
  try {
    const parsed = parsePatternInput(patternInput);
    const isGlobal = parsed.flags.includes("g");
    const res = source.match(parsed.re);
    const matchedIndices = new Set();

    if (!res) {
      return {
        ok: true,
        isGlobal,
        result: null,
        displayValue: "null",
        count: 0,
        matchedIndices,
        reason: `No hubo coincidencias para ${parsed.kind === "regex" ? `/${parsed.pattern}/${parsed.flags}` : `"${parsed.pattern}"`} → retorna null.`,
      };
    }

    if (isGlobal) {
      const scanFlags = parsed.flags.includes("y") ? parsed.flags : `${parsed.flags}y`;
      const scanner = new RegExp(parsed.pattern, scanFlags);
      let cursor = 0;
      while (cursor <= source.length) {
        scanner.lastIndex = cursor;
        const m = scanner.exec(source);
        if (m) {
          const len = Math.max(m[0].length, 1);
          for (let i = 0; i < m[0].length; i++) {
            if (m.index + i < source.length) matchedIndices.add(m.index + i);
          }
          cursor = m.index + len;
        } else {
          cursor++;
        }
      }
      return {
        ok: true,
        isGlobal: true,
        result: res,
        displayValue: JSON.stringify(res),
        count: res.length,
        matchedIndices,
        reason: `Flag /g activo: devuelve Array con ${res.length} coincidencia(s) [${res.join(", ")}] (sin index ni groups).`,
      };
    }

    const startIdx = res.index ?? 0;
    const fullMatch = res[0] ?? "";
    for (let i = 0; i < fullMatch.length; i++) {
      if (startIdx + i < source.length) matchedIndices.add(startIdx + i);
    }
    const groupsInfo = res.length > 1 ? ` · grupos: [${res.slice(1).map((g) => JSON.stringify(g)).join(", ")}]` : "";

    return {
      ok: true,
      isGlobal: false,
      result: res,
      displayValue: `[${res.map((x) => JSON.stringify(x)).join(", ")}] (index: ${startIdx})`,
      count: res.length,
      matchedIndices,
      reason: `Sin flag /g: devuelve Array con match completo "${fullMatch}" en index = ${startIdx}${groupsInfo}.`,
    };
  } catch (err) {
    return {
      ok: false,
      isGlobal: false,
      result: null,
      displayValue: "SyntaxError",
      count: 0,
      matchedIndices: new Set(),
      reason: `Expresión regular inválida: ${err.message}`,
    };
  }
}

function MatchSimulator() {
  const [patternInput, setPatternInput] = useState("/\\d+/g");

  const evalState = computeMatch(SOURCE_STR, patternInput);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${patternInput === "/\\d+/g" ? "active" : ""}`}
            onClick={() => setPatternInput("/\\d+/g")}
          >
            match(/\d+/g) → 4 matches
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "/Caja_(\\d+)/" ? "active" : ""}`}
            onClick={() => setPatternInput("/Caja_(\\d+)/")}
          >
            match(/Caja_(\d+)/) → 1 match + grupo
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "/Total_\\d+/g" ? "active" : ""}`}
            onClick={() => setPatternInput("/Total_\\d+/g")}
          >
            match(/Total_\d+/g) → 2 matches
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "/ANULADO/g" ? "active" : ""}`}
            onClick={() => setPatternInput("/ANULADO/g")}
          >
            match(/ANULADO/g) → null
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · Modo: <code>{evalState.isGlobal ? "Global (/g)" : "Primer match (sin /g)"}</code>
          </div>

          <div className="mt-chars-row">
            {SOURCE_STR.split("").map((ch, idx) => {
              const isMatched = evalState.matchedIndices.has(idx);
              return (
                <div
                  key={idx}
                  className={`mt-char-cell ${isMatched ? "matched" : ""}`}
                >
                  <span className="mt-char-idx">{idx}</span>
                  <span className="mt-char-val">{ch}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-controls-bar">
            <label className="muted" htmlFor="mt-pattern"><code>regexp</code> (ej. <code>/\d+/g</code> o texto):</label>
            <input
              id="mt-pattern"
              type="text"
              className="mt-text-input"
              value={patternInput}
              onChange={(e) => setPatternInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.ok && evalState.result !== null ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor retornado por match()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.displayValue.length > 26 ? 16 : undefined }}>
            {evalState.displayValue}
          </div>
          <div className="pop-return-type">
            Retorna un <code>Array</code> de coincidencias o <code>null</code> si no hay match; nunca muta el string.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setPatternInput("/\\d+/g")}>
            <RotateCcw size={14} /> Restablecer (/\d+/g)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">tipo de retorno</span>
          <motion.span key={String(evalState.result !== null)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {!evalState.ok ? "Error" : evalState.result === null ? "null" : "Array"}
          </motion.span>
          <span className="state-desc"><code>Array</code> si coincide; <code>null</code> si no hay match.</span>
        </div>
        <div className="state-card">
          <span className="state-label">elementos en array</span>
          <span className="state-value">{evalState.count}</span>
          <span className="state-desc">Con <code>/g</code>: matches; sin <code>/g</code>: match + grupos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">flag global (/g)</span>
          <span className="state-value">{evalState.isGlobal ? "Activo" : "Inactivo"}</span>
          <span className="state-desc">Cambia la forma del arreglo retornado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.ok && evalState.result !== null ? "mt-found" : "mt-null"}`}>
            {evalState.ok && evalState.result !== null ? "🟡 CON COINCIDENCIAS" : "🔴 NULL / SIN MATCH"}
          </span>
          <span className="state-desc">Evalúa mediante <code>Symbol.match</code>.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · normalizar regexp", line: "// Si regexp no tiene [Symbol.match], se convierte con new RegExp(regexp)" },
  { tag: "paso 2 · delegar a Symbol.match", line: "const rx = regexp?.[Symbol.match] ? regexp : new RegExp(regexp);" },
  { tag: "paso 3 · evaluar flag global (/g)", line: "// Con /g: todos los matches (sin index). Sin /g: primer match + grupos + index" },
  { tag: "paso 4 · retornar Array o null", line: "return rx[Symbol.match](str); // RegExpMatchArray o null" },
];

function MatchExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["m1", "m2", "m3", "m4"];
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
      id: "m1", type: "matchFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ENTRADA DE PATRÓN", title: "Recibir regexp / valor", desc: "Si no es RegExp, usa new RegExp()", color: "#fbbf24", state: stateOf("m1") },
    },
    {
      id: "m2", type: "matchFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PROTOCOLO ES6+", title: "Invocar [Symbol.match]", desc: "Delega la coincidencia al objeto", color: "#38bdf8", state: stateOf("m2") },
    },
    {
      id: "m3", type: "matchFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RAMIFICACIÓN POR /g", title: "Global vs primer match", desc: "/g retorna lista; sin /g retorna grupos", color: "#c084fc", state: stateOf("m3") },
    },
    {
      id: "m4", type: "matchFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return Array | null", desc: "Nunca modifica el string", color: "#4ade80", state: stateOf("m4") },
    },
  ];

  const edges = [
    ["m1", "m2", "patrón listo"],
    ["m2", "m3", "ejecuta regex"],
    ["m3", "m4", "Array o null"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#fbbf24" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.match()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se evalúa match()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · match() retorna un Array o null sin mutar el string"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function MatchMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "item_10_y_item_25";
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
          <Play size={14} /> {phase === "running" ? "Buscando…" : "Ejecutar str.match(/\\d+/g)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 STRING INMUTABLE</span>
            <span className="mut-side-title">cadena original</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{`"${original}"`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">match()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📦 NUEVO ARRAY" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">coincidencias halladas</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '["10", "25"]' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar str.match(/\\d+/g) para ver el arreglo retornado."}
        {phase === "running" && "⚙️ Extrayendo coincidencias…"}
        {phase === "done" && "✅ El string original sigue intacto y match(/\\d+/g) devolvió un nuevo Array [\"10\", \"25\"]."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("orden #105 y #208".match(/#\\d+/g));',
    question: "¿Qué devuelve `\"orden #105 y #208\".match(/#\\d+/g)`?",
    hint: "El flag /g busca todas las coincidencias del patrón en la cadena.",
    options: [
      { text: '["#105", "#208"]', correct: true, feedback: "✅ Con /g devuelve un arreglo con todas las coincidencias encontradas." },
      { text: '"#105"', correct: false, feedback: "❌ Con /g devuelve un Array de coincidencias, no un solo string." },
      { text: "2", correct: false, feedback: "❌ Devuelve el arreglo de matches, no la cantidad." },
      { text: "null", correct: false, feedback: "❌ Sí existen dos coincidencias." },
    ],
    explanation: "Con el flag `g`, `match()` retorna un `Array` con todas las coincidencias (sin propiedades como `index` o `groups`).",
  },
  {
    code: 'console.log("sin números aquí".match(/\\d+/g));',
    question: "¿Qué devuelve `\"sin números aquí\".match(/\\d+/g)` cuando no hay coincidencias?",
    hint: "Cuando no hay coincidencias, match() devuelve null (incluso con /g).",
    options: [
      { text: "null", correct: true, feedback: "✅ Sin coincidencias, match() retorna null." },
      { text: "[]", correct: false, feedback: "❌ A diferencia de matchAll(), match() devuelve null (no un array vacío) cuando no coincide." },
      { text: "-1", correct: false, feedback: "❌ indexOf()/search() devuelven -1; match() devuelve null." },
      { text: "false", correct: false, feedback: "❌ Retorna null." },
    ],
    explanation: "`String.prototype.match()` devuelve `null` cuando no encuentra ninguna coincidencia.",
  },
  {
    code: 'const m = "user_42".match(/user_(\\d+)/);\nconsole.log(m[0], m[1]);',
    question: "⚠️ Caso trampa: sin el flag `/g`, ¿qué contienen `m[0]` y `m[1]`?",
    hint: "Sin /g, m[0] es el match completo y m[1] es el primer grupo de captura (\\d+).",
    options: [
      { text: '"user_42" y "42"', correct: true, feedback: "✅ Sin /g, m[0] es la coincidencia completa y m[1] es el grupo capturado." },
      { text: '"42" y "user_42"', correct: false, feedback: "❌ El índice 0 siempre es el match completo." },
      { text: '"user_42" y undefined', correct: false, feedback: "❌ El grupo (\\d+) captura '42' en m[1]." },
      { text: "null y undefined", correct: false, feedback: "❌ Sí hay coincidencia." },
    ],
    explanation: "Sin flag `g`, `match()` devuelve un arreglo donde el índice `0` es el match completo y los siguientes índices son los grupos de captura.",
  },
  {
    code: 'const m = "a1 b2".match(/(\\d)/g);\nconsole.log(m.index);',
    question: "⚠️ Caso trampa: con flag `/g`, ¿qué devuelve `m.index`?",
    hint: "La propiedad index solo está presente cuando se omite el flag g.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Con /g, el arreglo retornado no incluye la propiedad index." },
      { text: "1", correct: false, feedback: "❌ m.index es undefined cuando se usa /g." },
      { text: "[1, 4]", correct: false, feedback: "❌ No agrega un arreglo de índices en m.index." },
      { text: "TypeError", correct: false, feedback: "❌ Acceder a una propiedad inexistente devuelve undefined." },
    ],
    explanation: "Con flag `g`, `match()` retorna un arreglo simple de coincidencias sin `index` ni `groups`.",
  },
  {
    code: 'console.log("abc".match());',
    question: "⚠️ Caso trampa: se llama a `\"abc\".match()` sin argumentos (`undefined`). ¿Qué devuelve?",
    hint: "Sin argumento, se evalúa como new RegExp(undefined) → /(?:)/, que coincide en el índice 0 con \"\".",
    options: [
      { text: '[""] (con index: 0)', correct: true, feedback: "✅ Llamar match() sin argumentos equivale a match(/(?:)/), devolviendo [\"\"] en index 0." },
      { text: "null", correct: false, feedback: "❌ Un patrón vacío coincide con el inicio del string (índice 0)." },
      { text: '["abc"]', correct: false, feedback: "❌ No coincide con toda la cadena 'abc'." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError." },
    ],
    explanation: "Sin argumentos (`undefined`), `new RegExp(undefined)` crea un patrón vacío que coincide con `\"\"` en el índice `0`.",
  },
  {
    code: 'console.log("Hola Mundo".match(/[A-Z]/g));',
    question: "¿Qué devuelve `\"Hola Mundo\".match(/[A-Z]/g)`?",
    hint: "Busca todas las letras mayúsculas de la A a la Z.",
    options: [
      { text: '["H", "M"]', correct: true, feedback: "✅ Las únicas mayúsculas en 'Hola Mundo' son 'H' y 'M'." },
      { text: '["Hola", "Mundo"]', correct: false, feedback: "❌ [A-Z] coincide con un único carácter en mayúscula, no palabras." },
      { text: '["H"]', correct: false, feedback: "❌ Con /g encuentra ambas ('H' y 'M')." },
      { text: "null", correct: false, feedback: "❌ Sí hay mayúsculas." },
    ],
    explanation: "`/[A-Z]/g` captura cada letra mayúscula individual dentro del string.",
  },
  {
    code: 'console.log("v1.2.3".match("1.2"));',
    question: "⚠️ Caso trampa: se pasa un string `\"1.2\"` sin escapar el punto `.`. ¿Qué ocurre?",
    hint: "Si no es RegExp, se convierte con new RegExp('1.2'), donde '.' coincide con cualquier carácter.",
    options: [
      { text: '["1.2"] (el punto actúa como comodín en new RegExp("1.2"))', correct: true, feedback: "✅ Se convierte a /1.2/ y coincide con '1.2' en el índice 1." },
      { text: "null", correct: false, feedback: "❌ Sí coincide en 'v1.2.3'." },
      { text: "TypeError", correct: false, feedback: "❌ Convierte el string a RegExp con new RegExp()." },
      { text: '["1", "2"]', correct: false, feedback: "❌ Coincide con la subcadena completa '1.2'." },
    ],
    explanation: "Un string pasado a `match()` se convierte mediante `new RegExp(regexp)`, interpretando metacaracteres como `.`.",
  },
  {
    code: 'const m = "precio: $50".match(/\\$(?<monto>\\d+)/);\nconsole.log(m.groups.monto);',
    question: "¿Qué devuelve `m.groups.monto` al usar un grupo con nombre `(?<monto>\\d+)` sin `/g`?",
    hint: "Sin flag /g, match() incluye la propiedad groups con los grupos nombrados.",
    options: [
      { text: '"50"', correct: true, feedback: "✅ El grupo nombrado (?<monto>\\d+) captura '50' en m.groups.monto." },
      { text: "50", correct: false, feedback: "❌ Los grupos de regex capturan strings ('50'), no números." },
      { text: '"$50"', correct: false, feedback: "❌ El signo '$' está fuera del grupo 'monto'." },
      { text: "undefined", correct: false, feedback: "❌ groups.monto existe cuando no se usa /g." },
    ],
    explanation: "Sin flag `g`, `m.groups` contiene las claves y valores de los grupos de captura nombrados.",
  },
  {
    code: 'console.log("CIBERTEC".match(/cibertec/i)[0]);',
    question: "¿Qué imprime `\"CIBERTEC\".match(/cibertec/i)[0]` con el flag `/i`?",
    hint: "El match devuelve el texto tal como aparece en el string original ('CIBERTEC'), no en minúsculas.",
    options: [
      { text: '"CIBERTEC"', correct: true, feedback: "✅ El match devuelve el fragmento original del string ('CIBERTEC')." },
      { text: '"cibertec"', correct: false, feedback: "❌ No transforma el texto del string original a minúsculas." },
      { text: "true", correct: false, feedback: "❌ [0] es el string coincidente." },
      { text: "undefined", correct: false, feedback: "❌ Coincide con toda la cadena." },
    ],
    explanation: "El valor capturado refleja los caracteres reales del string original.",
  },
  {
    code: 'const txt = "a1b2c3";\nconsole.log(txt.match(/\\d+/g).length);',
    question: "¿Qué imprime `\"a1b2c3\".match(/\\d+/g).length`?",
    hint: "Hay tres dígitos aislados: '1', '2' y '3'.",
    options: [
      { text: "3", correct: true, feedback: "✅ El arreglo resultante es [\"1\", \"2\", \"3\"], cuya longitud (.length) es 3." },
      { text: "6", correct: false, feedback: "❌ La cadena tiene 6 caracteres, pero solo 3 coincidencias de \\d+." },
      { text: "1", correct: false, feedback: "❌ Con /g encuentra las 3 coincidencias." },
      { text: "TypeError", correct: false, feedback: "❌ Hay coincidencias, por lo que no es null." },
    ],
    explanation: "Como `match(/\\d+/g)` devuelve un `Array`, podés usar propiedades de arreglo como `.length`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.match(): Array vs null, flag /g, grupos de captura, index y coerción a RegExp." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá la diferencia entre usar y no usar el flag /g en match()." };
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

function MatchChallenge() {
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
  match: {
    emoji: "🎯",
    title: "match()",
    desc: "extrae coincidencias como Array o null",
    color: "#fbbf24",
    code: 'console.log("folio_12_y_34".match(/\\d+/g)); // ["12", "34"]',
    role: "Centro de esta página: obtiene el resultado de comparar un string con una expresión regular (o valor convertible a RegExp), retornando un Array o null.",
    extremo: "COINCIDENCIAS EN STRING",
    accion: "EXTRAE MATCHES",
    retorno: "Array | null",
    muta: "NO (strings inmutables)",
    costo: "O(n) / según regex",
  },
  matchAll: {
    emoji: "🔁",
    title: "matchAll()",
    desc: "iterador con cada match y grupos",
    color: "#38bdf8",
    code: 'for (const m of "a1_b2".matchAll(/([a-z])(\\d)/g)) {\n  console.log(m[0], m.index);\n}',
    role: "Iteración global con detalles: cuando necesitás múltiples coincidencias con sus grupos de captura e índice de cada una.",
    extremo: "ITERADOR DE MATCHES",
    accion: "ITERA COINCIDENCIAS",
    retorno: "RegExpStringIterator",
    muta: "NO",
    costo: "O(n) / según regex",
  },
  search: {
    emoji: "🔎",
    title: "search()",
    desc: "retorna índice del primer match o -1",
    color: "#c084fc",
    code: 'console.log("folio_12".search(/\\d+/)); // 6',
    role: "Ubicación numérica: cuando te interesa la posición donde empieza el patrón y no el texto capturado ni un arreglo.",
    extremo: "ÍNDICE DE PATRÓN",
    accion: "LOCALIZA POSICIÓN",
    retorno: "number (>= 0 o -1)",
    muta: "NO",
    costo: "O(n) / según regex",
  },
  exec: {
    emoji: "⚙️",
    title: "RegExp.prototype.exec()",
    desc: "ejecuta regex y avanza lastIndex",
    color: "#4ade80",
    code: 'const re = /\\d+/g;\nconsole.log(re.exec("x9_y8")[0]); // "9"',
    role: "Control paso a paso con estado en la regex (lastIndex), ideal para bucles manuales sobre una expresión regular.",
    extremo: "EJECUCIÓN DE REGEX",
    accion: "AVANZA LASTINDEX",
    retorno: "RegExpExecArray | null",
    muta: "NO el string (sí lastIndex en /g)",
    costo: "O(n) / según regex",
  },
};

function MatchConceptMap() {
  const [selected, setSelected] = useState("match");

  const positions = {
    match: { x: 330, y: 170 },
    matchAll: { x: 40, y: 20 },
    search: { x: 620, y: 20 },
    exec: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "matchConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ma", target: "matchAll", sh: "l", th: "b", label: "array /g vs iterador con grupos", color: "#38bdf8", animated: true },
    { id: "e-sr", target: "search", sh: "r", th: "b", label: "coincidencias vs índice (-1)", color: "#c084fc" },
    { id: "e-ex", target: "exec", sh: "b", th: "t", label: "método en String vs en RegExp", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "match",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "match" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-match") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-match", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.match() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringMatchPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🎯</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.match()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.match()</code> es un método de cadenas de texto que evalúa un <code>String</code> contra una expresión regular (o un valor convertible a <code>RegExp</code>) y devuelve un <code>Array</code> con las coincidencias encontradas, o <code>null</code> si no hay ninguna.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un extractor de coincidencias basado en patrones cuyo resultado cambia según el flag <code>g</code>: sin <code>g</code> retorna el primer match junto con grupos de captura e <code>index</code>; con <code>g</code> retorna un arreglo con todas las coincidencias sin esos metadatos.
        </p>
        <CodeBlock code={'const ticket = "COD-101 / COD-202";\nconsole.log(ticket.match(/COD-\\d+/g)); // ["COD-101", "COD-202"]\nconsole.log("SIN_MATCH".match(/\\d+/g)); // null'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer todas las ocurrencias de un patrón (números, códigos, etiquetas, tokens) en un arreglo usando el flag <code>g</code>.</li>
          <li>Capturar subgrupos de una coincidencia (posicionales o nombrados) cuando no se usa el flag <code>g</code>.</li>
          <li>Comprobar de forma directa si una cadena cumple un patrón obteniendo <code>null</code> cuando no coincide.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Si <code>regexp</code> no es un objeto <code>RegExp</code> y no implementa <code>Symbol.match</code>, se convierte con <code>new RegExp(regexp)</code>; luego se invoca <code>regexp[Symbol.match](str)</code>. Si no hay coincidencia, devuelve <code>null</code>; si la hay, retorna un arreglo según los flags de la expresión regular.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>regexp</code> <em>(opcional)</em>: objeto <code>RegExp</code> o valor convertible mediante <code>new RegExp(regexp)</code> (o con método <code>Symbol.match</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array</code> o <code>null</code></p>
            <p className="param-note">
              Devuelve un arreglo de coincidencias si hay match, o <code>null</code> si no coincide. Nunca muta el string.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá patrones con o sin flag <code>/g</code> o con grupos de captura y observá qué arreglo o <code>null</code> retorna.
        </p>
        <MatchSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <MatchExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <MatchMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Extraer todos los números de un texto con flag /g</h4>
            <CodeBlock code={'const resumen = "Filas: 24, Columnas: 8, Total: 192";\nconst numeros = resumen.match(/\\d+/g);\nconsole.log(numeros); // ["24", "8", "192"]'} />
          </div>
          <div className="example-item">
            <h4>2. Capturar grupos sin el flag /g</h4>
            <CodeBlock code={'const etiqueta = "[SKU:ABC-90]";\nconst res = etiqueta.match(/\\[SKU:([A-Z]+)-(\\d+)\\]/);\nconsole.log(res[1], res[2]); // "ABC" "90"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: encadenar .length o índices sin verificar null</h4>
            <CodeBlock code={'const texto = "abc";\nconst coincidencia = texto.match(/\\d+/g);\nconsole.log(coincidencia ? coincidencia.length : 0); // 0'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que match() siempre devuelve un Array</strong>
              Cuando no hay coincidencias, retorna <code>null</code> (no <code>[]</code>). Acceder a <code>.length</code> o <code>[0]</code> sobre <code>null</code> lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar index o groups cuando se usa el flag /g</strong>
              Con flag <code>g</code>, el arreglo retornado solo contiene las coincidencias y no incluye <code>index</code> ni <code>groups</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un string sin escapar metacaracteres de regex</strong>
              Si no es <code>RegExp</code>, se pasa a <code>new RegExp(regexp)</code>, interpretando caracteres especiales como <code>.</code> o <code>+</code>.
            </div>
          </div>
        </div>

        <MatchChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Extracción de valores o códigos:</strong> recolectar números, identificadores o etiquetas dentro de cadenas de texto.</li>
          <li><Briefcase size={14} /> <strong>Parseo de formatos estructurados:</strong> separar partes de un patrón usando grupos de captura sin flag <code>/g</code>.</li>
          <li><Briefcase size={14} /> <strong>Detección de ausencia de patrones:</strong> validar si un texto no contiene un patrón comprobando <code>=== null</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <MatchConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>match()</code> es como <strong>pasar un colador con una regla sobre un texto y guardar lo que quedó atrapado en una canasta (Array)</strong>; si no atrapó nada, te devuelve <code>null</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/match" target="_blank" rel="noreferrer">
              String.prototype.match()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll" target="_blank" rel="noreferrer">
              String.prototype.matchAll()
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