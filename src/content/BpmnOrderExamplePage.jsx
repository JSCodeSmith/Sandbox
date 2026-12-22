import { useState, useMemo, useEffect, useCallback } from "react";
import ReactFlow, {
  Handle,
  Position,
  MarkerType,
  Background,
  Controls,
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  useNodesState,
  useEdgesState,
} from "reactflow";
import "reactflow/dist/style.css";
import "./BpmnOrderExamplePage.css";

/* ─────────────────────────────────────────────
   NODOS PERSONALIZADOS
   ───────────────────────────────────────────── */

function EventNode({ data }) {
  const isEnd = data.kind === "end";
  return (
    <div className={`bpmn-event bpmn-event-${data.kind} ${data.state || ""}`}>
      {isEnd && <Handle type="target" position={Position.Top} id="top" />}
      {!isEnd && <Handle type="source" position={Position.Bottom} id="bottom" />}
      <div className="bpmn-event-shape">
        {isEnd && <span className="bpmn-event-dot" />}
      </div>
      <span className="bpmn-event-label">{data.label}</span>
    </div>
  );
}

function GatewayNode({ data }) {
  return (
    <div className={`bpmn-gateway ${data.state || ""}`}>
      <Handle type="target" position={Position.Top} id="top" />
      <Handle type="source" position={Position.Left} id="left" />
      <Handle type="source" position={Position.Right} id="right" />
      <div className="bpmn-gateway-shape">
        <span className="bpmn-gateway-icon">✕</span>
      </div>
      <div className="bpmn-gateway-label">{data.label}</div>
    </div>
  );
}

