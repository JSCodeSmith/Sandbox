import { useState, useMemo, useEffect } from "react";
import ReactFlow, {
  Handle,
  Position,
  MarkerType,
  Background,
  Controls,
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  ConnectionMode,
} from "reactflow";
import "reactflow/dist/style.css";
import "./BpmnSwimlaneSimulatorPage.css";

/* ══════════════════════════════════════════════
   DATOS
   ══════════════════════════════════════════════ */
const LANES = [
  { id: "ac",      label: "Atención al Cliente", short: "Atención", emoji: "🧑‍🍳", color: "#4a9eff" },
  { id: "cocina",  label: "Cocina",              short: "Cocina",   emoji: "👨‍🍳", color: "#fbbf24" },
  { id: "almacen", label: "Almacén",             short: "Almacén",  emoji: "📦",   color: "#a78bfa" },
  { id: "caja",    label: "Caja",                short: "Caja",     emoji: "💵",   color: "#4ade80" },
];

const LANE_HEIGHT = 150;
const TASK_WIDTH = 130;
const TASK_HEIGHT = 80;
const TASK_Y_OFFSET = (LANE_HEIGHT - TASK_HEIGHT) / 2;
const COL_STRIDE = 160;
const COL_START = 150;

const TASKS = [
  { id: "t1",  lane: "ac",      col: 1, label: "Recibir pedido",        role: "Mesero",     duration: 1, desc: "El mesero toma el pedido del cliente y lo anota en la comanda." },
  { id: "t2",  lane: "ac",      col: 2, label: "Enviar a cocina",       role: "Mesero",     duration: 1, desc: "Registra la comanda en el sistema y la envía a cocina." },
  { id: "t3",  lane: "cocina",  col: 2, label: "Verificar ingredientes", role: "Cocinero",   duration: 2, desc: "Revisa disponibilidad de ingredientes en almacén." },
  { id: "t4",  lane: "almacen", col: 3, label: "Surtir faltantes",      role: "Almacenero", duration: 3, desc: "Entrega a cocina los ingredientes faltantes." },
  { id: "t5",  lane: "cocina",  col: 4, label: "Preparar plato",        role: "Cocinero",   duration: 5, desc: "Cocina el plato según la receta." },
  { id: "t6",  lane: "ac",      col: 4, label: "Entregar pedido",       role: "Mesero",     duration: 1, desc: "Lleva el plato al cliente en su mesa." },
  { id: "t7",  lane: "ac",      col: 5, label: "Solicitar cuenta",      role: "Mesero",     duration: 1, desc: "El cliente pide la cuenta; se prepara la orden." },
  { id: "t8",  lane: "caja",    col: 5, label: "Emitir boleta",         role: "Cajero",     duration: 1, desc: "Genera el comprobante de pago en el sistema." },
  { id: "t9",  lane: "caja",    col: 6, label: "Procesar pago",         role: "Cajero",     duration: 1, desc: "Cobra al cliente (efectivo o tarjeta)." },
  { id: "t10", lane: "ac",      col: 6, label: "Despedir cliente",      role: "Mesero",     duration: 1, desc: "Entrega boleta y se despide del cliente." },
];

const getLaneIndex = (id) => LANES.findIndex((l) => l.id === id);
const maxCol = Math.max(...TASKS.map((t) => t.col));
const LANE_WIDTH = COL_START + (maxCol - 1) * COL_STRIDE + TASK_WIDTH + 20; // 1100

/* ══════════════════════════════════════════════
   EDGES derivados
   ══════════════════════════════════════════════ */
const EDGES = TASKS.slice(0, -1).map((task, i) => {
  const next = TASKS[i + 1];
  const fromIdx = getLaneIndex(task.lane);
  const toIdx = getLaneIndex(next.lane);
  const isHandoff = task.lane !== next.lane;

  let sourceHandle, targetHandle;
  if (!isHandoff) {
    sourceHandle = "right";
    targetHandle = "left";
  } else if (fromIdx < toIdx) {
    sourceHandle = "bottom";
    targetHandle = "top";
  } else {
    sourceHandle = "top";
    targetHandle = "bottom";
  }

  return {
    id: `e-${i}`,
    source: task.id,
    target: next.id,
    sourceHandle,
    targetHandle,
    type: "sim",
    data: { handoff: isHandoff, toLane: next.lane },
  };
});

