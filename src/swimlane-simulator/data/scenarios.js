export const SCENARIOS = [
  {
    id: "ventas-distribucion",
    title: "1. Gestión de ventas y distribución",
    context: "Comercial y logística",
    participants: ["Cliente", "Ventas", "Almacén", "Facturación", "Logística"],
    steps: [
      {
        id: "s1",
        label: "Solicitud",
        lane: "Cliente",
        type: "startEvent",
        baseMin: 5,
        why: "El cliente inicia el requerimiento de productos.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Cotización",
        lane: "Ventas",
        type: "userTask",
        baseMin: 20,
        why: "Ventas calcula precios, descuentos y disponibilidad.",
        next: ["g1"],
      },
      {
        id: "g1",
        label: "¿Cotización aprobada?",
        lane: "Ventas",
        type: "xorGateway",
        baseMin: 5,
        why: "Decisión exclusiva (XOR): el cliente acepta o rechaza la oferta.",
        branches: [
          { label: "Aprobada", target: "s3", condition: "aprobado === true" },
          {
            label: "Rechazada",
            target: "end_rechazo",
            condition: "aprobado === false",
          },
        ],
      },
      {
        id: "s3",
        label: "Confirmación",
        lane: "Ventas",
        type: "serviceTask",
        baseMin: 10,
        why: "Registra la orden en firme y notifica a operaciones.",
        next: ["g2"],
      },
      {
        id: "g2",
        label: "Preparación y Facturación",
        lane: "Almacén",
        type: "andGateway",
        baseMin: 3,
        why: "Compuerta paralela (AND): almacén y facturación trabajan en paralelo.",
        branches: [
          { label: "Preparación", target: "s4" },
          { label: "Facturación", target: "s5" },
        ],
      },
      {
        id: "s4",
        label: "Preparación",
        lane: "Almacén",
        type: "userTask",
        baseMin: 35,
        why: "Picking y embalaje de mercancía.",
        next: ["g3"],
      },
      {
        id: "s5",
        label: "Facturación",
        lane: "Facturación",
        type: "serviceTask",
        baseMin: 15,
        why: "Emite comprobante electrónico y valida crédito.",
        next: ["g3"],
      },
      {
        id: "g3",
        label: "Sincronización",
        lane: "Logística",
        type: "andGateway",
        baseMin: 3,
        why: "Espera a tener el paquete listo y facturado antes de despachar.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Despacho",
        lane: "Logística",
        type: "userTask",
        baseMin: 25,
        why: "Asigna ruta y unidad de transporte.",
        next: ["s7"],
      },
      {
        id: "s7",
        label: "Entrega",
        lane: "Logística",
        type: "endEvent",
        baseMin: 40,
        why: "Cierra el ciclo con la entrega conforme al cliente.",
        next: [],
      },
      {
        id: "end_rechazo",
        label: "Cotización descartada",
        lane: "Ventas",
        type: "endEvent",
        baseMin: 5,
        why: "Finaliza sin orden de compra.",
        next: [],
      },
    ],
  },
  {
    id: "servicio-automotriz",
    title: "2. Servicio técnico automotriz",
    context: "Taller y posventa",
    participants: [
      "Cliente",
      "Recepción",
      "Técnico",
      "Almacén de repuestos",
      "Supervisor",
    ],
    steps: [
      {
        id: "s1",
        label: "Recepción",
        lane: "Recepción",
        type: "startEvent",
        baseMin: 15,
        why: "Registra el vehículo, kilometraje y síntomas reportados.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Diagnóstico",
        lane: "Técnico",
        type: "userTask",
        baseMin: 45,
        why: "Inspecciona mecánicamente y detecta fallas.",
        next: ["s3"],
      },
      {
        id: "s3",
        label: "Presupuesto",
        lane: "Recepción",
        type: "userTask",
        baseMin: 20,
        why: "Cotiza mano de obra y repuestos requeridos.",
        next: ["g1"],
      },
      {
        id: "g1",
        label: "¿Cliente aprueba?",
        lane: "Cliente",
        type: "xorGateway",
        baseMin: 15,
        why: "XOR: define si se ejecuta la reparación o se retira el vehículo.",
        branches: [
          { label: "Aprueba", target: "g2", condition: "aprueba === true" },
          { label: "No aprueba", target: "s7", condition: "aprueba === false" },
        ],
      },
      {
        id: "g2",
        label: "Repuestos y Reparación",
        lane: "Almacén de repuestos",
        type: "orGateway",
        baseMin: 5,
        why: "OR: solicita repuestos si faltan y prepara la bahía.",
        branches: [
          {
            label: "Despachar repuestos",
            target: "s4",
            condition: "requiereRepuestos === true",
          },
          { label: "Reparar", target: "s5", condition: "true" },
        ],
      },
      {
        id: "s4",
        label: "Entrega de repuestos",
        lane: "Almacén de repuestos",
        type: "userTask",
        baseMin: 20,
        why: "Suministra piezas al técnico.",
        next: ["s5"],
      },
      {
        id: "s5",
        label: "Reparación",
        lane: "Técnico",
        type: "userTask",
        baseMin: 90,
        why: "Ejecuta el mantenimiento o corrección del vehículo.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Control de calidad",
        lane: "Supervisor",
        type: "userTask",
        baseMin: 25,
        why: "Verifica seguridad y pruebas de funcionamiento.",
        next: ["s7"],
      },
      {
        id: "s7",
        label: "Entrega",
        lane: "Recepción",
        type: "endEvent",
        baseMin: 15,
        why: "Entrega el vehículo y explica trabajos realizados.",
        next: [],
      },
    ],
  },
  {
    id: "incidencias-ti",
    title: "3. Gestión de incidencias informáticas",
    context: "Operaciones TI / ITSM",
    participants: [
      "Usuario",
      "Soporte N1",
      "Soporte N2",
      "Desarrollo",
      "DevOps",
    ],
    steps: [
      {
        id: "s1",
        label: "Reporte",
        lane: "Usuario",
        type: "startEvent",
        baseMin: 5,
        why: "El usuario notifica la falla o caída del servicio.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Registro",
        lane: "Soporte N1",
        type: "serviceTask",
        baseMin: 5,
        why: "Abre ticket y captura logs iniciales.",
        next: ["s3"],
      },
      {
        id: "s3",
        label: "Clasificación",
        lane: "Soporte N1",
        type: "userTask",
        baseMin: 10,
        why: "Asigna prioridad, impacto y nivel de escalamiento.",
        next: ["s4"],
      },
      {
        id: "s4",
        label: "Diagnóstico",
        lane: "Soporte N2",
        type: "userTask",
        baseMin: 30,
        why: "Analiza causa raíz en base de datos, red o aplicación.",
        next: ["g1"],
      },
      {
        id: "g1",
        label: "¿Requiere código/despliegue?",
        lane: "Soporte N2",
        type: "xorGateway",
        baseMin: 5,
        why: "XOR: resuelve en N2 o escala a Desarrollo y DevOps.",
        branches: [
          {
            label: "Parche/Hotfix",
            target: "s5",
            condition: "requiereCodigo === true",
          },
          {
            label: "Resuelto en N2",
            target: "s6",
            condition: "requiereCodigo === false",
          },
        ],
      },
      {
        id: "s5",
        label: "Resolución",
        lane: "Desarrollo",
        type: "userTask",
        baseMin: 60,
        why: "Corrige el defecto y DevOps prepara el despliegue.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Verificación",
        lane: "DevOps",
        type: "userTask",
        baseMin: 15,
        why: "Valida estabilidad en producción y confirma con el usuario.",
        next: ["s7"],
      },
      {
        id: "s7",
        label: "Cierre",
        lane: "Soporte N1",
        type: "endEvent",
        baseMin: 5,
        why: "Documenta la solución y cierra el incidente.",
        next: [],
      },
    ],
  },
  {
    id: "restaurante",
    title: "4. Gestión de pedidos en un restaurante",
    context: "Hospitalidad y servicio",
    participants: ["Cliente", "Mesero", "Cocina", "Caja"],
    steps: [
      {
        id: "s1",
        label: "Pedido",
        lane: "Cliente",
        type: "startEvent",
        baseMin: 5,
        why: "El comensal solicita platos y bebidas.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Registro",
        lane: "Mesero",
        type: "userTask",
        baseMin: 5,
        why: "Toma la comanda y la envía a cocina.",
        next: ["s3"],
      },
      {
        id: "s3",
        label: "Preparación",
        lane: "Cocina",
        type: "userTask",
        baseMin: 25,
        why: "Cocina elabora los platillos según orden de llegada.",
        next: ["s4"],
      },
      {
        id: "s4",
        label: "Verificación",
        lane: "Mesero",
        type: "userTask",
        baseMin: 3,
        why: "Revisa presentación, temperatura y completitud del pedido.",
        next: ["s5"],
      },
      {
        id: "s5",
        label: "Entrega",
        lane: "Mesero",
        type: "userTask",
        baseMin: 4,
        why: "Sirve los platos en mesa.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Cobro",
        lane: "Caja",
        type: "endEvent",
        baseMin: 6,
        why: "Emite cuenta, procesa pago y cierra la mesa.",
        next: [],
      },
    ],
  },
  {
    id: "vacaciones",
    title: "5. Gestión de vacaciones laborales",
    context: "Talento humano",
    participants: ["Empleado", "Jefe inmediato", "Recursos Humanos"],
    steps: [
      {
        id: "s1",
        label: "Solicitud",
        lane: "Empleado",
        type: "startEvent",
        baseMin: 10,
        why: "El empleado propone fechas de descanso.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Revisión",
        lane: "Jefe inmediato",
        type: "userTask",
        baseMin: 30,
        why: "Evalúa cobertura operativa del equipo en esas fechas.",
        next: ["g1"],
      },
      {
        id: "g1",
        label: "¿Aprueba vacaciones?",
        lane: "Jefe inmediato",
        type: "xorGateway",
        baseMin: 5,
        why: "XOR: aprueba o rechaza la solicitud.",
        branches: [
          { label: "Aprobada", target: "s3", condition: "aprobada === true" },
          {
            label: "Rechazada",
            target: "end_rej",
            condition: "aprobada === false",
          },
        ],
      },
      {
        id: "s3",
        label: "Registro",
        lane: "Recursos Humanos",
        type: "serviceTask",
        baseMin: 15,
        why: "Valida saldo de días y registra en planilla/calendario.",
        next: ["s4"],
      },
      {
        id: "s4",
        label: "Confirmación",
        lane: "Recursos Humanos",
        type: "endEvent",
        baseMin: 5,
        why: "Notifica formalmente al empleado y a su jefatura.",
        next: [],
      },
      {
        id: "end_rej",
        label: "Aprobación o rechazo (Rechazo)",
        lane: "Jefe inmediato",
        type: "endEvent",
        baseMin: 5,
        why: "Informa el rechazo y sugiere reprogramar.",
        next: [],
      },
    ],
  },
  {
    id: "ecommerce",
    title: "6. Proceso de compra E-Commerce",
    context: "Comercio digital",
    participants: [
      "Cliente",
      "Plataforma",
      "Pasarela de pago",
      "Almacén",
      "Repartidor",
    ],
    steps: [
      {
        id: "s1",
        label: "Selección",
        lane: "Cliente",
        type: "startEvent",
        baseMin: 8,
        why: "Explora el catálogo y elige productos.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Carrito",
        lane: "Plataforma",
        type: "serviceTask",
        baseMin: 3,
        why: "Calcula subtotales, envío y reserva temporal de stock.",
        next: ["s3"],
      },
      {
        id: "s3",
        label: "Pago",
        lane: "Pasarela de pago",
        type: "serviceTask",
        baseMin: 4,
        why: "Procesa tarjeta o billetera y verifica antifraude.",
        next: ["s4"],
      },
      {
        id: "s4",
        label: "Validación",
        lane: "Plataforma",
        type: "serviceTask",
        baseMin: 2,
        why: "Confirma la transacción y genera la orden.",
        next: ["s5"],
      },
      {
        id: "s5",
        label: "Preparación",
        lane: "Almacén",
        type: "userTask",
        baseMin: 30,
        why: "Empaqueta el pedido y genera guía de envío.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Envío",
        lane: "Repartidor",
        type: "userTask",
        baseMin: 45,
        why: "Traslada el paquete hasta la dirección indicada.",
        next: ["s7"],
      },
      {
        id: "s7",
        label: "Entrega",
        lane: "Repartidor",
        type: "endEvent",
        baseMin: 5,
        why: "Registra la entrega exitosa.",
        next: [],
      },
    ],
  },
  {
    id: "credito",
    title: "7. Evaluación de crédito vehicular o personal",
    context: "Banca y finanzas",
    participants: [
      "Cliente",
      "Asesor",
      "Riesgos",
      "Finanzas",
      "Comité de crédito",
    ],
    steps: [
      {
        id: "s1",
        label: "Solicitud",
        lane: "Cliente",
        type: "startEvent",
        baseMin: 15,
        why: "Solicita el monto, plazo y finalidad del crédito.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Documentación",
        lane: "Asesor",
        type: "userTask",
        baseMin: 25,
        why: "Recopila sustento de ingresos, identidad y proforma/garantía.",
        next: ["s3"],
      },
      {
        id: "s3",
        label: "Evaluación",
        lane: "Finanzas",
        type: "userTask",
        baseMin: 35,
        why: "Analiza capacidad de pago, flujo y ratios financieros.",
        next: ["s4"],
      },
      {
        id: "s4",
        label: "Análisis de riesgo",
        lane: "Riesgos",
        type: "serviceTask",
        baseMin: 30,
        why: "Consulta centrales de riesgo y scoring crediticio.",
        next: ["s5"],
      },
      {
        id: "s5",
        label: "Decisión",
        lane: "Comité de crédito",
        type: "userTask",
        baseMin: 40,
        why: "Aprueba, observa o deniega la operación.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Formalización",
        lane: "Asesor",
        type: "endEvent",
        baseMin: 25,
        why: "Firma de contrato y desembolso.",
        next: [],
      },
    ],
  },
  {
    id: "onboarding",
    title: "8. Onboarding de nuevo empleado",
    context: "Cultura y operaciones internas",
    participants: [
      "Nuevo empleado",
      "RR. HH.",
      "Jefe inmediato",
      "TI",
      "Administración",
    ],
    steps: [
      {
        id: "s1",
        label: "Contratación",
        lane: "RR. HH.",
        type: "startEvent",
        baseMin: 20,
        why: "Emite oferta aceptada y alta laboral.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Documentación",
        lane: "Nuevo empleado",
        type: "userTask",
        baseMin: 30,
        why: "Entrega datos personales, contrato firmado y cuentas.",
        next: ["g1"],
      },
      {
        id: "g1",
        label: "TI y Administración",
        lane: "TI",
        type: "andGateway",
        baseMin: 5,
        why: "AND: se crean accesos en paralelo a la asignación de puesto/equipo.",
        branches: [
          { label: "Cuentas TI", target: "s3" },
          { label: "Equipamiento", target: "s4" },
        ],
      },
      {
        id: "s3",
        label: "Creación de cuentas",
        lane: "TI",
        type: "serviceTask",
        baseMin: 25,
        why: "Aprovisiona correo, ERP, repositorios y permisos.",
        next: ["g2"],
      },
      {
        id: "s4",
        label: "Equipamiento",
        lane: "Administración",
        type: "userTask",
        baseMin: 35,
        why: "Prepara laptop, credencial y espacio de trabajo.",
        next: ["g2"],
      },
      {
        id: "g2",
        label: "Listo para inducción",
        lane: "RR. HH.",
        type: "andGateway",
        baseMin: 5,
        why: "Sincroniza accesos y equipo listos.",
        next: ["s5"],
      },
      {
        id: "s5",
        label: "Inducción",
        lane: "Jefe inmediato",
        type: "userTask",
        baseMin: 60,
        why: "Presenta el rol, objetivos, normas y equipo.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Incorporación",
        lane: "Nuevo empleado",
        type: "endEvent",
        baseMin: 15,
        why: "Inicia actividades regulares en el área.",
        next: [],
      },
    ],
  },
  {
    id: "reclamos-devoluciones",
    title: "9. Atención de reclamos y devoluciones",
    context: "Experiencia del cliente",
    participants: [
      "Cliente",
      "Atención al cliente",
      "Supervisor",
      "Almacén",
      "Finanzas",
    ],
    steps: [
      {
        id: "s1",
        label: "Reclamo",
        lane: "Cliente",
        type: "startEvent",
        baseMin: 10,
        why: "Reporta inconformidad, falla o solicitud de devolución.",
        next: ["s2"],
      },
      {
        id: "s2",
        label: "Registro",
        lane: "Atención al cliente",
        type: "userTask",
        baseMin: 10,
        why: "Registra el caso y adjunta evidencias.",
        next: ["s3"],
      },
      {
        id: "s3",
        label: "Evaluación",
        lane: "Supervisor",
        type: "userTask",
        baseMin: 25,
        why: "Verifica garantía, políticas y validez del reclamo.",
        next: ["g1"],
      },
      {
        id: "g1",
        label: "¿Procede reclamo?",
        lane: "Supervisor",
        type: "xorGateway",
        baseMin: 5,
        why: "XOR: aprueba o rechaza la devolución/reembolso.",
        branches: [
          { label: "Aprobado", target: "s4", condition: "procede === true" },
          { label: "Rechazado", target: "s6", condition: "procede === false" },
        ],
      },
      {
        id: "s4",
        label: "Devolución o reembolso (Logística/Stock)",
        lane: "Almacén",
        type: "userTask",
        baseMin: 30,
        why: "Recepciona el producto devuelto e inspecciona estado.",
        next: ["s5"],
      },
      {
        id: "s5",
        label: "Devolución o reembolso (Finanzas)",
        lane: "Finanzas",
        type: "serviceTask",
        baseMin: 20,
        why: "Ejecuta el reembolso o nota de crédito.",
        next: ["s6"],
      },
      {
        id: "s6",
        label: "Cierre",
        lane: "Atención al cliente",
        type: "endEvent",
        baseMin: 10,
        why: "Comunica la resolución al cliente y cierra el ticket.",
        next: [],
      },
    ],
  },
];

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mapBpmnTag(step) {
  if (step.type === "startEvent") return "bpmn:startEvent";
  if (step.type === "endEvent") return "bpmn:endEvent";
  if (step.type === "userTask") return "bpmn:userTask";
  if (step.type === "serviceTask") return "bpmn:serviceTask";
  if (step.type === "xorGateway") return "bpmn:exclusiveGateway";
  if (step.type === "andGateway") return "bpmn:parallelGateway";
  if (step.type === "orGateway") return "bpmn:inclusiveGateway";
  return "bpmn:task";
}

