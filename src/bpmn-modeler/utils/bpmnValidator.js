export function validateBpmnModel(modeler) {
  if (!modeler) return [];
  const elementRegistry = modeler.get("elementRegistry");
  const all = elementRegistry.getAll();
  const issues = [];

  const processes = all.filter((el) => el.type === "bpmn:Process");
  const participants = all.filter((el) => el.type === "bpmn:Participant");
  const startEvents = all.filter((el) => el.type === "bpmn:StartEvent");
  const endEvents = all.filter((el) => el.type === "bpmn:EndEvent");

  if (startEvents.length === 0) {
    issues.push({
      id: "missing-start",
      severity: "error",
      elementId: (processes[0] || participants[0])?.id || null,
      message: "El diagrama no tiene ningún Evento de Inicio (StartEvent).",
    });
  }

  if (endEvents.length === 0) {
    issues.push({
      id: "missing-end",
      severity: "error",
      elementId: (processes[0] || participants[0])?.id || null,
      message: "El diagrama no tiene ningún Evento de Fin (EndEvent).",
    });
  }

  const flowNodes = all.filter((el) =>
    [
      "bpmn:StartEvent",
      "bpmn:IntermediateCatchEvent",
      "bpmn:IntermediateThrowEvent",
      "bpmn:EndEvent",
      "bpmn:Task",
      "bpmn:UserTask",
      "bpmn:ServiceTask",
      "bpmn:SubProcess",
      "bpmn:ExclusiveGateway",
      "bpmn:ParallelGateway",
      "bpmn:InclusiveGateway",
      "bpmn:EventBasedGateway",
    ].includes(el.type),
  );

  flowNodes.forEach((node) => {
    const incoming = node.incoming || [];
    const outgoing = node.outgoing || [];
    const name = node.businessObject?.name || node.id;

    if (incoming.length === 0 && outgoing.length === 0) {
      issues.push({
        id: `isolated-${node.id}`,
        severity: "error",
        elementId: node.id,
        message: `"${name}" está desconectado (sin flujos de entrada ni salida).`,
      });
      return;
    }

    if (node.type === "bpmn:StartEvent" && outgoing.length === 0) {
      issues.push({
        id: `start-no-out-${node.id}`,
        severity: "error",
        elementId: node.id,
        message: `El evento de inicio "${name}" no tiene flujo de salida.`,
      });
    }

    if (node.type === "bpmn:EndEvent" && incoming.length === 0) {
      issues.push({
        id: `end-no-in-${node.id}`,
        severity: "error",
        elementId: node.id,
        message: `El evento de fin "${name}" no tiene flujo de entrada.`,
      });
    }

    if (
      (node.type === "bpmn:ExclusiveGateway" ||
        node.type === "bpmn:InclusiveGateway") &&
      outgoing.length > 1
    ) {
      outgoing.forEach((flow) => {
        const hasLabel = Boolean(flow.businessObject?.name?.trim());
        const hasCond = Boolean(flow.businessObject?.conditionExpression);
        if (!hasLabel && !hasCond) {
          issues.push({
            id: `gw-cond-${flow.id}`,
            severity: "warning",
            elementId: flow.id,
            message: `Una salida de la compuerta "${name}" no tiene etiqueta ni condición.`,
          });
        }
      });
    }
  });

  // Conexiones incompletas o inválidas
  all
    .filter((el) => el.type === "bpmn:SequenceFlow")
    .forEach((flow) => {
      if (!flow.source || !flow.target) {
        issues.push({
          id: `flow-broken-${flow.id}`,
          severity: "error",
          elementId: flow.id,
          message: `El flujo de secuencia "${flow.id}" está incompleto.`,
        });
      }
    });

  return issues;
}
