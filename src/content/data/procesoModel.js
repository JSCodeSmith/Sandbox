export const PROCESO_INICIAL = {
  id: "proceso-pedido-cliente",
  nombre: "Atención y despacho de pedido",
  roles: [
    { id: "ventas", nombre: "Ventas", color: "#60a5fa" },
    { id: "operaciones", nombre: "Operaciones", color: "#fb923c" },
  ],
  nodos: [
    {
      id: "cf-inicio",
      tipo: "inicio",
      label: "Pedido del cliente",
      rol: null,
      duracionMs: 650,
    },
    {
      id: "cf-recibir",
      tipo: "tarea",
      label: "Recibir pedido",
      rol: "Ventas",
      duracionMs: 850,
    },
    {
      id: "cf-stock",
      tipo: "decision",
      label: "¿Stock disponible?",
      rol: "Ventas",
      salida: "Sí",
      reglaId: "stock_disponible",
      duracionMs: 750,
    },
    {
      id: "cf-preparar",
      tipo: "tarea",
      label: "Reservar y preparar",
      rol: "Operaciones",
      duracionMs: 950,
    },
    {
      id: "cf-fin",
      tipo: "fin",
      label: "Pedido entregado",
      rol: null,
      duracionMs: 600,
    },
  ],
  ramas: [
    {
      id: "rama-sin-stock",
      desde: "cf-stock",
      condicion: "No",
      etiqueta: "No",
      nivel: 1,
      nodos: [
        {
          id: "cf-comprar",
          tipo: "tarea",
          label: "Comprar a proveedor",
          rol: "Operaciones",
          duracionMs: 1050,
        },
      ],
      vuelveA: "cf-preparar",
      etiquetaRetorno: "↺ ya hay stock",
    },
  ],
  reglas: {
    stock_disponible: {
      nombre: "Validación de stock y urgencia",
      campo: "stockDisponible",
      operador: "==",
      valor: true,
      ramaSi: "Si",
      ramaNo: "No",
    },
  },
  contexto: {
    stockDisponible: false,
    montoPedido: 1450,
    prioridad: "normal",
  },
};

