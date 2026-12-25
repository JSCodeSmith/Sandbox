import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Play,
  Square,
  Clock,
  CheckSquare,
  User,
  Cpu,
  Plus,
  Minus,
  Maximize2,
  Undo2,
  Redo2,
  Trash2,
  MousePointer2,
  Hand,
  ArrowRight,
  Download,
  Upload,
  Copy,
  Check,
  X,
  Grid3x3,
  Layers,
  BookOpen,
  Code2,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Info,
  FolderOpen,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Config & Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY = "bpmn_studio_dark_state_v1";

const NODE_META = {
  start: {
    label: "Inicio",
    category: "event",
    defaultText: "Inicio",
    w: 56,
    h: 56,
    color: "#22c55e",
    bg: "#071f12",
    desc: "Dispara el comienzo del proceso de negocio.",
  },
  intermediate: {
    label: "Intermedio",
    category: "event",
    defaultText: "Espera",
    w: 56,
    h: 56,
    color: "#f59e0b",
    bg: "#241904",
    desc: "Evento que ocurre durante el proceso (tiempo, mensaje o señal).",
  },
  end: {
    label: "Fin",
    category: "event",
    defaultText: "Fin",
    w: 56,
    h: 56,
    color: "#f43f5e",
    bg: "#26080f",
    desc: "Marca la finalización de una ruta o del proceso completo.",
  },
  task: {
    label: "Actividad",
    category: "task",
    defaultText: "Nueva tarea",
    w: 164,
    h: 72,
    color: "#a1a1aa",
    bg: "#14161c",
    desc: "Actividad estándar ejecutada dentro del flujo.",
  },
  userTask: {
    label: "Tarea Usuario",
    category: "task",
    defaultText: "Revisar solicitud",
    w: 164,
    h: 72,
    color: "#38bdf8",
    bg: "#091826",
    desc: "Requiere intervención humana mediante formulario o aprobación.",
  },
  serviceTask: {
    label: "Tarea Sistema",
    category: "task",
    defaultText: "Procesar API",
    w: 164,
    h: 72,
    color: "#a78bfa",
    bg: "#161029",
    desc: "Automatizada por un sistema, microservicio, ERP o webhook.",
  },
  gatewayXor: {
    label: "Compuerta XOR",
    category: "gateway",
    defaultText: "¿Aprobado?",
    w: 66,
    h: 66,
    color: "#fbbf24",
    bg: "#211906",
    desc: "Decisión exclusiva: solo una ruta de salida se activa.",
  },
  gatewayAnd: {
    label: "Compuerta AND",
    category: "gateway",
    defaultText: "Paralelo",
    w: 66,
    h: 66,
    color: "#2dd4bf",
    bg: "#081f1e",
    desc: "Divide o sincroniza caminos que ocurren al mismo tiempo.",
  },
  gatewayOr: {
    label: "Compuerta OR",
    category: "gateway",
    defaultText: "Inclusiva",
    w: 66,
    h: 66,
    color: "#f472b6",
    bg: "#240d1a",
    desc: "Permite activar una o varias rutas según condiciones.",
  },
};

const LANE_COLORS = [
  "#38bdf8",
  "#a78bfa",
  "#34d399",
  "#fbbf24",
  "#f472b6",
  "#fb923c",
];

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

const TEMPLATES = {
  compra: {
    name: "Aprobación de Compra",
    lanes: [
      { id: "lane-1", name: "Solicitante", x: 60, y: 40, w: 980, h: 170, color: "#38bdf8" },
      { id: "lane-2", name: "Jefatura", x: 60, y: 210, w: 980, h: 180, color: "#fbbf24" },
      { id: "lane-3", name: "Finanzas / ERP", x: 60, y: 390, w: 980, h: 180, color: "#a78bfa" },
    ],
    nodes: [
      { id: "n1", type: "start", label: "Solicitud creada", x: 155, y: 97, note: "El colaborador detecta una necesidad de compra." },
      { id: "n2", type: "userTask", label: "Registrar pedido", x: 270, y: 89, note: "Completa monto, centro de costo y justificación." },
      { id: "n3", type: "userTask", label: "Evaluar presupuesto", x: 270, y: 264, note: "Revisión de impacto en el presupuesto del área." },
      { id: "n4", type: "gatewayXor", label: "¿Aprobado?", x: 520, y: 267, note: "Decisión exclusiva de aprobación." },
      { id: "n5", type: "task", label: "Notificar rechazo", x: 660, y: 264, note: "Se informa el motivo al solicitante." },
      { id: "n6", type: "end", label: "Rechazado", x: 890, y: 272, note: "Cierre sin orden de compra." },
      { id: "n7", type: "serviceTask", label: "Emitir orden ERP", x: 471, y: 444, note: "Genera OC automática y reserva fondos." },
      { id: "n8", type: "intermediate", label: "Espera factura", x: 705, y: 452, note: "Aguarda recepción de comprobante electrónico." },
      { id: "n9", type: "serviceTask", label: "Programar pago", x: 805, y: 444, note: "Agenda transferencia al proveedor." },
      { id: "n10", type: "end", label: "Completado", x: 965, y: 452, note: "Proceso finalizado con trazabilidad." },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2", label: "", style: "ortho" },
      { id: "e2", source: "n2", target: "n3", label: "Enviar", style: "ortho" },
      { id: "e3", source: "n3", target: "n4", label: "", style: "ortho" },
      { id: "e4", source: "n4", target: "n5", label: "No", style: "ortho" },
      { id: "e5", source: "n5", target: "n6", label: "", style: "ortho" },
      { id: "e6", source: "n4", target: "n7", label: "Sí", style: "ortho" },
      { id: "e7", source: "n7", target: "n8", label: "", style: "ortho" },
      { id: "e8", source: "n8", target: "n9", label: "Recibida", style: "ortho" },
      { id: "e9", source: "n9", target: "n10", label: "", style: "ortho" },
    ],
  },
  soporte: {
    name: "Atención de Tickets TI",
    lanes: [
      { id: "lane-s1", name: "Mesa de Ayuda", x: 60, y: 40, w: 940, h: 180, color: "#34d399" },
      { id: "lane-s2", name: "Ingeniería N2", x: 60, y: 220, w: 940, h: 180, color: "#38bdf8" },
    ],
    nodes: [
      { id: "s1", type: "start", label: "Ticket recibido", x: 155, y: 102, note: "Ingreso por correo o portal." },
      { id: "s2", type: "userTask", label: "Clasificar prioridad", x: 265, y: 94, note: "Asigna severidad P1-P4." },
      { id: "s3", type: "gatewayXor", label: "¿Resuelve N1?", x: 500, y: 97, note: "Evalúa si requiere escalamiento." },
      { id: "s4", type: "task", label: "Aplicar solución", x: 645, y: 94, note: "Aplica guía de resolución estándar." },
      { id: "s5", type: "serviceTask", label: "Escalar y diagnosticar", x: 451, y: 274, note: "Ejecuta logs y análisis automático." },
      { id: "s6", type: "userTask", label: "Corregir incidencia", x: 660, y: 274, note: "Despliega parche en producción." },
      { id: "s7", type: "end", label: "Ticket cerrado", x: 890, y: 102, note: "Envía encuesta CSAT al usuario." },
    ],
    edges: [
      { id: "se1", source: "s1", target: "s2", label: "", style: "ortho" },
      { id: "se2", source: "s2", target: "s3", label: "", style: "ortho" },
      { id: "se3", source: "s3", target: "s4", label: "Sí", style: "ortho" },
      { id: "se4", source: "s3", target: "s5", label: "No", style: "ortho" },
      { id: "se5", source: "s5", target: "s6", label: "", style: "ortho" },
      { id: "se6", source: "s4", target: "s7", label: "", style: "ortho" },
      { id: "se7", source: "s6", target: "s7", label: "Validado", style: "ortho" },
    ],
  },
  onboarding: {
    name: "Onboarding Paralelo",
    lanes: [
      { id: "lane-o1", name: "Talento Humano", x: 60, y: 40, w: 940, h: 170, color: "#f472b6" },
      { id: "lane-o2", name: "Tecnología", x: 60, y: 210, w: 940, h: 170, color: "#a78bfa" },
    ],
    nodes: [
      { id: "o1", type: "start", label: "Contrato firmado", x: 155, y: 97, note: "Dispara actividades de ingreso." },
      { id: "o2", type: "gatewayAnd", label: "Abrir frentes", x: 295, y: 92, note: "Inicia tareas simultáneas." },
      { id: "o3", type: "userTask", label: "Inducción cultural", x: 435, y: 89, note: "Sesión de bienvenida e identidad." },
      { id: "o4", type: "serviceTask", label: "Crear cuentas SSO", x: 435, y: 259, note: "Provisiona correo, Slack y repos." },
      { id: "o5", type: "gatewayAnd", label: "Sincronizar", x: 675, y: 92, note: "Espera a que ambos frentes terminen." },
      { id: "o6", type: "end", label: "Listo para iniciar", x: 830, y: 97, note: "Colaborador operativo." },
    ],
    edges: [
      { id: "oe1", source: "o1", target: "o2", label: "", style: "ortho" },
      { id: "oe2", source: "o2", target: "o3", label: "", style: "ortho" },
      { id: "oe3", source: "o2", target: "o4", label: "", style: "ortho" },
      { id: "oe4", source: "o3", target: "o5", label: "", style: "ortho" },
      { id: "oe5", source: "o4", target: "o5", label: "", style: "ortho" },
      { id: "oe6", source: "o5", target: "o6", label: "", style: "ortho" },
    ],
  },
  vacio: {
    name: "Lienzo vacío",
    lanes: [
      { id: "lane-v1", name: "Departamento 1", x: 60, y: 60, w: 860, h: 200, color: "#38bdf8" },
      { id: "lane-v2", name: "Departamento 2", x: 60, y: 260, w: 860, h: 200, color: "#a78bfa" },
    ],
    nodes: [],
    edges: [],
  },
};