/* ══════════════════════════════════════════════
   NODOS base
   ══════════════════════════════════════════════ */
const BASE_NODES = [
  ...LANES.map((lane, idx) => ({
    id: `lane-${lane.id}`,
    type: "swimlane",
    position: { x: 0, y: idx * LANE_HEIGHT },
    data: { ...lane },
    style: { width: LANE_WIDTH, height: LANE_HEIGHT, pointerEvents: "none" },
    zIndex: 0,
    draggable: false,
    selectable: false,
    connectable: false,
  })),
  ...TASKS.map((task) => ({
    id: task.id,
    type: "swimlane-task",
    position: {
      x: COL_START + (task.col - 1) * COL_STRIDE,
      y: getLaneIndex(task.lane) * LANE_HEIGHT + TASK_Y_OFFSET,
    },
    data: {
      ...task,
      laneColor: LANES.find((l) => l.id === task.lane).color,
    },
    style: { width: TASK_WIDTH, height: TASK_HEIGHT },
    zIndex: 1,
    draggable: false,
    selectable: false,
    connectable: false,
  })),
];

/* ══════════════════════════════════════════════
   NODE COMPONENTS
   ══════════════════════════════════════════════ */
function SwimlaneNode({ data }) {
  return (
    <div
      className={`swimlane ${data.active ? "active" : ""}`}
      style={{ "--lane-color": data.color }}
    >
      <div className="swimlane-label">
        <span className="swimlane-emoji">{data.emoji}</span>
        <span className="swimlane-name">{data.label}</span>
      </div>
    </div>
  );
}

function SwimlaneTaskNode({ data }) {
  return (
    <div
      className={`swimlane-task ${data.state || "idle"}`}
      style={{ "--lane-color": data.laneColor }}
      title={data.desc}
    >
      <Handle type="source" position={Position.Top}    id="top"    className="sim-handle" />
      <Handle type="source" position={Position.Right}  id="right"  className="sim-handle" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="sim-handle" />
      <Handle type="source" position={Position.Left}   id="left"   className="sim-handle" />

      <div className="swimlane-task-meta">
        <span className="swimlane-task-role">{data.role}</span>
        <span className="swimlane-task-time">⏱ {data.duration}m</span>
      </div>
      <span className="swimlane-task-label">{data.label}</span>
      {data.state === "done" && <span className="swimlane-task-check">✓</span>}
    </div>
  );
}

/* ══════════════════════════════════════════════
   EDGE COMPONENT con token
   ══════════════════════════════════════════════ */