export const BPMN_XML_PEDIDO = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="Definitions_Pedido"
                  targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Proceso_Pedido_Cliente" isExecutable="false">
    <bpmn:startEvent id="cf-inicio" name="Pedido del cliente">
      <bpmn:outgoing>Flow_1</bpmn:outgoing>
    </bpmn:startEvent>
    <bpmn:task id="cf-recibir" name="Recibir pedido">
      <bpmn:incoming>Flow_1</bpmn:incoming>
      <bpmn:outgoing>Flow_2</bpmn:outgoing>
    </bpmn:task>
    <bpmn:exclusiveGateway id="cf-stock" name="¿Stock disponible?">
      <bpmn:incoming>Flow_2</bpmn:incoming>
      <bpmn:outgoing>Flow_Si</bpmn:outgoing>
      <bpmn:outgoing>Flow_No</bpmn:outgoing>
    </bpmn:exclusiveGateway>
    <bpmn:task id="cf-comprar" name="Comprar a proveedor">
      <bpmn:incoming>Flow_No</bpmn:incoming>
      <bpmn:outgoing>Flow_Retorno</bpmn:outgoing>
    </bpmn:task>
    <bpmn:task id="cf-preparar" name="Reservar y preparar">
      <bpmn:incoming>Flow_Si</bpmn:incoming>
      <bpmn:incoming>Flow_Retorno</bpmn:incoming>
      <bpmn:outgoing>Flow_4</bpmn:outgoing>
    </bpmn:task>
    <bpmn:endEvent id="cf-fin" name="Pedido entregado">
      <bpmn:incoming>Flow_4</bpmn:incoming>
    </bpmn:endEvent>

    <bpmn:sequenceFlow id="Flow_1" sourceRef="cf-inicio" targetRef="cf-recibir" />
    <bpmn:sequenceFlow id="Flow_2" sourceRef="cf-recibir" targetRef="cf-stock" />
    <bpmn:sequenceFlow id="Flow_Si" name="Sí" sourceRef="cf-stock" targetRef="cf-preparar" />
    <bpmn:sequenceFlow id="Flow_No" name="No" sourceRef="cf-stock" targetRef="cf-comprar" />
    <bpmn:sequenceFlow id="Flow_Retorno" name="↺ ya hay stock" sourceRef="cf-comprar" targetRef="cf-preparar" />
    <bpmn:sequenceFlow id="Flow_4" sourceRef="cf-preparar" targetRef="cf-fin" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_Pedido">
    <bpmndi:BPMNPlane id="BPMNPlane_Pedido" bpmnElement="Proceso_Pedido_Cliente">
      <bpmndi:BPMNShape id="Shape_cf-inicio" bpmnElement="cf-inicio">
        <dc:Bounds x="70" y="110" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_cf-recibir" bpmnElement="cf-recibir">
        <dc:Bounds x="160" y="88" width="126" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_cf-stock" bpmnElement="cf-stock" isMarkerVisible="true">
        <dc:Bounds x="340" y="103" width="50" height="50" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_cf-comprar" bpmnElement="cf-comprar">
        <dc:Bounds x="435" y="220" width="140" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_cf-preparar" bpmnElement="cf-preparar">
        <dc:Bounds x="625" y="88" width="140" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_cf-fin" bpmnElement="cf-fin">
        <dc:Bounds x="825" y="110" width="36" height="36" />
      </bpmndi:BPMNShape>

      <bpmndi:BPMNEdge id="Edge_Flow_1" bpmnElement="Flow_1">
        <di:waypoint x="106" y="128" />
        <di:waypoint x="160" y="128" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Edge_Flow_2" bpmnElement="Flow_2">
        <di:waypoint x="286" y="128" />
        <di:waypoint x="340" y="128" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Edge_Flow_Si" bpmnElement="Flow_Si">
        <di:waypoint x="390" y="128" />
        <di:waypoint x="625" y="128" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Edge_Flow_No" bpmnElement="Flow_No">
        <di:waypoint x="365" y="153" />
        <di:waypoint x="365" y="260" />
        <di:waypoint x="435" y="260" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Edge_Flow_Retorno" bpmnElement="Flow_Retorno">
        <di:waypoint x="575" y="260" />
        <di:waypoint x="695" y="260" />
        <di:waypoint x="695" y="168" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Edge_Flow_4" bpmnElement="Flow_4">
        <di:waypoint x="765" y="128" />
        <di:waypoint x="825" y="128" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

export function evaluarRegla(regla, contexto) {
  if (!regla) return "Si";
  const actual = contexto[regla.campo];
  let cumple = false;
  switch (regla.operador) {
    case "==":
      cumple = String(actual) === String(regla.valor);
      break;
    case "!=":
      cumple = String(actual) !== String(regla.valor);
      break;
    case ">":
      cumple = Number(actual) > Number(regla.valor);
      break;
    case "<":
      cumple = Number(actual) < Number(regla.valor);
      break;
    case ">=":
      cumple = Number(actual) >= Number(regla.valor);
      break;
    case "<=":
      cumple = Number(actual) <= Number(regla.valor);
      break;
    default:
      cumple = Boolean(actual);
  }
  return cumple ? regla.ramaSi || "Si" : regla.ramaNo || "No";
}

export function construirPlanEjecucion(proceso, contexto) {
  const pasos = [];
  const reglaStock = proceso.reglas?.stock_disponible;
  const decisionStock = evaluarRegla(reglaStock, contexto);

  for (const nodo of proceso.nodos) {
    pasos.push({
      ...nodo,
      decisionTomada: nodo.tipo === "decision" ? decisionStock : null,
    });

    if (nodo.tipo === "decision") {
      const ramaElegida = (proceso.ramas || []).find(
        (r) => r.desde === nodo.id && r.condicion === decisionStock,
      );
      if (ramaElegida && Array.isArray(ramaElegida.nodos)) {
        for (const rNodo of ramaElegida.nodos) {
          pasos.push({
            ...rNodo,
            esRama: true,
            condicionOrigen: decisionStock,
          });
        }
      }
    }
  }
  return { pasos, decisionStock };
}