// ---------------------------------------------------------------------------
// Helpers: Geometry, Paths & BPMN XML Export
// ---------------------------------------------------------------------------

const uid = (prefix = "el") => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

const getNodeSize = (type) => {
  const m = NODE_META[type] || NODE_META.task;
  return { w: m.w, h: m.h };
};

const getNodeCenter = (node) => {
  const { w, h } = getNodeSize(node.type);
  return { x: node.x + w / 2, y: node.y + h / 2 };
};

const getAnchor = (node, side) => {
  const { w, h } = getNodeSize(node.type);
  if (side === "top") return { x: node.x + w / 2, y: node.y };
  if (side === "bottom") return { x: node.x + w / 2, y: node.y + h };
  if (side === "left") return { x: node.x, y: node.y + h / 2 };
  return { x: node.x + w, y: node.y + h / 2 };
};

function computeEdgeGeometry(src, tgt, style = "ortho") {
  const sc = getNodeCenter(src);
  const tc = getNodeCenter(tgt);
  const dx = tc.x - sc.x;
  const dy = tc.y - sc.y;

  let sSide = "right";
  let tSide = "left";

  if (Math.abs(dx) >= Math.abs(dy) * 0.85) {
    sSide = dx >= 0 ? "right" : "left";
    tSide = dx >= 0 ? "left" : "right";
  } else {
    sSide = dy >= 0 ? "bottom" : "top";
    tSide = dy >= 0 ? "top" : "bottom";
  }

  const p1 = getAnchor(src, sSide);
  const p2 = getAnchor(tgt, tSide);

  if (style === "bezier") {
    const dist = Math.max(48, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.42);
    const c1 = {
      x: p1.x + (sSide === "right" ? dist : sSide === "left" ? -dist : 0),
      y: p1.y + (sSide === "bottom" ? dist : sSide === "top" ? -dist : 0),
    };
    const c2 = {
      x: p2.x + (tSide === "right" ? dist : tSide === "left" ? -dist : 0),
      y: p2.y + (tSide === "bottom" ? dist : tSide === "top" ? -dist : 0),
    };
    const d = `M ${p1.x} ${p1.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`;
    const mid = {
      x: 0.125 * p1.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * p2.x,
      y: 0.125 * p1.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * p2.y,
    };
    return { d, mid, p1, p2 };
  }

  // Orthogonal routing with subtle offset so lines never hug borders
  let d = "";
  let mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

  const horizontal = sSide === "left" || sSide === "right";
  if (horizontal) {
    const midX = (p1.x + p2.x) / 2;
    d = `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
    mid = { x: midX, y: (p1.y + p2.y) / 2 };
  } else {
    const midY = (p1.y + p2.y) / 2;
    d = `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${p2.y}`;
    mid = { x: (p1.x + p2.x) / 2, y: midY };
  }
  return { d, mid, p1, p2 };
}

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function generateBpmnXml(doc) {
  const tagForType = (type) => {
    switch (type) {
      case "start":
        return "startEvent";
      case "intermediate":
        return "intermediateCatchEvent";
      case "end":
        return "endEvent";
      case "userTask":
        return "userTask";
      case "serviceTask":
        return "serviceTask";
      case "gatewayXor":
        return "exclusiveGateway";
      case "gatewayAnd":
        return "parallelGateway";
      case "gatewayOr":
        return "inclusiveGateway";
      default:
        return "task";
    }
  };

  const laneRefs = doc.lanes.map((lane) => {
    const insideNodes = doc.nodes.filter((n) => {
      const c = getNodeCenter(n);
      return c.x >= lane.x && c.x <= lane.x + lane.w && c.y >= lane.y && c.y <= lane.y + lane.h;
    });
    const refs = insideNodes
      .map((n) => `        <bpmn:flowNodeRef>${escapeXml(n.id)}</bpmn:flowNodeRef>`)
      .join("\n");
    return `      <bpmn:lane id="${escapeXml(lane.id)}" name="${escapeXml(lane.name)}">\n${refs}\n      </bpmn:lane>`;
  });

  const nodeLines = doc.nodes.map((n) => {
    const tag = tagForType(n.type);
    return `    <bpmn:${tag} id="${escapeXml(n.id)}" name="${escapeXml(n.label)}" />`;
  });

  const edgeLines = doc.edges.map((e) => {
    const nameAttr = e.label ? ` name="${escapeXml(e.label)}"` : "";
    return `    <bpmn:sequenceFlow id="${escapeXml(e.id)}"${nameAttr} sourceRef="${escapeXml(e.source)}" targetRef="${escapeXml(e.target)}" />`;
  });

  const laneShapes = doc.lanes.map(
    (l) =>
      `      <bpmndi:BPMNShape id="${escapeXml(l.id)}_di" bpmnElement="${escapeXml(l.id)}" isHorizontal="true">\n        <dc:Bounds x="${Math.round(l.x)}" y="${Math.round(l.y)}" width="${Math.round(l.w)}" height="${Math.round(l.h)}" />\n      </bpmndi:BPMNShape>`
  );

  const nodeShapes = doc.nodes.map((n) => {
    const { w, h } = getNodeSize(n.type);
    return `      <bpmndi:BPMNShape id="${escapeXml(n.id)}_di" bpmnElement="${escapeXml(n.id)}">\n        <dc:Bounds x="${Math.round(n.x)}" y="${Math.round(n.y)}" width="${w}" height="${h}" />\n      </bpmndi:BPMNShape>`;
  });

  const edgeShapes = doc.edges.map((e) => {
    const src = doc.nodes.find((n) => n.id === e.source);
    const tgt = doc.nodes.find((n) => n.id === e.target);
    if (!src || !tgt) return "";
    const sc = getNodeCenter(src);
    const tc = getNodeCenter(tgt);
    return `      <bpmndi:BPMNEdge id="${escapeXml(e.id)}_di" bpmnElement="${escapeXml(e.id)}">\n        <di:waypoint x="${Math.round(sc.x)}" y="${Math.round(sc.y)}" />\n        <di:waypoint x="${Math.round(tc.x)}" y="${Math.round(tc.y)}" />\n      </bpmndi:BPMNEdge>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="Definitions_1"
                  targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="false">
${doc.lanes.length ? `    <bpmn:laneSet id="LaneSet_1">\n${laneRefs.join("\n")}\n    </bpmn:laneSet>` : ""}
${nodeLines.join("\n")}
${edgeLines.join("\n")}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
${laneShapes.join("\n")}
${nodeShapes.join("\n")}
${edgeShapes.filter(Boolean).join("\n")}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
}

function copyTextFallback(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    });
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
  return Promise.resolve();
}

function cloneDoc(doc) {
  return {
    lanes: doc.lanes.map((l) => ({ ...l })),
    nodes: doc.nodes.map((n) => ({ ...n })),
    edges: doc.edges.map((e) => ({ ...e })),
  };
}

function loadInitialDoc() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.lanes) && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return cloneDoc(TEMPLATES.compra);
}

// ---------------------------------------------------------------------------
// Palette Icon Preview
// ---------------------------------------------------------------------------

function PaletteGlyph({ type }) {
  const m = NODE_META[type];
  if (type === "start") return <span className="w-5 h-5 rounded-full border-2" style={{ borderColor: m.color, background: m.bg }} />;
  if (type === "intermediate") {
    return (
      <span className="w-5 h-5 rounded-full border-2 flex items-center justify-center" style={{ borderColor: m.color, background: m.bg }}>
        <span className="w-3 h-3 rounded-full border" style={{ borderColor: m.color }} />
      </span>
    );
  }
  if (type === "end") return <span className="w-5 h-5 rounded-full border-[3.5px]" style={{ borderColor: m.color, background: m.bg }} />;
  if (type === "task") return <CheckSquare className="w-4 h-4" style={{ color: m.color }} />;
  if (type === "userTask") return <User className="w-4 h-4" style={{ color: m.color }} />;
  if (type === "serviceTask") return <Cpu className="w-4 h-4" style={{ color: m.color }} />;
  if (type.startsWith("gateway")) {
    const sym = type === "gatewayXor" ? "×" : type === "gatewayAnd" ? "+" : "○";
    return (
      <span
        className="w-4 h-4 rotate-45 border-[1.8px] flex items-center justify-center text-[10px] font-bold leading-none"
        style={{ borderColor: m.color, background: m.bg, color: m.color }}
      >
        <span className="-rotate-45">{sym}</span>
      </span>
    );
  }
  return <Layers className="w-4 h-4 text-sky-400" />;
}