function TaskNode({ data }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={`bpmn-task ${data.state || ""} ${expanded ? "expanded" : ""}`}>
      <Handle type="target" position={Position.Top} id="top" />
      <Handle type="source" position={Position.Bottom} id="bottom" />

      <div className="bpmn-task-header">
        <span className="bpmn-task-num">{data.stepNum}</span>
        <span className="bpmn-task-role">{data.role}</span>
        <span className="bpmn-task-time">{data.time}</span>
      </div>

      <div className="bpmn-task-body">
        <strong>{data.label}</strong>
        <span className="bpmn-task-desc">{data.desc}</span>
      </div>

      {data.expandable && (
        <button
          className="bpmn-task-toggle nodrag"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          aria-label="Ver detalles"
        >
          {expanded ? "−" : "i"}
        </button>
      )}

      {expanded && data.details && (
        <div className="bpmn-task-details">
          <div><strong>Responsable:</strong> {data.details.who}</div>
          <div><strong>Duración:</strong> {data.details.duration}</div>
          <div><strong>Necesita:</strong> {data.details.needs}</div>
          <div><strong>Si falla:</strong> {data.details.ifFails}</div>
        </div>
      )}

      {data.state === "dimmed" && (
        <span className="bpmn-task-dim-tag">Ruta no tomada</span>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   EDGE PERSONALIZADO CON TOKEN
   ───────────────────────────────────────────── */

function TokenEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
  label,
  labelStyle,
}) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
      {data?.token && (
        <circle r="5" className="bpmn-token-circle">
          <animateMotion dur="1.3s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}
      {label && (
        <EdgeLabelRenderer>
          <div
            className="bpmn-edge-label"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              background: "#202020",
              color: labelStyle?.fill || "#fff",
              fontWeight: 800,
              fontSize: 11,
              opacity: labelStyle?.opacity ?? 1,
              padding: "2px 8px",
              borderRadius: 4,
              border: "1px solid #2f2f2f",
              pointerEvents: "none",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const nodeTypes = { event: EventNode, task: TaskNode, gateway: GatewayNode };
const edgeTypes = { token: TokenEdge };

/* ─────────────────────────────────────────────
   DATOS BASE DEL FLUJO
   ───────────────────────────────────────────── */

const baseNodes = [
  {
    id: "start",
    type: "event",
    position: { x: 395, y: 0 },
    data: { kind: "start", label: "Inicio" },
  },
  {
    id: "task-1",
    type: "task",
    position: { x: 310, y: 90 },
    data: {
      stepNum: 1,
      role: "Mesero",
      time: "1 min",
      label: "Recibir pedido",
      desc: "El mesero registra el pedido del cliente.",
      expandable: true,
      details: {
        who: "Mesero asignado a la mesa",
        duration: "1 minuto promedio",
        needs: "Comanda, lápiz, sistema POS",
        ifFails: "Cliente se retira o se pierde el pedido",
      },
    },
  },
  {
    id: "task-2",
    type: "task",
    position: { x: 310, y: 200 },
    data: {
      stepNum: 2,
      role: "Cocina",
      time: "2 min",
      label: "Verificar disponibilidad",
      desc: "Se comprueba si existen los ingredientes necesarios.",
      expandable: true,
      details: {
        who: "Jefe de cocina",
        duration: "2 minutos",
        needs: "Inventario actualizado",
        ifFails: "Se detecta faltante → rama NO",
      },
    },
  },
  {
    id: "gateway",
    type: "gateway",
    position: { x: 355, y: 310 },
    data: { label: "¿Hay ingredientes?" },
  },
  /* ─── Rama SÍ (izquierda) ─── */
  {
    id: "yes-3",
    type: "task",
    position: { x: 60, y: 500 },
    data: {
      stepNum: "3a",
      role: "Cocina",
      time: "5 min",
      label: "Preparar pedido",
      desc: "Se cocina el producto.",
      branch: "yes",
      expandable: true,
      details: {
        who: "Cocinero de línea",
        duration: "5 minutos",
        needs: "Ingredientes, utensilios, receta",
        ifFails: "Se re-prepara o se avisa al mesero",
      },
    },
  },
  {
    id: "yes-4",
    type: "task",
    position: { x: 60, y: 610 },
    data: {
      stepNum: "4a",
      role: "Mesero",
      time: "1 min",
      label: "Entregar pedido",
      desc: "Se entrega el producto al cliente.",
      branch: "yes",
      expandable: true,
      details: {
        who: "Mesero",
        duration: "1 minuto",
        needs: "Plato listo, mesa identificada",
        ifFails: "Se disculpa con el cliente",
      },
    },
  },
  {
    id: "end-yes",
    type: "event",
    position: { x: 155, y: 740 },
    data: { kind: "end", label: "Fin", branch: "yes" },
  },
  /* ─── Rama NO (derecha) ─── */
  {
    id: "no-3",
    type: "task",
    position: { x: 560, y: 500 },
    data: {
      stepNum: "3b",
      role: "Mesero",
      time: "1 min",
      label: "Informar al cliente",
      desc: "Se comunica la falta de ingredientes.",
      branch: "no",
      expandable: true,
      details: {
        who: "Mesero",
        duration: "1 minuto",
        needs: "Alternativas disponibles",
        ifFails: "Cliente molesto, mala experiencia",
      },
    },
  },
  {
    id: "no-4",
    type: "task",
    position: { x: 560, y: 610 },
    data: {
      stepNum: "4b",
      role: "Mesero",
      time: "2 min",
      label: "Ofrecer alternativa",
      desc: "Se sugiere otro plato o se registra la cancelación.",
      branch: "no",
      expandable: true,
      details: {
        who: "Mesero con cliente",
        duration: "2 minutos",
        needs: "Menú completo, disponibilidad actual",
        ifFails: "Se registra cancelación del pedido",
      },
    },
  },
  {
    id: "end-no",
    type: "event",
    position: { x: 655, y: 740 },
    data: { kind: "end", label: "Fin", branch: "no" },
  },
];

const baseEdges = [
  { id: "e-start-t1", source: "start", sourceHandle: "bottom", target: "task-1", targetHandle: "top", branch: "main" },
  { id: "e-t1-t2", source: "task-1", sourceHandle: "bottom", target: "task-2", targetHandle: "top", branch: "main" },
  { id: "e-t2-gw", source: "task-2", sourceHandle: "bottom", target: "gateway", targetHandle: "top", branch: "main" },
  { id: "e-gw-yes3", source: "gateway", sourceHandle: "left", target: "yes-3", targetHandle: "top", branch: "yes", label: "Sí" },
  { id: "e-gw-no3", source: "gateway", sourceHandle: "right", target: "no-3", targetHandle: "top", branch: "no", label: "No" },
  { id: "e-yes3-yes4", source: "yes-3", sourceHandle: "bottom", target: "yes-4", targetHandle: "top", branch: "yes" },
  { id: "e-no3-no4", source: "no-3", sourceHandle: "bottom", target: "no-4", targetHandle: "top", branch: "no" },
  { id: "e-yes4-end", source: "yes-4", sourceHandle: "bottom", target: "end-yes", targetHandle: "top", branch: "yes" },
  { id: "e-no4-end", source: "no-4", sourceHandle: "bottom", target: "end-no", targetHandle: "top", branch: "no" },
];

const sequences = {
  yes: ["start", "task-1", "task-2", "gateway", "yes-3", "yes-4", "end-yes"],
  no: ["start", "task-1", "task-2", "gateway", "no-3", "no-4", "end-no"],
};

/* ─────────────────────────────────────────────
   HELPERS DE ESTADO
   ───────────────────────────────────────────── */

function computeNodeState(node, stepIndex, sequence, activeBranch) {
  const nodeBranch = node.data?.branch;
  const onActiveBranch = !nodeBranch || nodeBranch === activeBranch;

  if (stepIndex === -1) {
    return onActiveBranch ? "idle" : "dimmed";
  }
  const idx = sequence.indexOf(node.id);
  if (idx === -1) return "dimmed";
  if (idx === stepIndex) return "active";
  if (idx < stepIndex) return "done";
  return "pending";
}

function computeEdgeStyle(edge, stepIndex, sequence, activeBranch) {
  const onActiveBranch = edge.branch === "main" || edge.branch === activeBranch;

  let stroke = "#3d3d3d";
  let strokeWidth = 2;
  let opacity = 1;
  let token = false;

  if (stepIndex === -1) {
    if (!onActiveBranch) {
      stroke = "#2a2a2a";
      opacity = 0.3;
    } else {
      stroke = "#3d3d3d";
      opacity = 0.75;
    }
  } else if (!onActiveBranch) {
    stroke = "#2a2a2a";
    opacity = 0.22;
  } else {
    const srcIdx = sequence.indexOf(edge.source);
    const tgtIdx = sequence.indexOf(edge.target);

    if (tgtIdx !== -1 && tgtIdx <= stepIndex) {
      stroke = "#4ade80";
      strokeWidth = 2.5;
      opacity = 1;
    } else if (srcIdx !== -1 && srcIdx <= stepIndex) {
      stroke = "#4a9eff";
      strokeWidth = 2.5;
      opacity = 1;
      token = true;
    } else {
      stroke = "#4a9eff";
      strokeWidth = 2;
      opacity = 0.65;
    }
  }

  const markerColor = opacity < 1 ? "#3a3a3a" : stroke;

  return {
    type: "token",
    style: { stroke, strokeWidth, opacity },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: markerColor,
      width: 16,
      height: 16,
    },
    data: { token },
    labelStyle: {
      fill: opacity < 1 ? "#666" : "#fff",
      opacity,
    },
  };
}

/* ─────────────────────────────────────────────
   COMPONENTE PRINCIPAL
   ───────────────────────────────────────────── */

export default function BpmnOrderExamplePage() {
  const [branch, setBranch] = useState("yes");
  const [stepIndex, setStepIndex] = useState(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState(null);

  const sequence = sequences[branch];
  const totalSteps = sequence.length;
  const isDone = stepIndex >= totalSteps - 1 && stepIndex !== -1;

  /* Nodos / edges controlados por React Flow */
  const initialNodes = useMemo(
    () =>
      baseNodes.map((n) => ({
        ...n,
        data: { ...n.data, state: "idle" },
      })),
    []
  );
  const initialEdges = useMemo(
    () =>
      baseEdges.map((e) => ({
        ...e,
        ...computeEdgeStyle(e, -1, [], "yes"),
      })),
    []
  );

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState(initialNodes);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState(initialEdges);

  /* Sincronizar estado de nodos */
  useEffect(() => {
    setRfNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: {
          ...n.data,
          state: computeNodeState(n, stepIndex, sequence, branch),
        },
      }))
    );
  }, [stepIndex, sequence, branch, setRfNodes]);

  /* Sincronizar estado de edges */
  useEffect(() => {
    setRfEdges((eds) =>
      eds.map((e) => ({
        ...e,
        ...computeEdgeStyle(e, stepIndex, sequence, branch),
      }))
    );
  }, [stepIndex, sequence, branch, setRfEdges]);

  /* Auto-avance */
  useEffect(() => {
    if (!isRunning) return;
    if (stepIndex >= totalSteps - 1) {
      setIsRunning(false);
      return;
    }
    const id = setTimeout(() => {
      setStepIndex((p) => p + 1);
    }, 1300);
    return () => clearTimeout(id);
  }, [isRunning, stepIndex, totalSteps]);

  /* Controles */
  const startSimulation = useCallback(() => {
    if (stepIndex === -1 || stepIndex >= totalSteps - 1) {
      setStepIndex(0);
    }
    setIsRunning(true);
  }, [stepIndex, totalSteps]);

  const nextStep = useCallback(() => {
    setIsRunning(false);
    setStepIndex((p) => Math.min(p + 1, totalSteps - 1));
  }, [totalSteps]);

  const reset = useCallback(() => {
    setStepIndex(-1);
    setIsRunning(false);
  }, []);

  const handleBranchChange = (newBranch) => {
    setBranch(newBranch);
    setStepIndex(-1);
    setIsRunning(false);
  };

  const handleQuiz = (ans) => {
    setQuizAnswer(ans);
    if (ans === "b") {
      handleBranchChange("no");
    }
  };

  const progressPct = stepIndex === -1 ? 0 : ((stepIndex + 1) / totalSteps) * 100;

  return (
    <div className="push-page bpmn-order-page">
      {/* HERO */}
      <header className="push-hero">
        <div className="push-hero-emoji">🍽️</div>
        <div>
          <span className="push-hero-badge">BPMN 2.0 · Ejemplo interactivo</span>
          <h1 className="push-hero-title">Atención de un pedido</h1>
        </div>
      </header>

      {/* BARRA DE CONTROL */}
      <div className="bpmn-order-controls">
        <div className="bpmn-order-progress">
          <div className="bpmn-order-progress-top">
            <span className="bpmn-order-progress-step">
              {stepIndex === -1
                ? "Sin iniciar"
                : `Paso ${stepIndex + 1} de ${totalSteps}`}
            </span>
            <span className="bpmn-order-progress-branch">
              Ruta activa:{" "}
              <strong style={{ color: branch === "yes" ? "#4ade80" : "#f87171" }}>
                {branch === "yes" ? "SÍ" : "NO"}
              </strong>
            </span>
          </div>
          <div className="bpmn-order-progress-bar">
            <div
              className="bpmn-order-progress-fill"
              style={{
                width: `${progressPct}%`,
                background: branch === "yes" ? "#4ade80" : "#f87171",
              }}
            />
          </div>
        </div>

        <div className="bpmn-order-switch-row">
          <span className="bpmn-switch-label">¿Hay ingredientes?</span>
          <div className="bpmn-switch">
            <button
              className={`bpmn-switch-btn ${branch === "yes" ? "active yes" : ""}`}
              onClick={() => handleBranchChange("yes")}
            >
              Sí
            </button>
            <button
              className={`bpmn-switch-btn ${branch === "no" ? "active no" : ""}`}
              onClick={() => handleBranchChange("no")}
            >
              No
            </button>
          </div>
        </div>

        <div className="bpmn-order-actions">
          <button
            className="sim-btn-primary"
            onClick={startSimulation}
            disabled={isRunning}
          >
            ▶ Simular pedido
          </button>
          <button
            className="sim-btn-ghost"
            onClick={nextStep}
            disabled={stepIndex >= totalSteps - 1}
          >
            ⏭ Siguiente
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            ↺ Reiniciar
          </button>
        </div>
      </div>

      {/* RESULTADO */}
      {isDone && (
        <div className={`bpmn-result-banner ${branch}`}>
          {branch === "yes" ? "✅ Pedido entregado" : "❌ Pedido cancelado"}
        </div>
      )}

      {/* DIAGRAMA */}
      <div className="bpmn-order-diagram">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.15, maxZoom: 1 }}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnScroll
          zoomOnScroll={false}
          minZoom={0.5}
          maxZoom={1.3}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* CALLOUT: ¿Por qué esto es BPMN? */}
      <div className="bpmn-callout">
        <div className="bpmn-callout-header">
          <span>💡</span>
          <strong>¿Por qué esto es BPMN?</strong>
        </div>
        <div className="bpmn-callout-grid">
          <div className="bpmn-callout-item">
            <span className="bpmn-callout-icon" style={{ color: "#4ade80" }}>○</span>
            <div>
              <strong>Evento</strong>
              <p>Marca el inicio y el fin del proceso (círculos).</p>
            </div>
          </div>
          <div className="bpmn-callout-item">
            <span className="bpmn-callout-icon" style={{ color: "#4a9eff" }}>▭</span>
            <div>
              <strong>Actividad</strong>
              <p>Tarea realizada por un rol (tarjetas).</p>
            </div>
          </div>
          <div className="bpmn-callout-item">
            <span className="bpmn-callout-icon" style={{ color: "#fbbf24" }}>◇</span>
            <div>
              <strong>Compuerta</strong>
              <p>Decisión exclusiva XOR (rombo).</p>
            </div>
          </div>
          <div className="bpmn-callout-item">
            <span className="bpmn-callout-icon" style={{ color: "#a78bfa" }}>→</span>
            <div>
              <strong>Flujo</strong>
              <p>Secuencia entre elementos (flechas).</p>
            </div>
          </div>
        </div>
      </div>

      {/* MINI QUIZ */}
      <div className="challenge bpmn-quiz">
        <div className="challenge-header">
          <span className="challenge-counter">Mini quiz</span>
        </div>
        <div className="challenge-question">
          <span>❓</span>
          Si no hay ingredientes, ¿qué paso sigue?
        </div>
        <div className="challenge-options">
          <button
            className={`challenge-option ${
              quizAnswer ? (quizAnswer === "a" ? "wrong" : "correct") : ""
            }`}
            onClick={() => handleQuiz("a")}
          >
            <span className="option-letter">A</span>
            <span className="option-text">Preparar pedido</span>
            {quizAnswer === "a" && <span className="opt-icon-bad">✗</span>}
            {quizAnswer === "b" && <span className="opt-icon-bad" style={{ opacity: 0.3 }}>✗</span>}
          </button>
          <button
            className={`challenge-option ${quizAnswer === "b" ? "correct" : ""}`}
            onClick={() => handleQuiz("b")}
          >
            <span className="option-letter">B</span>
            <span className="option-text">Informar al cliente</span>
            {quizAnswer === "b" && <span className="opt-icon-ok">✓</span>}
          </button>
        </div>
        {quizAnswer && (
          <div className="challenge-feedback">
            <span className={`feedback-badge ${quizAnswer === "b" ? "ok" : "bad"}`}>
              {quizAnswer === "b" ? "¡Correcto!" : "Incorrecto"}
            </span>
            <p className="feedback-text">
              {quizAnswer === "b"
                ? "La compuerta XOR toma la rama «No» y el flujo pasa a informar al cliente. La rama izquierda quedó atenuada automáticamente."
                : "Si no hay ingredientes no se puede preparar el pedido. La compuerta XOR debe tomar la rama «No»."}
            </p>
          </div>
        )}
      </div>

    </div>
  );
}