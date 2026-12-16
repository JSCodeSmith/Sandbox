import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Scissors, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayJoinPage.css";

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

const fmtElem = (v) => {
  if (v === null || v === undefined) return "";
  return String(v);
};

const fmtVisual = (v) =>
  v === undefined
    ? "undefined"
    : v === null
      ? "null"
      : typeof v === "string"
        ? `"${v}"`
        : JSON.stringify(v);

/* ══════════════════════════════════════════════
   React Flow — nodos personalizados
   ══════════════════════════════════════════════ */
function JoinFlowNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && (
        <motion.div
          className="vflow-pulse"
          animate={{ opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      )}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function JoinConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer" }}>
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
      {data.isSelected && <div className="concept-selected-badge">👆 seleccionado</div>}
    </div>
  );
}

const nodeTypes = { jnFlow: JoinFlowNode, jnConcept: JoinConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "words",
    label: '["Hola", "mundo", "JS"] · " "',
    items: ["Hola", "mundo", "JS"],
    sep: " ",
  },
  {
    id: "path",
    label: '["src", "pages", "App.jsx"] · "/"',
    items: ["src", "pages", "App.jsx"],
    sep: "/",
  },
  {
    id: "csv",
    label: '[10, 20, 30] · ", "',
    items: [10, 20, 30],
    sep: ", ",
  },
  {
    id: "nulls",
    label: '["a", null, undefined, "b"] · "-"',
    items: ["a", null, undefined, "b"],
    sep: "-",
  },
];