// ---------------------------------------------------------------------------
// Main Component: BpmnPage
// ---------------------------------------------------------------------------

export default function BpmnPage() {
  const [activeTab, setActiveTab] = useState("studio"); // "studio" | "guide"
  const [doc, setDoc] = useState(loadInitialDoc);
  const [history, setHistory] = useState(() => ({ past: [], future: [] }));

  const [tool, setTool] = useState("select"); // "select" | "pan" | "connect"
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [edgeStyle, setEdgeStyle] = useState("ortho"); // "ortho" | "bezier"

  const [zoom, setZoom] = useState(0.88);
  const [pan, setPan] = useState({ x: 24, y: 18 });

  const [selection, setSelection] = useState(null); // { kind: "node"|"edge"|"lane", id }
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [editing, setEditing] = useState(null); // { kind, id, value }

  const [connectFrom, setConnectFrom] = useState(null); // { nodeId, x, y }
  const [pointerWorld, setPointerWorld] = useState({ x: 0, y: 0 });

  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [showTemplates, setShowTemplates] = useState(false);
  const [modalMode, setModalMode] = useState(null); // "xml" | "json" | "code" | null
  const [jsonInput, setJsonInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);

  // Token simulation state
  const [simActive, setSimActive] = useState(false);
  const [simNodeId, setSimNodeId] = useState(null);
  const [simChoices, setSimChoices] = useState([]);
  const [simVisited, setSimVisited] = useState([]);

  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const docBeforeDragRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // ignore storage errors
    }
  }, [doc]);

  const showToast = useCallback((msg, tone = "info") => {
    setToast({ msg, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  // History helpers
  const commitDoc = useCallback((updater, pushHistory = true) => {
    setDoc((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (pushHistory) {
        setHistory((h) => ({
          past: [...h.past.slice(-39), cloneDoc(prev)],
          future: [],
        }));
      }
      return next;
    });
  }, []);

  // Undo / Redo
  const handleUndo = useCallback(() => {
    if (!history.past.length) return;
    const prevDoc = history.past[history.past.length - 1];
    setHistory({
      past: history.past.slice(0, -1),
      future: [cloneDoc(doc), ...history.future.slice(0, 39)],
    });
    setDoc(prevDoc);
    setSelection(null);
    showToast("Acción deshecha");
  }, [doc, history, showToast]);

  const handleRedo = useCallback(() => {
    if (!history.future.length) return;
    const nextDoc = history.future[0];
    setHistory({
      past: [...history.past.slice(-39), cloneDoc(doc)],
      future: history.future.slice(1),
    });
    setDoc(nextDoc);
    setSelection(null);
    showToast("Acción rehecha");
  }, [doc, history, showToast]);

  // Coordinate helper
  const clientToWorld = useCallback(
    (clientX, clientY) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  const snap = useCallback((v) => (snapToGrid ? Math.round(v / 10) * 10 : v), [snapToGrid]);

  // Fit to view
  const handleFitView = useCallback(() => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xs = [];
    const ys = [];
    doc.lanes.forEach((l) => {
      xs.push(l.x, l.x + l.w);
      ys.push(l.y, l.y + l.h);
    });
    doc.nodes.forEach((n) => {
      const { w, h } = getNodeSize(n.type);
      xs.push(n.x, n.x + w);
      ys.push(n.y, n.y + h);
    });
    if (!xs.length) {
      setZoom(0.95);
      setPan({ x: 30, y: 30 });
      return;
    }
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const bw = Math.max(200, maxX - minX);
    const bh = Math.max(180, maxY - minY);
    const pad = 44;
    const scale = Math.min(
      1.6,
      Math.max(0.35, Math.min((rect.width - pad * 2) / bw, (rect.height - pad * 2) / bh))
    );
    setZoom(Number(scale.toFixed(2)));
    setPan({
      x: (rect.width - bw * scale) / 2 - minX * scale,
      y: (rect.height - bh * scale) / 2 - minY * scale,
    });
  }, [doc]);

  // Auto fit once on mount
  useEffect(() => {
    const t = setTimeout(handleFitView, 80);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Delete selected element
  const handleDeleteSelected = useCallback(() => {
    if (!selection) return;
    commitDoc((prev) => {
      if (selection.kind === "node") {
        return {
          ...prev,
          nodes: prev.nodes.filter((n) => n.id !== selection.id),
          edges: prev.edges.filter((e) => e.source !== selection.id && e.target !== selection.id),
        };
      }
      if (selection.kind === "edge") {
        return {
          ...prev,
          edges: prev.edges.filter((e) => e.id !== selection.id),
        };
      }
      if (selection.kind === "lane") {
        return {
          ...prev,
          lanes: prev.lanes.filter((l) => l.id !== selection.id),
        };
      }
      return prev;
    });
    setSelection(null);
    showToast("Elemento eliminado", "warn");
  }, [commitDoc, selection, showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selection) {
          e.preventDefault();
          handleDeleteSelected();
        }
      }
      if (e.key === "Escape") {
        setConnectFrom(null);
        setEditing(null);
        setTool("select");
      }
      if (e.key.toLowerCase() === "v") setTool("select");
      if (e.key.toLowerCase() === "h") setTool("pan");
      if (e.key.toLowerCase() === "c") setTool("connect");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDeleteSelected, handleRedo, handleUndo, selection]);

  // Add elements
  const addNode = useCallback(
    (type, worldPos = null) => {
      const m = NODE_META[type];
      if (!m) return;
      let pos = worldPos;
      if (!pos) {
        const rect = svgRef.current?.getBoundingClientRect();
        if (rect) {
          const center = clientToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
          pos = {
            x: snap(center.x - m.w / 2 + (Math.random() - 0.5) * 40),
            y: snap(center.y - m.h / 2 + (Math.random() - 0.5) * 40),
          };
        } else {
          pos = { x: 240, y: 140 };
        }
      }
      const newNode = {
        id: uid("n"),
        type,
        label: m.defaultText,
        x: snap(pos.x),
        y: snap(pos.y),
        note: "",
      };
      commitDoc((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
      setSelection({ kind: "node", id: newNode.id });
      setTool("select");
      showToast(`${m.label} añadido al lienzo`);
    },
    [clientToWorld, commitDoc, showToast, snap]
  );

  const addLane = useCallback(() => {
    const last = doc.lanes[doc.lanes.length - 1];
    const newLane = {
      id: uid("lane"),
      name: `Carril ${doc.lanes.length + 1}`,
      x: last ? last.x : 60,
      y: last ? last.y + last.h : 40,
      w: last ? last.w : 940,
      h: 170,
      color: LANE_COLORS[doc.lanes.length % LANE_COLORS.length],
    };
    commitDoc((prev) => ({ ...prev, lanes: [...prev.lanes, newLane] }));
    setSelection({ kind: "lane", id: newLane.id });
    showToast("Nuevo carril agregado");
  }, [commitDoc, doc.lanes, showToast]);

  const createEdge = useCallback(
    (sourceId, targetId) => {
      if (!sourceId || !targetId || sourceId === targetId) return;
      const exists = doc.edges.some((e) => e.source === sourceId && e.target === targetId);
      if (exists) {
        showToast("Esa conexión ya existe", "warn");
        return;
      }
      const srcNode = doc.nodes.find((n) => n.id === sourceId);
      const newEdge = {
        id: uid("e"),
        source: sourceId,
        target: targetId,
        label: srcNode?.type === "gatewayXor" ? "Opción" : "",
        style: edgeStyle,
      };
      commitDoc((prev) => ({ ...prev, edges: [...prev.edges, newEdge] }));
      setSelection({ kind: "edge", id: newEdge.id });
      showToast("Flujo de secuencia conectado");
    },
    [commitDoc, doc.edges, doc.nodes, edgeStyle, showToast]
  );

  // Drag & Drop from palette onto canvas
  const handlePaletteDragStart = (e, type) => {
    e.dataTransfer.setData("application/x-bpmn-type", type);
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleCanvasDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleCanvasDrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("application/x-bpmn-type");
    if (!type) return;
    if (type === "lane") {
      addLane();
      return;
    }
    const world = clientToWorld(e.clientX, e.clientY);
    const { w, h } = getNodeSize(type);
    addNode(type, { x: world.x - w / 2, y: world.y - h / 2 });
  };

  // Pointer interactions on SVG canvas
  const handleSvgPointerDown = (e) => {
    if (e.button === 1 || tool === "pan" || e.shiftKey) {
      dragRef.current = {
        kind: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      svgRef.current?.setPointerCapture?.(e.pointerId);
      return;
    }
    if (connectFrom) {
      setConnectFrom(null);
      return;
    }
    setSelection(null);
    setShowTemplates(false);
  };

  const handleSvgPointerMove = (e) => {
    const world = clientToWorld(e.clientX, e.clientY);
    setPointerWorld(world);

    const d = dragRef.current;
    if (!d) return;

    if (d.kind === "pan") {
      setPan({
        x: d.origPanX + (e.clientX - d.startX),
        y: d.origPanY + (e.clientY - d.startY),
      });
      return;
    }

    if (d.kind === "node") {
      const nx = snap(d.origX + (world.x - d.startWorldX));
      const ny = snap(d.origY + (world.y - d.startWorldY));
      setDoc((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === d.id ? { ...n, x: nx, y: ny } : n)),
      }));
      return;
    }

    if (d.kind === "laneMove") {
      const nx = snap(d.origX + (world.x - d.startWorldX));
      const ny = snap(d.origY + (world.y - d.startWorldY));
      setDoc((prev) => ({
        ...prev,
        lanes: prev.lanes.map((l) => (l.id === d.id ? { ...l, x: nx, y: ny } : l)),
      }));
      return;
    }

    if (d.kind === "laneResize") {
      const dw = world.x - d.startWorldX;
      const dh = world.y - d.startWorldY;
      setDoc((prev) => ({
        ...prev,
        lanes: prev.lanes.map((l) => {
          if (l.id !== d.id) return l;
          return {
            ...l,
            w: d.axis === "w" || d.axis === "wh" ? Math.max(360, snap(d.origW + dw)) : l.w,
            h: d.axis === "h" || d.axis === "wh" ? Math.max(110, snap(d.origH + dh)) : l.h,
          };
        }),
      }));
    }
  };

  const handleSvgPointerUp = () => {
    const d = dragRef.current;
    if (d && (d.kind === "node" || d.kind === "laneMove" || d.kind === "laneResize")) {
      if (docBeforeDragRef.current) {
        const before = JSON.stringify(docBeforeDragRef.current);
        const after = JSON.stringify(doc);
        if (before !== after) {
          setHistory((h) => ({
            past: [...h.past.slice(-39), docBeforeDragRef.current],
            future: [],
          }));
        }
        docBeforeDragRef.current = null;
      }
    }
    dragRef.current = null;
  };

  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 40) return;
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    const nextZoom = Math.min(2.0, Math.max(0.35, Number((zoom * factor).toFixed(2))));
    const worldX = (mouseX - pan.x) / zoom;
    const worldY = (mouseY - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({
      x: mouseX - worldX * nextZoom,
      y: mouseY - worldY * nextZoom,
    });
  };

  const startNodeDrag = (e, node) => {
    e.stopPropagation();
    if (tool === "connect") {
      if (!connectFrom) {
        const c = getNodeCenter(node);
        setConnectFrom({ nodeId: node.id, x: c.x, y: c.y });
      } else if (connectFrom.nodeId !== node.id) {
        createEdge(connectFrom.nodeId, node.id);
        setConnectFrom(null);
      } else {
        setConnectFrom(null);
      }
      return;
    }
    if (connectFrom) {
      createEdge(connectFrom.nodeId, node.id);
      setConnectFrom(null);
      return;
    }
    setSelection({ kind: "node", id: node.id });
    if (tool === "pan") return;
    const world = clientToWorld(e.clientX, e.clientY);
    docBeforeDragRef.current = cloneDoc(doc);
    dragRef.current = {
      kind: "node",
      id: node.id,
      startWorldX: world.x,
      startWorldY: world.y,
      origX: node.x,
      origY: node.y,
    };
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const startConnectFromPort = (e, node) => {
    e.stopPropagation();
    const c = getNodeCenter(node);
    setConnectFrom({ nodeId: node.id, x: c.x, y: c.y });
    setSelection({ kind: "node", id: node.id });
  };

  const startLaneDrag = (e, lane) => {
    e.stopPropagation();
    setSelection({ kind: "lane", id: lane.id });
    if (tool === "pan") return;
    const world = clientToWorld(e.clientX, e.clientY);
    docBeforeDragRef.current = cloneDoc(doc);
    dragRef.current = {
      kind: "laneMove",
      id: lane.id,
      startWorldX: world.x,
      startWorldY: world.y,
      origX: lane.x,
      origY: lane.y,
    };
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  const startLaneResize = (e, lane, axis) => {
    e.stopPropagation();
    setSelection({ kind: "lane", id: lane.id });
    const world = clientToWorld(e.clientX, e.clientY);
    docBeforeDragRef.current = cloneDoc(doc);
    dragRef.current = {
      kind: "laneResize",
      id: lane.id,
      axis,
      startWorldX: world.x,
      startWorldY: world.y,
      origW: lane.w,
      origH: lane.h,
    };
    svgRef.current?.setPointerCapture?.(e.pointerId);
  };

  // Inline label editing commit
  const commitEdit = () => {
    if (!editing) return;
    const val = editing.value.trim();
    if (editing.kind === "node" && val) {
      commitDoc((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === editing.id ? { ...n, label: val } : n)),
      }));
    } else if (editing.kind === "lane" && val) {
      commitDoc((prev) => ({
        ...prev,
        lanes: prev.lanes.map((l) => (l.id === editing.id ? { ...l, name: val } : l)),
      }));
    } else if (editing.kind === "edge") {
      commitDoc((prev) => ({
        ...prev,
        edges: prev.edges.map((e) => (e.id === editing.id ? { ...e, label: val } : e)),
      }));
    }
    setEditing(null);
  };

  // Template loading
  const loadTemplate = (key) => {
    const tpl = TEMPLATES[key];
    if (!tpl) return;
    commitDoc(cloneDoc(tpl));
    setSelection(null);
    setShowTemplates(false);
    stopSimulation();
    setTimeout(handleFitView, 60);
    showToast(`Plantilla cargada: ${tpl.name}`);
  };

  // Token Simulation
  const stopSimulation = () => {
    setSimActive(false);
    setSimNodeId(null);
    setSimChoices([]);
    setSimVisited([]);
  };

  const startSimulation = () => {
    const startNode = doc.nodes.find((n) => n.type === "start") || doc.nodes[0];
    if (!startNode) {
      showToast("Agrega un evento de inicio primero", "warn");
      return;
    }
    setSimActive(true);
    setSimNodeId(startNode.id);
    setSimVisited([startNode.id]);
    const outgoing = doc.edges.filter((e) => e.source === startNode.id);
    setSimChoices(outgoing);
    showToast("Simulación iniciada");
  };

  const advanceSimulation = (edge) => {
    const nextNode = doc.nodes.find((n) => n.id === edge.target);
    if (!nextNode) {
      stopSimulation();
      return;
    }
    setSimNodeId(nextNode.id);
    setSimVisited((v) => [...v, nextNode.id]);
    const outgoing = doc.edges.filter((e) => e.source === nextNode.id);
    setSimChoices(outgoing);
    if (!outgoing.length) {
      showToast(`Fin de ruta: ${nextNode.label}`);
    }
  };

  // Selected entity data for inspector
  const selectedEntity = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === "node") return doc.nodes.find((n) => n.id === selection.id) || null;
    if (selection.kind === "edge") return doc.edges.find((e) => e.id === selection.id) || null;
    if (selection.kind === "lane") return doc.lanes.find((l) => l.id === selection.id) || null;
    return null;
  }, [doc, selection]);

  const xmlOutput = useMemo(() => (modalMode === "xml" ? generateBpmnXml(doc) : ""), [doc, modalMode]);

  const handleDownloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Descargado ${filename}`);
  };

  const handleCopy = (text) => {
    copyTextFallback(text).then(() => {
      setCopied(true);
      showToast("Copiado al portapapeles");
      setTimeout(() => setCopied(false), 1600);
    });
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed.lanes) || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
        showToast("JSON inválido: faltan lanes, nodes o edges", "warn");
        return;
      }
      commitDoc(parsed);
      setModalMode(null);
      setJsonInput("");
      setTimeout(handleFitView, 60);
      showToast("Diagrama importado");
    } catch {
      showToast("Error al leer el JSON", "warn");
    }
  };

  const integrationSnippet = `// 1. Instalar bpmn-js (estándar BPMN 2.0 XML)