function SimEdge({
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
}) {
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  const isActive = data?.state === "active";
  const isHandoff = data?.handoff;
  const targetLane = LANES.find((l) => l.id === data?.toLane);

  return (
    <>
      <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} />

      {isActive && (
        <circle r="5" className="sim-token">
          <animateMotion dur="1s" repeatCount="indefinite" path={path} />
        </circle>
      )}

      {isHandoff && targetLane && (
        <EdgeLabelRenderer>
          <div
            className={`sim-handoff-label ${isActive ? "active" : ""} ${data?.state || ""}`}
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
              "--handoff-color": targetLane.color,
            }}
          >
            → {targetLane.short}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const nodeTypes = { swimlane: SwimlaneNode, "swimlane-task": SwimlaneTaskNode };
const edgeTypes = { sim: SimEdge };

/* ══════════════════════════════════════════════
   COMPONENTE PRINCIPAL
   ══════════════════════════════════════════════ */
export default function BpmnSwimlaneSimulatorPage() {
  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const totalTasks = TASKS.length;
  const isDone = stepIndex >= totalTasks - 1;
  const hasStarted = stepIndex >= 0;

  /* Auto-play */
  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= totalTasks - 1) {
      setPlaying(false);
      return;
    }
    const delay = 1500 / speed;
    const timer = setTimeout(() => setStepIndex((p) => p + 1), delay);
    return () => clearTimeout(timer);
  }, [playing, stepIndex, speed, totalTasks]);

  /* Nodes enriquecidos */
  const nodes = useMemo(
    () =>
      BASE_NODES.map((n) => {
        if (n.type === "swimlane") {
          const active = hasStarted && TASKS[stepIndex].lane === n.data.id;
          return { ...n, data: { ...n.data, active } };
        }
        const idx = TASKS.findIndex((t) => t.id === n.id);
        let state = "idle";
        if (hasStarted) {
          if (idx < stepIndex) state = "done";
          else if (idx === stepIndex) state = "active";
          else state = "pending";
        }
        return { ...n, data: { ...n.data, state } };
      }),
    [stepIndex, hasStarted]
  );

  /* Edges enriquecidos */
  const edges = useMemo(
    () =>
      EDGES.map((e, i) => {
        let state = "idle";
        if (hasStarted) {
          if (i < stepIndex) state = "done";
          else if (i === stepIndex && stepIndex < totalTasks - 1) state = "active";
          else state = "pending";
        }

        let stroke = "#3a3a3a";
        let strokeWidth = 2;
        let opacity = 0.5;

        if (state === "done") {
          stroke = "#4ade80";
          strokeWidth = 2.5;
          opacity = 0.9;
        } else if (state === "active") {
          stroke = "#4a9eff";
          strokeWidth = 2.5;
          opacity = 1;
        } else if (state === "pending") {
          opacity = 0.22;
        }

        return {
          ...e,
          style: { stroke, strokeWidth, opacity },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 14,
            height: 14,
          },
          data: { ...e.data, state },
        };
      }),
    [stepIndex, hasStarted, totalTasks]
  );

  /* Métricas */
  const handoffsCompleted = useMemo(() => {
    let c = 0;
    for (let i = 0; i < stepIndex; i++) {
      if (TASKS[i].lane !== TASKS[i + 1].lane) c++;
    }
    return c;
  }, [stepIndex]);

  const totalHandoffs = useMemo(() => {
    let c = 0;
    for (let i = 0; i < TASKS.length - 1; i++) {
      if (TASKS[i].lane !== TASKS[i + 1].lane) c++;
    }
    return c;
  }, []);

  const timeElapsed = useMemo(() => {
    let t = 0;
    for (let i = 0; i < stepIndex; i++) t += TASKS[i].duration;
    return t;
  }, [stepIndex]);

  const totalTime = useMemo(
    () => TASKS.reduce((s, t) => s + t.duration, 0),
    []
  );

  /* Handlers */
  const startSim = () => {
    if (isDone || stepIndex === -1) setStepIndex(0);
    setPlaying(true);
  };
  const pauseSim = () => setPlaying(false);
  const stepForward = () => {
    setPlaying(false);
    setStepIndex((p) => Math.min(p + 1, totalTasks - 1));
  };
  const resetSim = () => {
    setPlaying(false);
    setStepIndex(-1);
  };

  /* Panel */
  const currentTask = hasStarted ? TASKS[stepIndex] : null;
  const nextTask = !hasStarted ? TASKS[0] : null;
  const displayTask = currentTask || nextTask;
  const displayLane = displayTask
    ? LANES.find((l) => l.id === displayTask.lane)
    : LANES[0];

  const progressPct = hasStarted ? ((stepIndex + 1) / totalTasks) * 100 : 0;

  return (
    <div className="push-page bpmn-swimlane-page">
      <header className="push-hero">
        <div className="push-hero-emoji">🏊</div>
        <div>
          <span className="push-hero-badge">BPMN 2.0 · Simulador de Swimlanes</span>
          <h1 className="push-hero-title">Interacción entre departamentos</h1>
        </div>
      </header>

      {/* CONTROLES */}
      <div className="swim-controls">
        <div className="swim-controls-left">
          {playing ? (
            <button className="sim-btn-primary" onClick={pauseSim}>
              ⏸ Pausar
            </button>
          ) : (
            <button className="sim-btn-primary" onClick={startSim}>
              {isDone ? "↻ Repetir" : "▶ Simular"}
            </button>
          )}
          <button
            className="sim-btn-ghost"
            onClick={stepForward}
            disabled={isDone}
          >
            ⏭ Paso
          </button>
          <button className="sim-btn-ghost" onClick={resetSim}>
            ↺ Reiniciar
          </button>
        </div>
        <div className="swim-controls-right">
          <span className="swim-speed-label">Velocidad</span>
          <div className="swim-speed-options">
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                className={`swim-speed-btn ${speed === s ? "active" : ""}`}
                onClick={() => setSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* BANNER FIN */}
      {isDone && (
        <div className="swim-complete-banner">
          ✅ Simulación completa · {totalTime} min totales ·{" "}
          {totalHandoffs} handoffs entre departamentos
        </div>
      )}

      {/* GRID */}
      <div className="swim-grid">
        <div className="swim-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            connectionMode={ConnectionMode.Loose}
            fitView
            fitViewOptions={{ padding: 0.1 }}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            panOnScroll
            zoomOnScroll={false}
            minZoom={0.4}
            maxZoom={1.5}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        {/* PANEL */}
        <aside className="swim-panel">
          {/* Departamento actual */}
          <div
            className="swim-dept-card"
            style={{ "--lane-color": displayLane?.color || "#4a9eff" }}
          >
            <span className="swim-dept-emoji">{displayLane?.emoji}</span>
            <div className="swim-dept-info">
              <span className="swim-dept-label">
                {hasStarted ? "Departamento actual" : "Próximo departamento"}
              </span>
              <strong className="swim-dept-name">{displayLane?.label}</strong>
            </div>
            <span className="swim-dept-step">
              {hasStarted ? `${stepIndex + 1}/${totalTasks}` : `0/${totalTasks}`}
            </span>
          </div>

          {/* Barra progreso */}
          <div className="swim-progress">
            <div
              className="swim-progress-fill"
              style={{
                width: `${progressPct}%`,
                background: displayLane?.color || "#4a9eff",
              }}
            />
          </div>

          {/* Tarea */}
          {displayTask && (
            <div className="swim-task-card">
              <div className="swim-task-card-header">
                <span className="swim-task-card-tag">
                  {hasStarted ? "Tarea en curso" : "Próximo paso"}
                </span>
                <span className="swim-task-card-time">
                  ⏱ {displayTask.duration} min
                </span>
              </div>
              <strong className="swim-task-card-label">
                {displayTask.label}
              </strong>
              <span className="swim-task-card-role">
                👤 {displayTask.role}
              </span>
              <p className="swim-task-card-desc">{displayTask.desc}</p>
            </div>
          )}

          {/* Stats */}
          <div className="swim-stats">
            <div className="swim-stat">
              <span className="swim-stat-label">Handoffs</span>
              <span className="swim-stat-value">
                {handoffsCompleted}
                <span className="swim-stat-total">/{totalHandoffs}</span>
              </span>
            </div>
            <div className="swim-stat">
              <span className="swim-stat-label">Tiempo</span>
              <span className="swim-stat-value">
                {timeElapsed}
                <span className="swim-stat-total">/{totalTime} min</span>
              </span>
            </div>
          </div>

          {/* Log */}
          <div className="swim-log">
            <div className="swim-log-title">📜 Historial</div>
            {!hasStarted && (
              <div className="swim-log-empty">
                Presiona «Simular» para comenzar
              </div>
            )}
            {hasStarted &&
              TASKS.slice(0, stepIndex + 1).map((t, i) => {
                const lane = LANES.find((l) => l.id === t.lane);
                const isCurrent = i === stepIndex;
                return (
                  <div
                    key={t.id}
                    className={`swim-log-item ${isCurrent ? "current" : "done"}`}
                    style={{ "--lane-color": lane.color }}
                  >
                    <span className="swim-log-icon">
                      {isCurrent ? "▶" : "✓"}
                    </span>
                    <span className="swim-log-step">{i + 1}.</span>
                    <span className="swim-log-text">{t.label}</span>
                    <span className="swim-log-lane">{lane.short}</span>
                  </div>
                );
              })}
          </div>
        </aside>
      </div>

      <div className="swim-hint">
        💡 Los <strong>handoffs</strong> son transferencias entre departamentos.
        Observa cómo el proceso cruza los carriles y cuenta cuántas veces cambia
        de responsable.
      </div>
    </div>
  );
}