function JoinSimulator() {
  const [presetId, setPresetId] = useState("words");
  const [items, setItems] = useState(["Hola", "mundo", "JS"]);
  const [separator, setSeparator] = useState(" ");
  const [hasSepArg, setHasSepArg] = useState(true);
  const [cursor, setCursor] = useState(-1);
  const [status, setStatus] = useState("idle"); // idle | running | stepping | done
  const timerRef = useRef(null);

  const stopTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => stopTimer(), []);

  const reset = (nextItems = items, nextSep = separator, nextHasArg = hasSepArg) => {
    stopTimer();
    setItems(nextItems);
    setSeparator(nextSep);
    setHasSepArg(nextHasArg);
    setCursor(-1);
    setStatus("idle");
  };

  const selectPreset = (p) => {
    stopTimer();
    setPresetId(p.id);
    setItems(p.items);
    setSeparator(p.sep);
    setHasSepArg(true);
    setCursor(-1);
    setStatus("idle");
  };

  const effectiveSep = hasSepArg ? String(separator) : ",";

  const advanceTo = (idx) => {
    if (items.length === 0) {
      setStatus("done");
      return "done";
    }
    setCursor(idx);
    if (idx >= items.length - 1) {
      setStatus("done");
      return "done";
    }
    return "continue";
  };

  const stepOnce = () => {
    if (status === "done") return;
    stopTimer();
    const nextIdx = cursor < 0 ? 0 : cursor + 1;
    const res = advanceTo(nextIdx);
    if (res === "continue") {
      setStatus("stepping");
    }
  };

  const runAuto = () => {
    if (status === "running") return;
    if (items.length === 0) {
      setStatus("done");
      return;
    }
    let startIdx = 0;
    if (status === "stepping" && cursor >= 0 && cursor < items.length - 1) {
      startIdx = cursor + 1;
    } else {
      setCursor(-1);
    }
    setStatus("running");

    const tick = (idx) => {
      const res = advanceTo(idx);
      if (res === "continue") {
        timerRef.current = setTimeout(() => tick(idx + 1), 500);
      }
    };
    tick(startIdx);
  };

  const builtParts =
    items.length === 0
      ? []
      : items.slice(0, status === "done" ? items.length : Math.max(0, cursor + 1)).map(fmtElem);
  const partialString = builtParts.join(effectiveSep);
  const fullString = items.map(fmtElem).join(effectiveSep);
  const finished = status === "done";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="jn-presets">
          <span className="jn-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`jn-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
          <button
            className={`jn-preset-btn ${!hasSepArg ? "active" : ""}`}
            onClick={() => {
              setPresetId("");
              reset(items, ",", false);
            }}
          >
            join() sin arg → &quot;,&quot;
          </button>
        </div>

        {/* Separador editable */}
        <div className="jn-sep-bar">
          <span className="jn-sep-label">Separador (separator):</span>
          <input
            className="sim-input jn-sep-input"
            value={hasSepArg ? separator : ""}
            onChange={(e) => {
              setPresetId("");
              reset(items, e.target.value, true);
            }}
            placeholder='Ej: ", ", " - ", "", "/"'
          />
          <span className="jn-sep-preview">
            efectivo: <code>{JSON.stringify(effectiveSep)}</code>
          </span>
        </div>

        {/* Celdas numeradas + separador visual */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original (intacto · {items.length} elementos)
          </div>
          <div className="sim-array jn-array">
            {items.map((el, i) => {
              const isVisited = cursor >= i || finished;
              const isCurrent = cursor === i && !finished;
              const showSepAfter = i < items.length - 1;

              return (
                <Fragment key={`${presetId}-${i}`}>
                  <motion.div
                    className={`sim-cell jn-cell ${isCurrent ? "jn-active" : isVisited ? "jn-done" : ""}`}
                    animate={isCurrent ? { scale: 1.07, y: -3 } : { scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                  >
                    <span className="sim-cell-index">[{i}]</span>
                    <span className="sim-cell-value jn-cell-val">{fmtVisual(el)}</span>
                    {isVisited && (
                      <span className="jn-as-str">→ &quot;{fmtElem(el)}&quot;</span>
                    )}
                  </motion.div>
                  {showSepAfter && (
                    <span className={`jn-sep-pill ${isVisited && cursor > i ? "used" : ""}`}>
                      {effectiveSep === "" ? '""' : effectiveSep}
                    </span>
                  )}
                </Fragment>
              );
            })}
          </div>

          <div className="jn-trace-line">
            {items.length === 0 && (
              <>
                Arreglo vacío <code>[]</code> → retorna cadena vacía <code>&quot;&quot;</code>.
              </>
            )}
            {items.length > 0 && cursor < 0 && !finished && (
              <>
                Se une cada elemento convertido a string con el separador{" "}
                <code>{JSON.stringify(effectiveSep)}</code> (sin separador después del último elemento).
              </>
            )}
            {items.length > 0 && !finished && cursor >= 0 && (
              <>
                Uniendo hasta índice <code>[{cursor}]</code> ({fmtVisual(items[cursor])} → &quot;
                {fmtElem(items[cursor])}&quot;) con separador <code>{JSON.stringify(effectiveSep)}</code>.
              </>
            )}
            {finished && (
              <>
                Unión completa: retorna un <code>string</code> de longitud <strong>{fullString.length}</strong>. El
                arreglo original permanece intacto.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div className={`jn-return ${finished ? "has" : ""}`}>
          <div className="jn-return-label">📤 Cadena retornada por join()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${finished}-${partialString}-${fullString}`}
              className="jn-return-value"
              initial={{ opacity: 0, y: -10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              &quot;{finished ? fullString : partialString}&quot;
            </motion.div>
          </AnimatePresence>
          <div className="jn-return-type">
            typeof → string · longitud: {(finished ? fullString : partialString).length} caracteres
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runAuto} disabled={status === "running"}>
            <Play size={14} /> {status === "running" ? "Uniendo…" : "Ejecutar de corrido"}
          </button>
          <button
            className="sim-btn-ghost"
            onClick={stepOnce}
            disabled={status === "running" || finished}
          >
            <SkipForward size={14} /> Paso a paso
          </button>
          <button className="sim-btn-ghost" onClick={() => reset(items, separator, hasSepArg)}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">separador activo</span>
          <span className="state-value accent" style={{ fontSize: 15 }}>
            {JSON.stringify(effectiveSep)}
          </span>
          <span className="state-desc">
            Si omitís <code>separator</code> (o es <code>undefined</code>), usa <code>&quot;,&quot;</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">elementos unidos</span>
          <motion.span
            key={builtParts.length}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {builtParts.length} / {items.length}
          </motion.span>
          <span className="state-desc">
            <code>null</code>, <code>undefined</code> y huecos se vuelven <code>&quot;&quot;</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            INTACTO ({items.length})
          </span>
          <span className="state-desc">
            No muta el arreglo; siempre devuelve un <code>string</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge jn-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 UNIENDO"}
            {status === "done" && "🟢 STRING LISTO"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo para unir."}
            {(status === "running" || status === "stepping") && "Concatenando elementos con separador…"}
            {status === "done" && "Cadena resultante generada sin mutar."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + CONCATENACIÓN
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · separador", line: "const sep = separator === undefined ? ',' : String(separator);" },
  { tag: "paso 2 · stringificar", line: "// null, undefined o huecos → ''; otros → String(el)" },
  { tag: "paso 3 · intercalar", line: "let out = ''; // une elementos intercalando `sep` entre ellos" },
  { tag: "paso 4 · doble salida", line: "// salida A: arr original intacto | salida B: string unido" },
];

function JoinExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outs"];
  const lastStep = path.length - 1;
  const lineMap = [0, 1, 2, 3];

  const reset = () => {
    setStep(-1);
    setRunning(false);
  };

  const run = () => {
    setStep(0);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 1000);
    return () => clearTimeout(t);
  }, [step, running, lastStep]);

  const keyOf = (id) => (id === "outOrig" || id === "outStr" ? "outs" : id);
  const stateOf = (id) => {
    const idx = path.indexOf(keyOf(id));
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "s1",
      type: "jnFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · SEPARADOR",
        title: 'sep = " - "',
        desc: "si se omite → ','",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "jnFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · A STRING",
        title: "null / undef → ''",
        desc: "demás valores → String(el)",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "jnFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · INTERCALAR",
        title: '"JS" + " - " + "TS" + " - " + "SQL"',
        desc: "sin separador al final",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outOrig",
      type: "jnFlow",
      position: { x: 45, y: 425 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: '["JS", "TS", "SQL"]',
        desc: "intacto · sigue siendo Array",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outStr",
      type: "jnFlow",
      position: { x: 310, y: 425 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: '"JS - TS - SQL"',
        desc: "string unido (sin mutar)",
        color: "#4ade80",
        state: stateOf("outStr"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outOrig", ""],
    ["s3", "outStr", ""],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
    const act = step === idx;
    const done = step > idx;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label: label || undefined,
      animated: act,
      style: {
        stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a",
        strokeWidth: act ? 2 : 1.4,
      },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const activeLine = step >= 0 ? lineMap[step] : -1;
  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <span className="jn-flow-expr">
          <code>[&quot;JS&quot;, &quot;TS&quot;, &quot;SQL&quot;].join(&quot; - &quot;)</code>
        </span>
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar"}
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
            colorMode="dark"
            nodesDraggable={false}
            nodesConnectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="exec-code-panel">
          <div className="exec-code-header">🖥️ Secuencia de concatenación con separador</div>
          {SEQ_CODE.map((l, i) => (
            <div
              key={i}
              className={`exec-line ${activeLine === i ? "active" : ""} ${activeLine > i ? "done" : ""}`}
            >
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code">{l.line}</span>
            </div>
          ))}

          {/* Esquema visual de concatenación */}
          <div className="jn-concat-strip">
            <div className="jn-concat-title">🔗 Concatenación con separador &quot; - &quot;</div>
            <div className="jn-concat-row">
              <span className="jn-tok">&quot;JS&quot;</span>
              <span className="jn-sep-tok">&quot; - &quot;</span>
              <span className="jn-tok">&quot;TS&quot;</span>
              <span className="jn-sep-tok">&quot; - &quot;</span>
              <span className="jn-tok">&quot;SQL&quot;</span>
              <span className="jn-eq">→</span>
              <span className="jn-out">&quot;JS - TS - SQL&quot;</span>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver los pasos de unión"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && '✅ Doble salida: original intacto + retorno "JS - TS - SQL"'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS CON PISTA (Casos trampa)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const arr = ["a", "b", "c"];\nconsole.log(arr.join());`,
    question: "¿Qué devuelve `arr.join()` cuando no se pasa ningún separador?",
    hint: "El separador por defecto de join() es una coma sin espacio: \",\".",
    options: [
      { text: '"a,b,c"', correct: true, feedback: '✅ Sin argumento, join() une los elementos separados por ",".' },
      { text: '"abc"', correct: false, feedback: '❌ Para unir sin separador tenés que pasar "" explícitamente.' },
      { text: '"a b c"', correct: false, feedback: '❌ El separador por defecto es "," (coma), no un espacio.' },
      { text: '["a", "b", "c"]', correct: false, feedback: "❌ join() devuelve un string, no un arreglo." },
    ],
    explanation: "Cuando `separator` se omite, `join()` utiliza `\",\"` como separador por defecto.",
  },
  {
    code: `const arr = ["a", "b", "c"];\nconsole.log(arr.join(""));`,
    question: "¿Qué devuelve `arr.join(\"\")` con cadena vacía como separador?",
    hint: "Un string vacío \"\" intercala 0 caracteres entre cada elemento.",
    options: [
      { text: '"abc"', correct: true, feedback: '✅ Con "" pega los elementos directamente sin caracteres intermedios.' },
      { text: '"a,b,c"', correct: false, feedback: '❌ "" anula la coma y une sin separador.' },
      { text: '""', correct: false, feedback: "❌ Devuelve cadena vacía solo si el arreglo está vacío o todos sus elementos son string vacío." },
      { text: '"a b c"', correct: false, feedback: "❌ No agrega espacios." },
    ],
    explanation: "Pasar `\"\"` concatena todos los elementos convertidos a string sin ningún carácter entre ellos.",
  },
  {
    code: `const arr = ["uno", null, undefined, "dos"];\nconsole.log(arr.join("-"));`,
    question: "⚠️ Caso trampa: ¿cómo convierte `join()` a `null` y `undefined`?",
    hint: "En join(), `null` y `undefined` se convierten a la cadena vacía \"\" (no a \"null\" ni \"undefined\").",
    options: [
      { text: '"uno---dos"', correct: true, feedback: '✅ `null` y `undefined` se vuelven "", quedando `"uno" + "-" + "" + "-" + "" + "-" + "dos"` → `"uno---dos"`.' },
      { text: '"uno-null-undefined-dos"', correct: false, feedback: "❌ join() convierte null y undefined en cadena vacía \"\", no en texto literal." },
      { text: '"uno-dos"', correct: false, feedback: "❌ Los separadores alrededor de los elementos vacíos siguen presentes." },
      { text: "TypeError", correct: false, feedback: "❌ null y undefined no lanzan error en join()." },
    ],
    explanation: "`join()` convierte `null` y `undefined` en `\"\"` (cadena vacía).",
  },
  {
    code: `const orig = [1, 2, 3];\nconst str = orig.join(" | ");\nconsole.log(orig, typeof str);`,
    question: "¿Qué imprime `orig` y `typeof str`?",
    hint: "join() no muta el arreglo original y siempre devuelve un string.",
    options: [
      { text: '[1, 2, 3]   ·   "string"', correct: true, feedback: '✅ `orig` sigue siendo [1, 2, 3] y `str` es un string ("1 | 2 | 3").' },
      { text: '"1 | 2 | 3"   ·   "string"', correct: false, feedback: "❌ join() no reemplaza ni muta `orig`." },
      { text: '[1, 2, 3]   ·   "object"', correct: false, feedback: "❌ El retorno de join() es de tipo string." },
      { text: '["1", "2", "3"]   ·   "object"', correct: false, feedback: "❌ join() devuelve una única cadena, no un arreglo de strings." },
    ],
    explanation: "`join()` es no mutador y siempre retorna un `string`.",
  },
  {
    code: `const vacio = [];\nconsole.log(vacio.join(", "));`,
    question: "¿Qué devuelve `join(\", \")` sobre un arreglo vacío `[]`?",
    hint: "Si el arreglo no tiene elementos, no hay nada que unir ni separadores que intercalar.",
    options: [
      { text: '""', correct: true, feedback: '✅ Sobre un arreglo vacío, join() siempre devuelve una cadena vacía "".' },
      { text: '", "', correct: false, feedback: "❌ No agrega separadores si no hay elementos." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el string vacío \"\", no undefined." },
      { text: "null", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "Un arreglo vacío `[]` produce `\"\"` con cualquier separador.",
  },
  {
    code: `const soloUno = ["único"];\nconsole.log(soloUno.join(" / "));`,
    question: "¿Se coloca el separador al inicio o al final cuando hay un solo elemento?",
    hint: "El separador solo se coloca ENTRE elementos adyacentes.",
    options: [
      { text: '"único" (sin separador antes ni después)', correct: true, feedback: '✅ Con 1 elemento no hay pares adyacentes, por lo que no se inserta el separador.' },
      { text: '"único / "', correct: false, feedback: "❌ join() no agrega un separador trailing al final." },
      { text: '" / único"', correct: false, feedback: "❌ Tampoco agrega separador al inicio." },
      { text: '" / único / "', correct: false, feedback: "❌ Solo une entre elementos." },
    ],
    explanation: "El separador aparece únicamente entre elementos consecutivos.",
  },
  {
    code: `const nested = [[1, 2], [3, 4]].join("-");`,
    question: "⚠️ Caso trampa: ¿qué devuelve `[[1, 2], [3, 4]].join(\"-\")`?",
    hint: "Cada subarreglo se convierte a string con su propio `toString()` (que usa comas: \"1,2\" y \"3,4\"), y luego se unen con \"-\".",
    options: [
      { text: '"1,2-3,4"', correct: true, feedback: '✅ [1, 2] → "1,2", [3, 4] → "3,4", y se unen con "-" → "1,2-3,4".' },
      { text: '"1-2-3-4"', correct: false, feedback: "❌ join() no aplana recursivamente el arreglo anidado." },
      { text: '"[1, 2]-[3, 4]"', correct: false, feedback: "❌ Array.prototype.toString() no incluye corchetes." },
      { text: '"12-34"', correct: false, feedback: "❌ Los elementos dentro de cada subarreglo se separan con coma." },
    ],
    explanation: "Al convertir cada elemento a string, los subarreglos producen `\"1,2\"` y `\"3,4\"`, unidos luego por `\"-\"`.",
  },
  {
    code: `const ruta = ["api", "v1", "users"];\nconst url = ruta.join("/");\nconsole.log(url);`,
    question: "¿Qué devuelve `url`?",
    hint: "Une los tres segmentos con \"/\".",
    options: [
      { text: '"api/v1/users"', correct: true, feedback: '✅ Une los elementos en orden separados por "/".' },
      { text: '"/api/v1/users/"', correct: false, feedback: "❌ No agrega barras extra al inicio ni al final." },
      { text: '"api,v1,users"', correct: false, feedback: '❌ Se pasó "/" como separador, no la coma por defecto.' },
      { text: '"apiv1users"', correct: false, feedback: '❌ El separador es "/", no "".' },
    ],
    explanation: "`arr.join(\"/\")` es muy práctico para unir segmentos de rutas o identificadores.",
  },
  {
    code: `const str = "a-b-c";\nconst arr = str.split("-");\nconst back = arr.join("-");\nconsole.log(arr, back);`,
    question: "¿Qué relación cumplen `split(\"-\")` y `join(\"-\")` en este ejemplo?",
    hint: "`split` divide un string en un Array; `join` une un Array en un string.",
    options: [
      { text: 'arr = ["a", "b", "c"]   ·   back = "a-b-c"', correct: true, feedback: '✅ `split("-")` crea el arreglo y `join("-")` reconstruye la cadena original.' },
      { text: 'arr = "a-b-c"   ·   back = ["a", "b", "c"]', correct: false, feedback: "❌ Están invertidos: split() devuelve Array y join() devuelve string." },
      { text: 'arr = ["a-b-c"]   ·   back = "abc"', correct: false, feedback: "❌ split('-') separa en cada guion y join('-') vuelve a unir con guion." },
      { text: "Mutan `str`", correct: false, feedback: "❌ Los strings en JS son inmutables." },
    ],
    explanation: "`split()` (en `String.prototype`) y `join()` (en `Array.prototype`) son operaciones complementarias.",
  },
  {
    code: `const obj = { toString() { return "CUSTOM"; } };\nconsole.log([obj, 42].join(" :: "));`,
    question: "¿Qué devuelve `[obj, 42].join(\" :: \")`?",
    hint: "Cuando un elemento es un objeto, join() invoca su método `toString()`.",
    options: [
      { text: '"CUSTOM :: 42"', correct: true, feedback: '✅ `obj.toString()` devuelve "CUSTOM" y 42 se convierte en "42".' },
      { text: '"[object Object] :: 42"', correct: false, feedback: "❌ `obj` define un `toString()` personalizado que retorna \"CUSTOM\"." },
      { text: '"CUSTOM42"', correct: false, feedback: '❌ El separador es " :: ".' },
      { text: "TypeError", correct: false, feedback: "❌ `toString()` es una función válida." },
    ],
    explanation: "`join()` llama a `toString()` en cada elemento para obtener su representación textual.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás join() al 100%: separadores, null/undefined, inmutabilidad y complementos." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá el separador por defecto y cómo trata null/undefined, y reintentá." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Probá el simulador y volvé a intentarlo." };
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
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            background: percentage >= 60 ? "#4ade80" : percentage >= 40 ? "#fbbf24" : "#f87171",
          }}
        />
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
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! No hay errores que repasar. 🎯</div>
      )}

      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function JoinChallenge() {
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
    if (current === CHALLENGES.length - 1) {
      setFinished(true);
      return;
    }
    setCurrent((c) => c + 1);
    setSelected(null);
    setAnswered(false);
    setShowHint(false);
  };

  const restart = () => {
    setCurrent(0);
    setSelected(null);
    setAnswered(false);
    setAnswers({});
    setShowHint(false);
    setFinished(false);
  };

  if (finished) return <GameOverScreen answers={answers} onRestart={restart} />;

  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <div className="challenge">
      <div className="challenge-header">
        <span className="challenge-counter">Reto {current + 1} / {CHALLENGES.length}</span>
        <div className="challenge-progress">
          {Object.keys(answers).length > 0 && (
            <span className="challenge-score">✓ {correctCount} / {Object.keys(answers).length}</span>
          )}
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
            <motion.div
              className="hint-box"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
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
  join: {
    emoji: "🧵",
    title: "join(separator)",
    desc: "une elementos en un string con separador",
    code: `const arr = ["a", "b", "c"];\narr.join("-"); // "a-b-c"\narr.join();    // "a,b,c" (separador por defecto: ",")`,
    role: "Núcleo de esta página: convierte los elementos a cadena y los une intercalando un separador (',' por defecto) en un string sin mutar el arreglo.",
    entrada: "Array",
    salida: "string",
    sepDefecto: '","',
    muta: "NO",
  },
  split: {
    emoji: "✂️",
    title: "String.prototype.split()",
    desc: "operación inversa: divide string en Array",
    code: `const csv = "uno,dos,tres";\nconst parts = csv.split(","); // ["uno", "dos", "tres"]\nparts.join(" - ");         // "uno - dos - tres"`,
    role: "Operación inversa: split() parte una cadena según un separador y devuelve un Array; join() hace el camino inverso y une el Array en una cadena.",
    entrada: "string",
    salida: "Array de strings",
    sepDefecto: "argumento sep",
    muta: "NO (string inmutable)",
  },
  toString: {
    emoji: "🔤",
    title: "Array.prototype.toString()",
    desc: "equivalente a join() con coma ','",
    code: `const arr = [1, 2, 3];\narr.toString(); // "1,2,3"\narr.join();     // "1,2,3"`,
    role: "Conversión con coma fija: Array.prototype.toString() actúa igual que join() sin argumentos (separador ','), pero no acepta separadores personalizados.",
    entrada: "Array",
    salida: "string",
    sepDefecto: '"," (fijo)',
    muta: "NO",
  },
  concat: {
    emoji: "🔗",
    title: "Array.prototype.concat()",
    desc: "combina arreglos en un nuevo Array",
    code: `const a = [1, 2];\na.concat([3, 4]); // [1, 2, 3, 4] (Array)\na.join("-");       // "1-2" (string)`,
    role: "Combinación de arreglos: concat() une arreglos y valores devolviendo otro Array; join() produce una cadena de texto uniendo los elementos.",
    entrada: "Array + ...items",
    salida: "Array nuevo",
    sepDefecto: "No aplica",
    muta: "NO",
  },
  reduceJoin: {
    emoji: "📉",
    title: "reduce() para texto",
    desc: "acumulación con lógica condicional",
    code: `const tags = ["JS", "", "SQL"];\n// join(", ") → "JS, , SQL"\n// join() más directo para unión estándar`,
    role: "Acumulación custom: reduce() sirve cuando necesitás formateos complejos por ítem, mientras join() es más directo y claro para unir con separador.",
    entrada: "Array + acc",
    salida: "acumulador",
    sepDefecto: "Manual",
    muta: "NO (sin mutar acc)",
  },
};

function JoinConceptMap() {
  const [selected, setSelected] = useState("join");

  const base = [
    { id: "join", position: { x: 330, y: 185 } },
    { id: "split", position: { x: 30, y: 20 } },
    { id: "toString", position: { x: 620, y: 20 } },
    { id: "concat", position: { x: 30, y: 350 } },
    { id: "reduceJoin", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "jnConcept",
    data: {
      emoji: CONCEPTS[n.id].emoji,
      title: CONCEPTS[n.id].title,
      desc: CONCEPTS[n.id].desc,
      isSelected: n.id === selected,
    },
  }));

  const lbl = (color) => ({
    labelStyle: { fill: color, fontSize: 11 },
    labelBgStyle: { fill: "#191919" },
  });

  const edges = [
    {
      id: "e-jn-split",
      source: "join",
      sourceHandle: "l",
      target: "split",
      targetHandle: "b",
      label: "Array → string vs. split()",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-jn-tostring",
      source: "join",
      sourceHandle: "r",
      target: "toString",
      targetHandle: "b",
      label: "separador libre vs. ',' fijo",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-jn-concat",
      source: "join",
      sourceHandle: "l",
      target: "concat",
      targetHandle: "t",
      label: "string vs. nuevo Array",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-jn-reduce",
      source: "join",
      sourceHandle: "r",
      target: "reduceJoin",
      targetHandle: "t",
      label: "unión directa vs. acumular",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="jn-concept">
      <div className="jn-concept-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          colorMode="dark"
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_, node) => setSelected(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div className="jn-detail">
        <div className="jn-detail-header">
          <span className="jn-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="jn-detail-title">{info.title}</h3>
            <p className="jn-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="jn-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="jn-meta-grid">
          {[
            ["Entrada", info.entrada],
            ["Salida", info.salida],
            ["Separador", info.sepDefecto],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="jn-meta-item">
              <span className="jn-meta-label">{k}</span>
              <span className="jn-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="jn-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-join") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-join", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.join() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayJoinPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🧵</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">join()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.join()</code> es un método <strong>no mutador</strong> que crea y devuelve una{" "}
          <strong>nueva cadena de texto</strong> (<code>string</code>) concatenando todos los elementos de un arreglo,
          separados por comas (<code>&quot;,&quot;</code>) o por una cadena separadora especificada. Si el arreglo
          tiene un solo elemento, devuelve ese elemento sin usar el separador; si está vacío, devuelve{" "}
          <code>&quot;&quot;</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Presente desde ES1, es el método estándar de JavaScript para <strong>serializar o unir</strong> los
          elementos de un arreglo en un único <code>string</code> legible con un delimitador a elección. Es el
          complemento natural de <code>String.prototype.split()</code> (que divide una cadena en un arreglo) y nunca
          altera el arreglo original.
        </p>
        <CodeBlock
          code={`const etiquetas = ["JS", "React", "SQL"];\nconst linea = etiquetas.join(" · ");\n// linea     → "JS · React · SQL"\n// etiquetas → ["JS", "React", "SQL"] (intacto)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Construir rutas, URLs, etiquetas o líneas CSV a partir de arreglos de valores.</li>
          <li>Formatear listas de palabras o ítems para mostrarlas en la interfaz o en logs.</li>
          <li>Convertir un arreglo en una cadena de texto sin mutar el arreglo original.</li>
          <li>Reconstruir texto tras haber dividido una cadena con <code>split()</code>.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.join(separator)</code>, JavaScript toma el separador (si se omite o es{" "}
          <code>undefined</code>, usa <code>&quot;,&quot;</code>; de lo contrario lo convierte a{" "}
          <code>string</code>). Luego recorre los elementos de <code>0</code> a <code>length - 1</code>: si un
          elemento es <code>undefined</code>, <code>null</code> o un hueco en un arreglo disperso, se trata como{" "}
          <code>&quot;&quot;</code>; en los demás casos se convierte a <code>string</code> y se intercala el
          separador entre elementos consecutivos, devolviendo la cadena final sin mutar el arreglo.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="jn-param-list">
              <li>
                <code>separator</code> <strong>(opcional)</strong>: cadena usada para separar cada par de elementos
                adyacentes del arreglo en la cadena resultante:
                <ul>
                  <li>Si se <strong>omite</strong> (o vale <code>undefined</code>), el separador por defecto es la coma{" "}
                    <code>&quot;,&quot;</code>.</li>
                  <li>Si es <code>&quot;&quot;</code>, une los elementos sin ningún separador entre ellos.</li>
                  <li>Cualquier otro valor se convierte a <code>string</code> antes de intercalarse.</li>
                </ul>
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>string</code></p>
            <p className="param-note">
              Una cadena con todos los elementos del arreglo unidos mediante el separador indicado, o{" "}
              <code>&quot;&quot;</code> si <code>array.length === 0</code>.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="jn-subblock">
          <h3 className="jn-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Elegí un preset o cambiá el separador en vivo. Ejecutá <strong>de corrido</strong> o{" "}
            <strong>paso a paso</strong> para ver cómo cada elemento pasa a texto, se intercala el separador entre
            celdas y se arma la cadena final sin mutar el arreglo.
          </p>
          <JoinSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de concatenación */}
        <div className="jn-subblock">
          <h3 className="jn-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de concatenación</h3>
          <p className="muted">
            Seguí los pasos internos de <code>join()</code> y observá la <strong>doble salida</strong>: el arreglo
            original intacto frente a la cadena resultante.
          </p>
          <JoinExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Separador por defecto (coma)</h4>
            <CodeBlock code={`const frutas = ["manzana", "pera", "uva"];\nfrutas.join(); // "manzana,pera,uva"`} />
          </div>
          <div className="example-item">
            <h4>2. Separador personalizado (espacio, guion, barra)</h4>
            <CodeBlock code={`["Hola", "mundo"].join(" ");    // "Hola mundo"\n["2026", "12", "15"].join("-"); // "2026-12-15"\n["src", "index.js"].join("/");  // "src/index.js"`} />
          </div>
          <div className="example-item">
            <h4>3. Sin separador con cadena vacía ""</h4>
            <CodeBlock code={`["J", "S"].join(""); // "JS"`} />
          </div>
          <div className="example-item">
            <h4>4. Arreglo vacío → ""</h4>
           <CodeBlock code={`[].join(", "); // ""`} />
          </div>
          <div className="example-item">
            <h4>5. Elementos null y undefined → ""</h4>
            <CodeBlock code={`["inicio", null, undefined, "fin"].join("-");\n// → "inicio---fin"`} />
          </div>
          <div className="example-item">
            <h4>6. Sin mutar el arreglo original</h4>
            <CodeBlock code={`const orig = ["x", "y"];\nconst unido = orig.join("-");\n// orig  → ["x", "y"]\n// unido → "x-y"`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que join() sin argumentos une sin separador</strong>
              Si omitís el argumento, <code>join()</code> usa <code>&quot;,&quot;</code> por defecto. Para unir sin
              separador hay que pasar <code>&quot;&quot;</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar &quot;null&quot; o &quot;undefined&quot; como texto</strong>
              <code>join()</code> convierte <code>null</code>, <code>undefined</code> y los huecos de arreglos
              dispersos en la cadena vacía <code>&quot;&quot;</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que join() muta el arreglo original</strong>
              <code>join()</code> devuelve un <code>string</code> nuevo y deja el arreglo original intacto.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir join() con split()</strong>
              <code>join()</code> toma un <strong>Array</strong> y devuelve un <strong>string</strong>;{" "}
              <code>split()</code> toma un <strong>string</strong> y devuelve un <strong>Array</strong>.
            </div>
          </div>
        </div>

        <JoinChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Generación de CSV o líneas delimitadas:</strong> convertir filas o campos
            en una línea separada por comas o punto y coma.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Construcción de rutas o slugs:</strong> unir segmentos de carpetas o
            palabras clave con <code>&quot;/&quot;</code> o <code>&quot;-&quot;</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Presentación de listas en texto:</strong> mostrar etiquetas, autores o
            filtros activos en una sola línea.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Normalización tras split():</strong> limpiar o rearmar cadenas
            divididas previamente.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>join()</code> con <code>String.prototype.split()</code> (operación inversa),{" "}
          <code>Array.prototype.toString()</code>, <code>concat()</code> y <code>reduce()</code>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para inspeccionar su ficha.
        </p>

        <JoinConceptMap />

        <div className="map-notes">
          <p>
            <strong>Operación inversa (split()):</strong> <code>split()</code> divide un <code>string</code> en un{" "}
            <code>Array</code> según un separador; <code>join()</code> une un <code>Array</code> en un{" "}
            <code>string</code>.
          </p>
          <p>
            <strong>Array.prototype.toString():</strong> une los elementos con coma (<code>&quot;,&quot;</code>) sin
            permitir cambiar el separador; <code>join(sep)</code> permite definir cualquier separador.
          </p>
          <p>
            <strong>Combinación de arreglos (concat()):</strong> devuelve un nuevo <code>Array</code>, mientras que{" "}
            <code>join()</code> devuelve un <code>string</code>.
          </p>
          <p>
            <strong>Reducción (reduce()):</strong> útil cuando la unión requiere lógica condicional compleja por
            elemento; <code>join()</code> es más directo para concatenar con separador.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Scissors size={20} className="analogy-icon" />
          <p>
            <code>join()</code> es como <strong>enhebrar fichas en un cordón poniendo un nudo o cuenta específica entre ficha y ficha</strong>: las fichas quedan intactas en su bandeja y vos obtenés una tira continua de texto donde cada unión lleva el separador elegido.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/join"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.join()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript — Array.prototype.join (ES1)
          </li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}