npm install bpmn-js

// 2. O usar @xyflow/react para flujos personalizados en React
npm install @xyflow/react

// 3. Cargar el XML exportado desde este módulo en bpmn-js:
import BpmnModeler from "bpmn-js/lib/Modeler";
import "bpmn-js/dist/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-js.css";

const modeler = new BpmnModeler({ container: "#canvas" });
await modeler.importXML(bpmnXmlString);`;

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 flex flex-col font-sans selection:bg-sky-500/30 selection:text-sky-100">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0a0b0f]/95 backdrop-blur sticky top-0 z-30">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/25 to-violet-500/20 border border-white/15 flex items-center justify-center text-lg shrink-0">
              🧭
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-zinc-400">
                <span>⚙️ Operaciones</span>
                <span className="text-zinc-600">/</span>
                <span className="text-sky-400 font-medium">bpmn-proceso</span>
              </div>
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-white truncate">
                BPMN 2.0 · Modelador Interactivo de Procesos
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* View Tabs */}
            <div className="flex items-center bg-black/60 border border-white/10 rounded-lg p-0.5">
              <button
                onClick={() => setActiveTab("studio")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1.5 ${
                  activeTab === "studio"
                    ? "bg-white/12 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Lienzo
              </button>
              <button
                onClick={() => setActiveTab("guide")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1.5 ${
                  activeTab === "guide"
                    ? "bg-white/12 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Guía &amp; Símbolos
              </button>
            </div>

            <button
              onClick={() => setModalMode("xml")}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 transition flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">BPMN XML</span>
            </button>
            <button
              onClick={() => {
                setJsonInput(JSON.stringify(doc, null, 2));
                setModalMode("json");
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10 transition flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">JSON</span>
            </button>
            <button
              onClick={() => setModalMode("code")}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 transition flex items-center gap-1.5"
              title="Integración con bpmn-js y @xyflow/react"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">bpmn-js</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {activeTab === "studio" ? (
        <div className="flex-1 flex flex-col min-h-0 h-[calc(100vh-65px)]">
          {/* Toolbar */}
          <div className="border-b border-white/10 bg-[#0d0e13] px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Toggle Left Palette */}
              <button
                onClick={() => setShowLeft((v) => !v)}
                className={`p-1.5 rounded-md border text-xs transition ${
                  showLeft
                    ? "bg-white/10 border-white/20 text-white"
                    : "bg-transparent border-white/10 text-zinc-400 hover:text-white"
                }`}
                title="Mostrar/ocultar paleta"
              >
                {showLeft ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>

              <div className="h-5 w-px bg-white/10 mx-1" />

              {/* Tools */}
              {[
                { id: "select", icon: MousePointer2, title: "Seleccionar y mover (V)" },
                { id: "pan", icon: Hand, title: "Mover lienzo (H)" },
                { id: "connect", icon: ArrowRight, title: "Conectar elementos (C)" },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTool(t.id);
                      setConnectFrom(null);
                    }}
                    className={`px-2.5 py-1.5 rounded-md border text-xs font-medium flex items-center gap-1.5 transition ${
                      tool === t.id
                        ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                        : "bg-black/40 border-white/10 text-zinc-400 hover:text-zinc-100 hover:bg-white/5"
                    }`}
                    title={t.title}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">
                      {t.id === "select" ? "Seleccionar" : t.id === "pan" ? "Mano" : "Conectar"}
                    </span>
                  </button>
                );
              })}

              <div className="h-5 w-px bg-white/10 mx-1" />

              {/* Undo / Redo / Delete */}
              <button
                onClick={handleUndo}
                disabled={!history.past.length}
                className="p-1.5 rounded-md border border-white/10 bg-black/40 text-zinc-300 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition"
                title="Deshacer (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleRedo}
                disabled={!history.future.length}
                className="p-1.5 rounded-md border border-white/10 bg-black/40 text-zinc-300 hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition"
                title="Rehacer (Ctrl+Shift+Z)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleDeleteSelected}
                disabled={!selection}
                className="p-1.5 rounded-md border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 disabled:opacity-30 disabled:cursor-not-allowed transition"
                title="Eliminar seleccionado (Supr)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div className="h-5 w-px bg-white/10 mx-1" />

              {/* Edge style & Snap */}
              <button
                onClick={() => setEdgeStyle((s) => (s === "ortho" ? "bezier" : "ortho"))}
                className="px-2 py-1.5 rounded-md border border-white/10 bg-black/40 text-[11px] text-zinc-300 hover:bg-white/10 transition"
                title="Cambiar estilo de nuevas flechas"
              >
                {edgeStyle === "ortho" ? "Flecha: Ortogonal" : "Flecha: Curva"}
              </button>
              <button
                onClick={() => setSnapToGrid((s) => !s)}
                className={`p-1.5 rounded-md border transition ${
                  snapToGrid
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : "bg-black/40 border-white/10 text-zinc-400 hover:text-zinc-200"
                }`}
                title="Ajustar a cuadrícula (10px)"
              >
                <Grid3x3 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Templates dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowTemplates((v) => !v)}
                  className="px-2.5 py-1.5 rounded-md border border-white/10 bg-black/40 text-xs text-zinc-200 hover:bg-white/10 flex items-center gap-1.5 transition"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Plantillas</span>
                </button>
                {showTemplates && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-white/15 bg-[#101218] shadow-2xl p-1.5 z-40">
                    {Object.entries(TEMPLATES).map(([key, tpl]) => (
                      <button
                        key={key}
                        onClick={() => loadTemplate(key)}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-200 hover:bg-white/10 flex items-center justify-between transition"
                      >
                        <span>{tpl.name}</span>
                        <span className="text-[10px] text-zinc-500">{tpl.nodes.length}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Simulate */}
              <button
                onClick={simActive ? stopSimulation : startSimulation}
                className={`px-2.5 py-1.5 rounded-md border text-xs font-medium flex items-center gap-1.5 transition ${
                  simActive
                    ? "bg-amber-500/20 border-amber-400/50 text-amber-200"
                    : "bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25"
                }`}
              >
                {simActive ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span className="hidden sm:inline">{simActive ? "Detener" : "Simular"}</span>
              </button>

              <div className="h-5 w-px bg-white/10 mx-1" />

              {/* Zoom Controls */}
              <div className="flex items-center bg-black/50 border border-white/10 rounded-md overflow-hidden">
                <button
                  onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                  className="p-1.5 text-zinc-300 hover:bg-white/10 transition"
                  title="Alejar"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-[11px] font-mono text-zinc-200 min-w-[46px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.1).toFixed(2))))}
                  className="p-1.5 text-zinc-300 hover:bg-white/10 transition"
                  title="Acercar"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                onClick={handleFitView}
                className="p-1.5 rounded-md border border-white/10 bg-black/40 text-zinc-300 hover:bg-white/10 transition"
                title="Encuadrar vista"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              {/* Toggle Inspector */}
              <button
                onClick={() => setShowRight((v) => !v)}
                className={`p-1.5 rounded-md border text-xs transition ${
                  showRight
                    ? "bg-white/10 border-white/20 text-white"
                    : "bg-transparent border-white/10 text-zinc-400 hover:text-white"
                }`}
                title="Mostrar/ocultar inspector"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Workspace: Palette + Canvas + Inspector */}
          <div className="flex-1 flex min-h-0 overflow-hidden relative">
            {/* Left Palette */}
            {showLeft && (
              <aside className="w-56 shrink-0 border-r border-white/10 bg-[#0b0c10] overflow-y-auto p-3 hidden sm:flex flex-col gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2 px-1">
                    Eventos
                  </p>
                  <div className="space-y-1">
                    {["start", "intermediate", "end"].map((type) => (
                      <button
                        key={type}
                        draggable
                        onDragStart={(e) => handlePaletteDragStart(e, type)}
                        onClick={() => addNode(type)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#12141b] hover:bg-white/10 border border-white/5 hover:border-white/15 flex items-center gap-2.5 text-left transition cursor-grab active:cursor-grabbing"
                      >
                        <PaletteGlyph type={type} />
                        <span className="text-xs text-zinc-200 font-medium">{NODE_META[type].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2 px-1">
                    Tareas
                  </p>
                  <div className="space-y-1">
                    {["task", "userTask", "serviceTask"].map((type) => (
                      <button
                        key={type}
                        draggable
                        onDragStart={(e) => handlePaletteDragStart(e, type)}
                        onClick={() => addNode(type)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#12141b] hover:bg-white/10 border border-white/5 hover:border-white/15 flex items-center gap-2.5 text-left transition cursor-grab active:cursor-grabbing"
                      >
                        <PaletteGlyph type={type} />
                        <span className="text-xs text-zinc-200 font-medium">{NODE_META[type].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2 px-1">
                    Compuertas
                  </p>
                  <div className="space-y-1">
                    {["gatewayXor", "gatewayAnd", "gatewayOr"].map((type) => (
                      <button
                        key={type}
                        draggable
                        onDragStart={(e) => handlePaletteDragStart(e, type)}
                        onClick={() => addNode(type)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#12141b] hover:bg-white/10 border border-white/5 hover:border-white/15 flex items-center gap-2.5 text-left transition cursor-grab active:cursor-grabbing"
                      >
                        <PaletteGlyph type={type} />
                        <span className="text-xs text-zinc-200 font-medium">{NODE_META[type].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2 px-1">
                    Contenedores
                  </p>
                  <button
                    draggable
                    onDragStart={(e) => handlePaletteDragStart(e, "lane")}
                    onClick={addLane}
                    className="w-full px-2.5 py-2 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 flex items-center gap-2.5 text-left transition cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-sky-400" />
                    <span className="text-xs text-sky-200 font-medium">Carril (Swimlane)</span>
                  </button>
                </div>

                <div className="mt-auto rounded-lg bg-black/50 border border-white/10 p-2.5 text-[11px] text-zinc-400 leading-relaxed">
                  <p className="text-zinc-200 font-medium mb-1">Atajos rápidos</p>
                  <p>• Arrastra o clic para crear</p>
                  <p>• Doble clic para editar texto</p>
                  <p>• <span className="text-zinc-200">C</span> conectar · <span className="text-zinc-200">H</span> mover lienzo</p>
                  <p>• <span className="text-zinc-200">Supr</span> borrar · <span className="text-zinc-200">Ctrl+Z</span> deshacer</p>
                </div>
              </aside>
            )}

            {/* Central Editing Canvas */}
            <main
              className="flex-1 relative overflow-hidden bg-[#050507]"
              onDragOver={handleCanvasDragOver}
              onDrop={handleCanvasDrop}
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.11) 1px, transparent 1px)",
                backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
                backgroundPosition: `${pan.x}px ${pan.y}px`,
              }}
            >
              {/* Status banner while connecting */}
              {connectFrom && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-100 text-xs flex items-center gap-2 backdrop-blur">
                  <ArrowRight className="w-3.5 h-3.5" />
                  Haz clic en otro elemento para conectar el flujo
                  <button
                    onClick={() => setConnectFrom(null)}
                    className="ml-1 text-sky-300 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Simulation floating controller */}
              {simActive && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[92%] rounded-xl bg-[#0e1017]/95 border border-emerald-500/40 shadow-2xl px-4 py-3 backdrop-blur flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs text-zinc-200 font-medium">
                      Token en:{" "}
                      <span className="text-emerald-300">
                        {doc.nodes.find((n) => n.id === simNodeId)?.label || "—"}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {simChoices.length > 0 ? (
                      simChoices.map((edge) => {
                        const tgt = doc.nodes.find((n) => n.id === edge.target);
                        return (
                          <button
                            key={edge.id}
                            onClick={() => advanceSimulation(edge)}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-100 transition flex items-center gap-1"
                          >
                            <ArrowRight className="w-3 h-3" />
                            {edge.label ? `${edge.label} → ` : ""}
                            {tgt?.label || "Siguiente"}
                          </button>
                        );
                      })
                    ) : (
                      <button
                        onClick={startSimulation}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-white/10 hover:bg-white/20 text-zinc-100 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Reiniciar
                      </button>
                    )}
                    <button
                      onClick={stopSimulation}
                      className="px-2 py-1 rounded-md text-xs text-zinc-400 hover:text-white"
                    >
                      Salir
                    </button>
                  </div>
                </div>
              )}

              {/* Toast */}
              {toast && (
                <div
                  className={`absolute top-3 right-3 z-30 px-3 py-1.5 rounded-lg text-xs font-medium border shadow-lg backdrop-blur ${
                    toast.tone === "warn"
                      ? "bg-amber-950/90 border-amber-500/40 text-amber-200"
                      : "bg-[#11131a]/95 border-white/15 text-zinc-100"
                  }`}
                >
                  {toast.msg}
                </div>
              )}

              <svg
                ref={svgRef}
                className={`w-full h-full select-none ${
                  tool === "pan"
                    ? "cursor-grab active:cursor-grabbing"
                    : tool === "connect"
                    ? "cursor-crosshair"
                    : "cursor-default"
                }`}
                onPointerDown={handleSvgPointerDown}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onWheel={handleWheel}
                style={{ touchAction: "none" }}
              >
                <defs>
                  <marker
                    id="bpmn-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
                  </marker>
                  <marker
                    id="bpmn-arrow-active"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                  </marker>
                  <marker
                    id="bpmn-arrow-sim"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
                  </marker>
                  <filter id="glow-sim" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {/* 1. Swimlanes */}
                  {doc.lanes.map((lane) => {
                    const isSel = selection?.kind === "lane" && selection.id === lane.id;
                    return (
                      <g key={lane.id}>
                        {/* Body */}
                        <rect
                          x={lane.x}
                          y={lane.y}
                          width={lane.w}
                          height={lane.h}
                          rx={6}
                          fill="#0b0d12"
                          fillOpacity={0.78}
                          stroke={isSel ? lane.color : "rgba(255,255,255,0.14)"}
                          strokeWidth={isSel ? 2 : 1}
                        />
                        {/* Header strip */}
                        <rect
                          x={lane.x}
                          y={lane.y}
                          width={40}
                          height={lane.h}
                          rx={6}
                          fill={lane.color}
                          fillOpacity={0.13}
                          stroke={isSel ? lane.color : "rgba(255,255,255,0.14)"}
                          strokeWidth={1}
                          className="cursor-move"
                          onPointerDown={(e) => startLaneDrag(e, lane)}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setEditing({ kind: "lane", id: lane.id, value: lane.name });
                          }}
                        />
                        {/* Vertical Label */}
                        <text
                          x={lane.x + 20}
                          y={lane.y + lane.h / 2}
                          transform={`rotate(-90, ${lane.x + 20}, ${lane.y + lane.h / 2})`}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#e4e4e7"
                          fontSize={12}
                          fontWeight={600}
                          letterSpacing={0.5}
                          className="pointer-events-none"
                        >
                          {lane.name}
                        </text>
                        {/* Bottom resize handle */}
                        <rect
                          x={lane.x + 48}
                          y={lane.y + lane.h - 6}
                          width={lane.w - 64}
                          height={10}
                          fill="transparent"
                          className="cursor-ns-resize"
                          onPointerDown={(e) => startLaneResize(e, lane, "h")}
                        />
                        {/* Right resize handle */}
                        <rect
                          x={lane.x + lane.w - 6}
                          y={lane.y + 10}
                          width={10}
                          height={lane.h - 24}
                          fill="transparent"
                          className="cursor-ew-resize"
                          onPointerDown={(e) => startLaneResize(e, lane, "w")}
                        />
                        {/* Corner resize grip */}
                        <g
                          className="cursor-nwse-resize"
                          onPointerDown={(e) => startLaneResize(e, lane, "wh")}
                        >
                          <rect
                            x={lane.x + lane.w - 16}
                            y={lane.y + lane.h - 16}
                            width={16}
                            height={16}
                            fill="transparent"
                          />
                          <path
                            d={`M ${lane.x + lane.w - 11} ${lane.y + lane.h - 4} L ${lane.x + lane.w - 4} ${lane.y + lane.h - 11} M ${lane.x + lane.w - 7} ${lane.y + lane.h - 4} L ${lane.x + lane.w - 4} ${lane.y + lane.h - 7}`}
                            stroke={isSel ? lane.color : "rgba(255,255,255,0.28)"}
                            strokeWidth={1.5}
                            strokeLinecap="round"
                          />
                        </g>
                      </g>
                    );
                  })}

                  {/* 2. Sequence Flows (Edges) */}
                  {doc.edges.map((edge) => {
                    const src = doc.nodes.find((n) => n.id === edge.source);
                    const tgt = doc.nodes.find((n) => n.id === edge.target);
                    if (!src || !tgt) return null;
                    const { d, mid } = computeEdgeGeometry(src, tgt, edge.style || "ortho");
                    const isSel = selection?.kind === "edge" && selection.id === edge.id;
                    const isSimEdge = simActive && simVisited.includes(edge.source) && simVisited.includes(edge.target);
                    const strokeColor = isSimEdge ? "#34d399" : isSel ? "#38bdf8" : "#64748b";
                    const marker = isSimEdge
                      ? "url(#bpmn-arrow-sim)"
                      : isSel
                      ? "url(#bpmn-arrow-active)"
                      : "url(#bpmn-arrow)";

                    return (
                      <g
                        key={edge.id}
                        className="cursor-pointer"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelection({ kind: "edge", id: edge.id });
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditing({ kind: "edge", id: edge.id, value: edge.label || "" });
                        }}
                      >
                        {/* Hit target */}
                        <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                        <path
                          d={d}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={isSel || isSimEdge ? 2.6 : 1.9}
                          markerEnd={marker}
                          strokeLinejoin="round"
                        />
                        {edge.label && (
                          <g>
                            <rect
                              x={mid.x - Math.max(22, edge.label.length * 4.2 + 10)}
                              y={mid.y - 11}
                              width={Math.max(44, edge.label.length * 8.4 + 20)}
                              height={22}
                              rx={6}
                              fill="#0a0c12"
                              stroke={isSel ? "#38bdf8" : "rgba(255,255,255,0.18)"}
                              strokeWidth={1}
                            />
                            <text
                              x={mid.x}
                              y={mid.y + 0.5}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#e4e4e7"
                              fontSize={11}
                              fontWeight={500}
                            >
                              {edge.label}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Live connection preview */}
                  {connectFrom && (
                    <line
                      x1={connectFrom.x}
                      y1={connectFrom.y}
                      x2={pointerWorld.x}
                      y2={pointerWorld.y}
                      stroke="#38bdf8"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      markerEnd="url(#bpmn-arrow-active)"
                      className="pointer-events-none"
                    />
                  )}

                  {/* 3. BPMN Nodes */}
                  {doc.nodes.map((node) => {
                    const meta = NODE_META[node.type] || NODE_META.task;
                    const { w, h } = getNodeSize(node.type);
                    const isSel = selection?.kind === "node" && selection.id === node.id;
                    const isHover = hoveredNodeId === node.id;
                    const isSimCurrent = simActive && simNodeId === node.id;
                    const cx = node.x + w / 2;
                    const cy = node.y + h / 2;
                    const showPorts = isSel || isHover || tool === "connect";

                    return (
                      <g
                        key={node.id}
                        className="cursor-move"
                        onPointerDown={(e) => startNodeDrag(e, node)}
                        onPointerEnter={() => setHoveredNodeId(node.id)}
                        onPointerLeave={() => setHoveredNodeId(null)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditing({ kind: "node", id: node.id, value: node.label });
                        }}
                        filter={isSimCurrent ? "url(#glow-sim)" : undefined}
                      >
                        {/* Selection outline */}
                        {isSel && (
                          <rect
                            x={node.x - 6}
                            y={node.y - 6}
                            width={w + 12}
                            height={h + 12}
                            rx={meta.category === "event" ? 40 : 12}
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth={1.4}
                            strokeDasharray="4 3"
                          />
                        )}

                        {/* Events */}
                        {meta.category === "event" && (
                          <g>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={w / 2}
                              fill={meta.bg}
                              stroke={isSimCurrent ? "#34d399" : meta.color}
                              strokeWidth={node.type === "end" ? 4.5 : 2.5}
                            />
                            {node.type === "intermediate" && (
                              <circle
                                cx={cx}
                                cy={cy}
                                r={w / 2 - 5.5}
                                fill="none"
                                stroke={meta.color}
                                strokeWidth={1.6}
                              />
                            )}
                            {node.type === "intermediate" && (
                              <Clock
                                x={cx - 8}
                                y={cy - 8}
                                width={16}
                                height={16}
                                color={meta.color}
                              />
                            )}
                            <text
                              x={cx}
                              y={node.y + h + 16}
                              textAnchor="middle"
                              fill="#e4e4e7"
                              fontSize={11.5}
                              fontWeight={500}
                            >
                              {node.label}
                            </text>
                          </g>
                        )}

                        {/* Tasks */}
                        {meta.category === "task" && (
                          <g>
                            <rect
                              x={node.x}
                              y={node.y}
                              width={w}
                              height={h}
                              rx={10}
                              fill={meta.bg}
                              stroke={isSimCurrent ? "#34d399" : isSel ? "#38bdf8" : meta.color}
                              strokeWidth={isSimCurrent ? 2.5 : 1.7}
                            />
                            {/* Badge icon */}
                            {node.type === "userTask" && (
                              <User x={node.x + 10} y={node.y + 9} width={14} height={14} color={meta.color} />
                            )}
                            {node.type === "serviceTask" && (
                              <Cpu x={node.x + 10} y={node.y + 9} width={14} height={14} color={meta.color} />
                            )}
                            {node.type === "task" && (
                              <CheckSquare x={node.x + 10} y={node.y + 9} width={14} height={14} color={meta.color} />
                            )}
                            <text
                              x={cx}
                              y={cy + 6}
                              textAnchor="middle"
                              fill="#f4f4f5"
                              fontSize={12.5}
                              fontWeight={500}
                            >
                              {node.label.length > 22 ? `${node.label.slice(0, 21)}…` : node.label}
                            </text>
                            <text
                              x={node.x + 28}
                              y={node.y + 20}
                              fill={meta.color}
                              fontSize={9.5}
                              fontWeight={600}
                              letterSpacing={0.3}
                            >
                              {meta.label.toUpperCase()}
                            </text>
                          </g>
                        )}

                        {/* Gateways */}
                        {meta.category === "gateway" && (
                          <g>
                            <polygon
                              points={`${cx},${node.y} ${node.x + w},${cy} ${cx},${node.y + h} ${node.x},${cy}`}
                              fill={meta.bg}
                              stroke={isSimCurrent ? "#34d399" : meta.color}
                              strokeWidth={2.2}
                              strokeLinejoin="round"
                            />
                            {node.type === "gatewayXor" && (
                              <text
                                x={cx}
                                y={cy + 1}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill={meta.color}
                                fontSize={26}
                                fontWeight={700}
                              >
                                ×
                              </text>
                            )}
                            {node.type === "gatewayAnd" && (
                              <text
                                x={cx}
                                y={cy + 1}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill={meta.color}
                                fontSize={26}
                                fontWeight={700}
                              >
                                +
                              </text>
                            )}
                            {node.type === "gatewayOr" && (
                              <circle
                                cx={cx}
                                cy={cy}
                                r={11}
                                fill="none"
                                stroke={meta.color}
                                strokeWidth={3}
                              />
                            )}
                            <text
                              x={cx}
                              y={node.y + h + 16}
                              textAnchor="middle"
                              fill="#e4e4e7"
                              fontSize={11.5}
                              fontWeight={500}
                            >
                              {node.label}
                            </text>
                          </g>
                        )}

                        {/* Quick Connection Port Dots */}
                        {showPorts &&
                          ["right", "bottom", "left", "top"].map((side) => {
                            const pt = getAnchor(node, side);
                            return (
                              <circle
                                key={side}
                                cx={pt.x}
                                cy={pt.y}
                                r={5.5}
                                fill="#0ea5e9"
                                stroke="#050507"
                                strokeWidth={1.8}
                                className="cursor-crosshair"
                                onPointerDown={(e) => startConnectFromPort(e, node)}
                              />
                            );
                          })}
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* Inline Text Editor Overlay */}
              {editing && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
                  <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#0f1117] p-4 shadow-2xl">
                    <p className="text-xs font-semibold text-zinc-200 mb-2">
                      Editar etiqueta ({editing.kind === "lane" ? "Carril" : editing.kind === "edge" ? "Flujo" : "Elemento"})
                    </p>
                    <input
                      autoFocus
                      value={editing.value}
                      onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitEdit();
                        if (e.key === "Escape") setEditing(null);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                    <div className="flex justify-end gap-2 mt-3">
                      <button
                        onClick={() => setEditing(null)}
                        className="px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={commitEdit}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-500 hover:bg-sky-400 text-black"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Mobile Quick-Add Bar */}
              <div className="sm:hidden absolute bottom-2 left-2 right-2 z-10 flex items-center gap-1.5 overflow-x-auto bg-[#0d0e14]/95 border border-white/10 rounded-xl p-1.5 backdrop-blur">
                {["start", "userTask", "serviceTask", "gatewayXor", "intermediate", "end"].map((type) => (
                  <button
                    key={type}
                    onClick={() => addNode(type)}
                    className="shrink-0 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 flex items-center gap-1.5 text-[11px] text-zinc-200"
                  >
                    <PaletteGlyph type={type} />
                    {NODE_META[type].label.split(" ")[0]}
                  </button>
                ))}
                <button
                  onClick={addLane}
                  className="shrink-0 px-2 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center gap-1 text-[11px] text-sky-200"
                >
                  <Layers className="w-3.5 h-3.5" /> Carril
                </button>
              </div>
            </main>

            {/* Right Inspector Panel */}
            {showRight && (
              <aside className="w-64 shrink-0 border-l border-white/10 bg-[#0b0c10] overflow-y-auto p-3.5 hidden md:flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Propiedades
                  </span>
                  {selectedEntity && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">
                      {selection.kind === "node"
                        ? "Nodo"
                        : selection.kind === "lane"
                        ? "Carril"
                        : "Flujo"}
                    </span>
                  )}
                </div>

                {!selectedEntity ? (
                  <div className="rounded-xl border border-white/10 bg-[#111319] p-3.5 text-xs text-zinc-400 space-y-2.5">
                    <div className="flex items-center gap-2 text-zinc-200 font-medium">
                      <Info className="w-4 h-4 text-sky-400" />
                      Resumen del modelo
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center pt-1">
                      <div className="rounded-lg bg-black/50 border border-white/5 py-2">
                        <div className="text-base font-semibold text-white">{doc.lanes.length}</div>
                        <div className="text-[10px] text-zinc-500">Carriles</div>
                      </div>
                      <div className="rounded-lg bg-black/50 border border-white/5 py-2">
                        <div className="text-base font-semibold text-white">{doc.nodes.length}</div>
                        <div className="text-[10px] text-zinc-500">Nodos</div>
                      </div>
                      <div className="rounded-lg bg-black/50 border border-white/5 py-2">
                        <div className="text-base font-semibold text-white">{doc.edges.length}</div>
                        <div className="text-[10px] text-zinc-500">Flujos</div>
                      </div>
                    </div>
                    <p className="leading-relaxed text-[11px] text-zinc-500 pt-1">
                      Selecciona cualquier evento, tarea, compuerta, flecha o carril en el lienzo para editar sus propiedades.
                    </p>
                  </div>
                ) : selection.kind === "node" ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Etiqueta</label>
                      <input
                        value={selectedEntity.label}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            nodes: prev.nodes.map((n) =>
                              n.id === selectedEntity.id ? { ...n, label: v } : n
                            ),
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Tipo BPMN</label>
                      <select
                        value={selectedEntity.type}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          commitDoc((prev) => ({
                            ...prev,
                            nodes: prev.nodes.map((n) =>
                              n.id === selectedEntity.id ? { ...n, type: nextType } : n
                            ),
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/15 text-xs text-zinc-100 focus:outline-none focus:border-sky-400"
                      >
                        {Object.entries(NODE_META).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Notas / Regla</label>
                      <textarea
                        rows={3}
                        value={selectedEntity.note || ""}
                        placeholder="Describe criterios, SLA o responsable..."
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            nodes: prev.nodes.map((n) =>
                              n.id === selectedEntity.id ? { ...n, note: v } : n
                            ),
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/15 text-xs text-zinc-200 focus:outline-none focus:border-sky-400 resize-none"
                      />
                    </div>
                    <button
                      onClick={() => {
                        const c = getNodeCenter(selectedEntity);
                        setConnectFrom({ nodeId: selectedEntity.id, x: c.x, y: c.y });
                        setTool("connect");
                      }}
                      className="w-full py-2 rounded-lg text-xs font-medium bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 flex items-center justify-center gap-1.5 transition"
                    >
                      <ArrowRight className="w-3.5 h-3.5" /> Conectar desde aquí
                    </button>
                    <button
                      onClick={handleDeleteSelected}
                      className="w-full py-2 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 flex items-center justify-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar elemento
                    </button>
                  </div>
                ) : selection.kind === "edge" ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Etiqueta de condición</label>
                      <input
                        value={selectedEntity.label || ""}
                        placeholder="Ej: Sí, No, Aprobado"
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            edges: prev.edges.map((ed) =>
                              ed.id === selectedEntity.id ? { ...ed, label: v } : ed
                            ),
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Trazado</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: "ortho", label: "Ortogonal" },
                          { id: "bezier", label: "Curva" },
                        ].map((s) => (
                          <button
                            key={s.id}
                            onClick={() =>
                              commitDoc((prev) => ({
                                ...prev,
                                edges: prev.edges.map((ed) =>
                                  ed.id === selectedEntity.id ? { ...ed, style: s.id } : ed
                                ),
                              }))
                            }
                            className={`py-1.5 rounded-lg text-xs border transition ${
                              (selectedEntity.style || "ortho") === s.id
                                ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                                : "bg-black/40 border-white/10 text-zinc-400"
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={handleDeleteSelected}
                      className="w-full py-2 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 flex items-center justify-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar flujo
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Nombre del carril</label>
                      <input
                        value={selectedEntity.name}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDoc((prev) => ({
                            ...prev,
                            lanes: prev.lanes.map((l) =>
                              l.id === selectedEntity.id ? { ...l, name: v } : l
                            ),
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Alto ({Math.round(selectedEntity.h)}px)
                      </label>
                      <input
                        type="range"
                        min={110}
                        max={420}
                        step={10}
                        value={selectedEntity.h}
                        onChange={(e) => {
                          const h = Number(e.target.value);
                          setDoc((prev) => ({
                            ...prev,
                            lanes: prev.lanes.map((l) =>
                              l.id === selectedEntity.id ? { ...l, h } : l
                            ),
                          }));
                        }}
                        className="w-full accent-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Color identificador</label>
                      <div className="flex items-center gap-2">
                        {LANE_COLORS.map((c) => (
                          <button
                            key={c}
                            onClick={() =>
                              commitDoc((prev) => ({
                                ...prev,
                                lanes: prev.lanes.map((l) =>
                                  l.id === selectedEntity.id ? { ...l, color: c } : l
                                ),
                              }))
                            }
                            className={`w-6 h-6 rounded-full border-2 transition ${
                              selectedEntity.color === c ? "border-white scale-110" : "border-transparent"
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={handleDeleteSelected}
                      className="w-full py-2 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 flex items-center justify-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar carril
                    </button>
                  </div>
                )}

                <div className="mt-auto pt-3 border-t border-white/10 text-[11px] text-zinc-500 space-y-1">
                  <div className="flex items-center justify-between">
                    <span>Historial</span>
                    <span className="font-mono text-zinc-300">
                      {history.past.length} atrás · {history.future.length} adelante
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Guardado</span>
                    <span className="text-emerald-400">Local automático</span>
                  </div>
                </div>
              </aside>
            )}
          </div>
        </div>
      ) : (
        /* Guide & Symbols Tab */
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
          <section className="rounded-2xl border border-white/10 bg-[#0d0e14] p-6 space-y-3">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Estándar BPMN 2.0
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
              Notación visual para modelar procesos claros
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-3xl">
              BPMN (Business Process Model and Notation) unifica el lenguaje entre negocio, operaciones y tecnología. Usa carriles para asignar responsables, eventos para marcar estados, tareas para ejecutar trabajo y compuertas para controlar decisiones.
            </p>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(NODE_META).map(([key, m]) => (
              <div
                key={key}
                className="rounded-xl border border-white/10 bg-[#0c0d12] p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <PaletteGlyph type={key} />
                    <h3 className="text-sm font-semibold text-white">{m.label}</h3>
                  </div>
                  <span
                    className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    style={{
                      color: m.color,
                      borderColor: `${m.color}44`,
                      backgroundColor: `${m.color}14`,
                    }}
                  >
                    {m.category === "event"
                      ? "Evento"
                      : m.category === "task"
                      ? "Tarea"
                      : "Compuerta"}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#0d0e14] p-6 space-y-3">
            <h3 className="text-base font-semibold text-white">
              Integración con bpmn-js o @xyflow/react
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Este componente funciona de forma autónoma sin dependencias pesadas. Cuando quieras conectar el motor oficial XML de <code className="text-sky-300">bpmn-js</code> o flujos personalizados con <code className="text-violet-300">@xyflow/react</code>, exporta el archivo <code className="text-emerald-300">.bpmn</code> desde el botón superior e impórtalo directamente:
            </p>
            <pre className="rounded-xl bg-black border border-white/10 p-4 text-xs text-zinc-300 overflow-x-auto leading-relaxed">
              <code>{integrationSnippet}</code>
            </pre>
          </section>
        </div>
      )}

      {/* Modals: XML / JSON / Integration */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0e1016] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                {modalMode === "xml"
                  ? "Exportar estándar BPMN 2.0 XML"
                  : modalMode === "json"
                  ? "Importar / Exportar JSON"
                  : "Integración con bpmn-js / @xyflow/react"}
              </h3>
              <button
                onClick={() => setModalMode(null)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {modalMode === "xml" && (
                <>
                  <p className="text-xs text-zinc-400">
                    XML compatible con <code className="text-sky-300">bpmn-js</code>, Camunda Modeler y herramientas BPMN 2.0 estándar.
                  </p>
                  <pre className="rounded-xl bg-black border border-white/10 p-3.5 text-[11px] font-mono text-zinc-300 overflow-x-auto max-h-80">
                    {xmlOutput}
                  </pre>
                </>
              )}
              {modalMode === "json" && (
                <>
                  <p className="text-xs text-zinc-400">
                    Copia este JSON para respaldar tu diagrama o pega uno válido para cargarlo en el lienzo.
                  </p>
                  <textarea
                    rows={12}
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    className="w-full rounded-xl bg-black border border-white/15 p-3 text-[11px] font-mono text-zinc-200 focus:outline-none focus:border-sky-400"
                  />
                </>
              )}
              {modalMode === "code" && (
                <>
                  <p className="text-xs text-zinc-400">
                    Usa este patrón dentro de tu proyecto React para enlazar el XML generado con <code className="text-sky-300">bpmn-js</code> o <code className="text-violet-300">@xyflow/react</code>.
                  </p>
                  <pre className="rounded-xl bg-black border border-white/10 p-4 text-xs font-mono text-zinc-300 overflow-x-auto">
                    {integrationSnippet}
                  </pre>
                </>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-end gap-2">
              {modalMode === "xml" && (
                <>
                  <button
                    onClick={() => handleCopy(xmlOutput)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-zinc-100 flex items-center gap-1.5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    Copiar XML
                  </button>
                  <button
                    onClick={() => handleDownloadFile(xmlOutput, "proceso-bpmn.bpmn", "application/xml")}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-500 hover:bg-sky-400 text-black flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar .bpmn
                  </button>
                </>
              )}
              {modalMode === "json" && (
                <>
                  <button
                    onClick={() => handleCopy(jsonInput)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-zinc-100 flex items-center gap-1.5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    Copiar
                  </button>
                  <button
                    onClick={handleImportJson}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500 hover:bg-emerald-400 text-black"
                  >
                    Cargar en lienzo
                  </button>
                </>
              )}
              {modalMode === "code" && (
                <button
                  onClick={() => handleCopy(integrationSnippet)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-500 hover:bg-violet-400 text-black flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copiar código
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}