function getBounds(type) {
  if (type === "startEvent" || type === "endEvent") return { w: 36, h: 36 };
  if (type.endsWith("Gateway")) return { w: 50, h: 50 };
  return { w: 112, h: 68 };
}

export function buildScenarioBpmnXml(scenario, orientation = "horizontal") {
  const isHorizontal = orientation === "horizontal";
  const laneThickness = 140;
  const poolHeaderW = 40;
  const startX = 120;
  const startY = 80;
  const stepSpacing = isHorizontal ? 165 : 120;

  const flows = [];
  scenario.steps.forEach((step) => {
    if (Array.isArray(step.branches) && step.branches.length > 0) {
      step.branches.forEach((br, idx) => {
        flows.push({
          id: `Flow_${step.id}_${idx}`,
          sourceRef: step.id,
          targetRef: br.target,
          name: br.label,
        });
      });
    } else if (Array.isArray(step.next)) {
      step.next.forEach((targetId, idx) => {
        flows.push({
          id: `Flow_${step.id}_${idx}`,
          sourceRef: step.id,
          targetRef: targetId,
          name: "",
        });
      });
    }
  });

  const incomingMap = {};
  const outgoingMap = {};
  flows.forEach((f) => {
    (outgoingMap[f.sourceRef] ||= []).push(f.id);
    (incomingMap[f.targetRef] ||= []).push(f.id);
  });

  const nodePositions = {};
  scenario.steps.forEach((step, stepIndex) => {
    const laneIdx = Math.max(0, scenario.participants.indexOf(step.lane));
    const { w, h } = getBounds(step.type);

    if (isHorizontal) {
      const x = startX + poolHeaderW + 50 + stepIndex * stepSpacing;
      const y = startY + laneIdx * laneThickness + (laneThickness - h) / 2;
      nodePositions[step.id] = { x, y, w, h };
    } else {
      const x = startX + laneIdx * 195 + (195 - w) / 2;
      const y = startY + 55 + stepIndex * stepSpacing;
      nodePositions[step.id] = { x, y, w, h };
    }
  });

  const poolW = isHorizontal
    ? poolHeaderW + 100 + scenario.steps.length * stepSpacing
    : scenario.participants.length * 195;
  const poolH = isHorizontal
    ? scenario.participants.length * laneThickness
    : 85 + scenario.steps.length * stepSpacing;

  const lanesXml = scenario.participants
    .map((p, i) => {
      const refs = scenario.steps
        .filter((s) => s.lane === p)
        .map((s) => `        <bpmn:flowNodeRef>${s.id}</bpmn:flowNodeRef>`)
        .join("\n");
      return `      <bpmn:lane id="Lane_${i}" name="${escapeXml(p)}">\n${refs}\n      </bpmn:lane>`;
    })
    .join("\n");

  const nodesXml = scenario.steps
    .map((step) => {
      const tag = mapBpmnTag(step);
      const inc = (incomingMap[step.id] || [])
        .map((id) => `      <bpmn:incoming>${id}</bpmn:incoming>`)
        .join("\n");
      const out = (outgoingMap[step.id] || [])
        .map((id) => `      <bpmn:outgoing>${id}</bpmn:outgoing>`)
        .join("\n");
      return `    <${tag} id="${step.id}" name="${escapeXml(step.label)}">\n${inc}\n${out}\n    </${tag}>`;
    })
    .join("\n");

  const flowsXml = flows
    .map(
      (f) =>
        `    <bpmn:sequenceFlow id="${f.id}" sourceRef="${f.sourceRef}" targetRef="${f.targetRef}"${
          f.name ? ` name="${escapeXml(f.name)}"` : ""
        } />`,
    )
    .join("\n");

  const laneShapesXml = scenario.participants
    .map((p, i) => {
      const lx = isHorizontal ? startX + poolHeaderW : startX + i * 195;
      const ly = isHorizontal ? startY + i * laneThickness : startY + 36;
      const lw = isHorizontal ? poolW - poolHeaderW : 195;
      const lh = isHorizontal ? laneThickness : poolH - 36;
      return `      <bpmndi:BPMNShape id="Lane_${i}_di" bpmnElement="Lane_${i}" isHorizontal="${isHorizontal}">
        <dc:Bounds x="${lx}" y="${ly}" width="${lw}" height="${lh}" />
      </bpmndi:BPMNShape>`;
    })
    .join("\n");

  const nodeShapesXml = scenario.steps
    .map((step) => {
      const pos = nodePositions[step.id];
      const marker =
        step.type === "xorGateway" ? ` isMarkerVisible="true"` : "";
      return `      <bpmndi:BPMNShape id="${step.id}_di" bpmnElement="${step.id}"${marker}>
        <dc:Bounds x="${pos.x}" y="${pos.y}" width="${pos.w}" height="${pos.h}" />
      </bpmndi:BPMNShape>`;
    })
    .join("\n");

  const edgeShapesXml = flows
    .map((f) => {
      const src = nodePositions[f.sourceRef];
      const dst = nodePositions[f.targetRef];
      if (!src || !dst) return "";

      if (isHorizontal) {
        const x1 = src.x + src.w;
        const y1 = src.y + src.h / 2;
        const x2 = dst.x;
        const y2 = dst.y + dst.h / 2;
        const midX = x1 + Math.max(24, (x2 - x1) / 2);

        return `      <bpmndi:BPMNEdge id="${f.id}_di" bpmnElement="${f.id}">
        <di:waypoint x="${x1}" y="${y1}" />
        <di:waypoint x="${midX}" y="${y1}" />
        <di:waypoint x="${midX}" y="${y2}" />
        <di:waypoint x="${x2}" y="${y2}" />
      </bpmndi:BPMNEdge>`;
      }

      const x1 = src.x + src.w / 2;
      const y1 = src.y + src.h;
      const x2 = dst.x + dst.w / 2;
      const y2 = dst.y;
      const midY = y1 + Math.max(24, (y2 - y1) / 2);

      return `      <bpmndi:BPMNEdge id="${f.id}_di" bpmnElement="${f.id}">
        <di:waypoint x="${x1}" y="${y1}" />
        <di:waypoint x="${x1}" y="${midY}" />
        <di:waypoint x="${x2}" y="${midY}" />
        <di:waypoint x="${x2}" y="${y2}" />
      </bpmndi:BPMNEdge>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="Definitions_${scenario.id}"
                  targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:collaboration id="Collab_${scenario.id}">
    <bpmn:participant id="Pool_${scenario.id}" name="${escapeXml(scenario.title)}" processRef="Proc_${scenario.id}" />
  </bpmn:collaboration>
  <bpmn:process id="Proc_${scenario.id}" isExecutable="false">
    <bpmn:laneSet id="LaneSet_${scenario.id}">
${lanesXml}
    </bpmn:laneSet>
${nodesXml}
${flowsXml}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_${scenario.id}">
    <bpmndi:BPMNPlane id="Plane_${scenario.id}" bpmnElement="Collab_${scenario.id}">
      <bpmndi:BPMNShape id="Pool_${scenario.id}_di" bpmnElement="Pool_${scenario.id}" isHorizontal="${isHorizontal}">
        <dc:Bounds x="${startX}" y="${startY}" width="${poolW}" height="${poolH}" />
      </bpmndi:BPMNShape>
${laneShapesXml}
${nodeShapesXml}
${edgeShapesXml}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
}