export function convertirProcesoAFlow(
  proceso,
  { nodoActivo, completados = [] },
) {
  const nodes = [];
  const edges = [];

  proceso.nodos.forEach((nodo, idx) => {
    const esActivo = nodo.id === nodoActivo;
    const esCompletado = completados.includes(nodo.id);
    const yBase = nodo.rol === "Operaciones" ? 150 : 40;

    nodes.push({
      id: nodo.id,
      position: { x: idx * 210, y: yBase },
      data: {
        label: `${nodo.label}${nodo.rol ? ` · ${nodo.rol}` : ""}`,
      },
      className: esActivo
        ? "flow-node flow-node--active"
        : esCompletado
          ? "flow-node flow-node--done"
          : "flow-node",
    });

    const siguiente = proceso.nodos[idx + 1];
    if (siguiente) {
      edges.push({
        id: `edge-${nodo.id}-${siguiente.id}`,
        source: nodo.id,
        target: siguiente.id,
        label: nodo.salida || undefined,
        animated:
          esActivo ||
          (completados.includes(nodo.id) && completados.includes(siguiente.id)),
      });
    }
  });

  (proceso.ramas || []).forEach((rama, rIdx) => {
    let prevId = rama.desde;
    rama.nodos.forEach((rNodo, nIdx) => {
      const esActivo = rNodo.id === nodoActivo;
      const esCompletado = completados.includes(rNodo.id);

      nodes.push({
        id: rNodo.id,
        position: { x: 420 + nIdx * 210, y: 265 + rIdx * 80 },
        data: {
          label: `${rNodo.label}${rNodo.rol ? ` · ${rNodo.rol}` : ""}`,
        },
        className: esActivo
          ? "flow-node flow-node--active"
          : esCompletado
            ? "flow-node flow-node--done"
            : "flow-node flow-node--branch",
      });

      edges.push({
        id: `edge-${prevId}-${rNodo.id}`,
        source: prevId,
        target: rNodo.id,
        label: nIdx === 0 ? rama.etiqueta : undefined,
        animated: esActivo,
        style: { strokeDasharray: "5 4" },
      });
      prevId = rNodo.id;
    });

    if (rama.vuelveA) {
      edges.push({
        id: `edge-${prevId}-${rama.vuelveA}-back`,
        source: prevId,
        target: rama.vuelveA,
        label: rama.etiquetaRetorno || "↺ retorno",
        animated: nodoActivo === prevId,
      });
    }
  });

  return { nodes, edges };
}

export function convertirProcesoALogicFlow(proceso) {
  const lfNodes = [];
  const lfEdges = [];

  proceso.nodos.forEach((nodo, idx) => {
    lfNodes.push({
      id: nodo.id,
      type: nodo.tipo === "decision" ? "rect" : "rect",
      x: 110 + idx * 185,
      y: nodo.rol === "Operaciones" ? 185 : 95,
      text: { value: nodo.label },
    });

    const next = proceso.nodos[idx + 1];
    if (next) {
      lfEdges.push({
        id: `lf-e-${nodo.id}-${next.id}`,
        type: "polyline",
        sourceNodeId: nodo.id,
        targetNodeId: next.id,
        text: nodo.salida ? { value: nodo.salida } : undefined,
      });
    }
  });

  (proceso.ramas || []).forEach((rama) => {
    let prev = rama.desde;
    rama.nodos.forEach((rNodo, i) => {
      lfNodes.push({
        id: rNodo.id,
        type: "rect",
        x: 480 + i * 185,
        y: 295,
        text: { value: rNodo.label },
      });
      lfEdges.push({
        id: `lf-e-${prev}-${rNodo.id}`,
        type: "polyline",
        sourceNodeId: prev,
        targetNodeId: rNodo.id,
        text: i === 0 ? { value: rama.etiqueta || "No" } : undefined,
      });
      prev = rNodo.id;
    });
    if (rama.vuelveA) {
      lfEdges.push({
        id: `lf-e-${prev}-${rama.vuelveA}`,
        type: "polyline",
        sourceNodeId: prev,
        targetNodeId: rama.vuelveA,
        text: { value: rama.etiquetaRetorno || "↺ retorno" },
      });
    }
  });

  return { nodes: lfNodes, edges: lfEdges };
}
