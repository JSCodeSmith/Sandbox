import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import BpmnModeler from "bpmn-js/lib/Modeler";
import TokenSimulationModule from "bpmn-js-token-simulation";
import { BpmnVisualization } from "bpmn-visualization";
import "bpmn-js/dist/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-font/css/bpmn.css";
import "bpmn-js-token-simulation/assets/css/bpmn-js-token-simulation.css";
import "../swimlaneSimulator.css";

import { SCENARIOS, buildScenarioBpmnXml } from "../data/scenarios";
import ToolbarArea from "./ToolbarArea";
import ParticipantsPanel from "./ParticipantsPanel";
import PropertiesPanel from "./PropertiesPanel";
import MonitoringPanel from "./MonitoringPanel";

export default function SwimlaneSimulatorPage() {
  const canvasRef = useRef(null);
  const modelerRef = useRef(null);

  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const [orientation, setOrientation] = useState("horizontal");
  const [mode, setMode] = useState("didactic");
  const [status, setStatus] = useState("idle");
  const [speedMs, setSpeedMs] = useState(1000);

  const [activeStepId, setActiveStepId] = useState(SCENARIOS[0].steps[0].id);
  const [selectedStepId, setSelectedStepId] = useState(SCENARIOS[0].steps[0].id);
  const [completedIds, setCompletedIds] = useState([]);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [laneMinutes, setLaneMinutes] = useState({});
  const [history, setHistory] = useState([]);
  const [decisionsLog, setDecisionsLog] = useState([]);
  const [branchChoices, setBranchChoices] = useState({});
  const [delays, setDelays] = useState({});
  const [errors, setErrors] = useState({});
  const [bpmnElementCount, setBpmnElementCount] = useState(0);

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) || SCENARIOS[0],
    [scenarioId]
  );

  const xml = useMemo(
    () => buildScenarioBpmnXml(scenario, orientation),
    [scenario, orientation]
  );

  const activeStep = useMemo(
    () => scenario.steps.find((s) => s.id === activeStepId) || null,
    [scenario, activeStepId]
  );

  const inspectedStep = useMemo(
    () => scenario.steps.find((s) => s.id === selectedStepId) || activeStep,
    [scenario, selectedStepId, activeStep]
  );

  const bottleneckLane = useMemo(() => {
    const entries = Object.entries(laneMinutes);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][1] > 0 ? `${entries[0][0]} (${entries[0][1]} min)` : null;
  }, [laneMinutes]);

  const highlightNode = useCallback(
    (stepId) => {
      const modeler = modelerRef.current;
      if (!modeler || !stepId) return;

      const registry = modeler.get("elementRegistry");
      const canvas = modeler.get("canvas");
      if (!registry || !canvas) return;

      scenario.steps.forEach((s) => {
        if (registry.get(s.id)) {
          try {
            canvas.removeMarker(s.id, "swim-active-node");
            canvas.removeMarker(s.id, "swim-done-node");
          } catch {
            // Ignora si aún no está renderizado
          }
        }
      });

      const targetEl = registry.get(stepId);
      if (targetEl) {
        try {
          canvas.addMarker(stepId, "swim-active-node");
        } catch {
          // Ignora si el viewport aún no está listo
        }
      }
    },
    [scenario]
  );

  useEffect(() => {
    const tempDiv = document.createElement("div");
    tempDiv.style.width = "100px";
    tempDiv.style.height = "100px";
    tempDiv.style.position = "absolute";
    tempDiv.style.left = "-9999px";
    document.body.appendChild(tempDiv);
    try {
      const viz = new BpmnVisualization({ container: tempDiv });
      viz.load(xml);
      const elements = viz.bpmnElementsRegistry.getElementsByKinds([
        "task",
        "userTask",
        "serviceTask",
        "exclusiveGateway",
        "parallelGateway",
        "inclusiveGateway",
        "startEvent",
        "endEvent",
      ]);
      setBpmnElementCount(elements.length);
    } catch {
      setBpmnElementCount(scenario.steps.length);
    } finally {
      document.body.removeChild(tempDiv);
    }
  }, [xml, scenario.steps.length]);

  useEffect(() => {
    let isMounted = true;
    const container = canvasRef.current;
    if (!container) return;

    const modeler = new BpmnModeler({
      container,
      additionalModules: [TokenSimulationModule],
    });
    modelerRef.current = modeler;

    modeler.on("element.click", ({ element }) => {
      if (!isMounted) return;
      const match = scenario.steps.find((s) => s.id === element.id);
      if (match) setSelectedStepId(match.id);
    });

    modeler
      .importXML(xml)
      .then(() => {
        if (!isMounted || modelerRef.current !== modeler) return;
        try {
          const canvas = modeler.get("canvas");
          canvas.zoom("fit-viewport");
          canvas.zoom(canvas.zoom() * 0.92);
          const first = scenario.steps[0];
          if (first) highlightNode(first.id);
        } catch (err) {
          console.warn("Ajuste inicial omitido:", err);
        }
      })
      .catch((err) => {
        if (isMounted) console.error("Error cargando XML del escenario:", err);
      });

    return () => {
      isMounted = false;
      if (modelerRef.current === modeler) {
        modelerRef.current = null;
      }
      modeler.destroy();
    };
  }, [xml, scenario, highlightNode]);

  const resetSimulation = useCallback(
    (shouldHighlight = false) => {
      setStatus("idle");
      const firstId = scenario.steps[0]?.id || null;
      setActiveStepId(firstId);
      setSelectedStepId(firstId);
      setCompletedIds([]);
      setTotalMinutes(0);
      setLaneMinutes({});
      setHistory([]);
      setDecisionsLog([]);
      if (shouldHighlight && firstId) {
        highlightNode(firstId);
      }
    },
    [scenario, highlightNode]
  );

  useEffect(() => {
    resetSimulation(false);
  }, [scenarioId, resetSimulation]);

  const executeSingleStep = useCallback(() => {
    if (!activeStep) {
      setStatus("completed");
      return;
    }

    if (errors[activeStep.lane]) {
      setStatus("rejected");
      setHistory((prev) => [
        `⚠ Excepción en ${activeStep.lane} durante "${activeStep.label}". Proceso detenido.`,
        ...prev,
      ]);
      return;
    }

    const extraDelay = delays[activeStep.lane] || 0;
    const stepCost = activeStep.baseMin + extraDelay;

    setTotalMinutes((m) => m + stepCost);
    setLaneMinutes((prev) => ({
      ...prev,
      [activeStep.lane]: (prev[activeStep.lane] || 0) + stepCost,
    }));
    setCompletedIds((prev) =>
      prev.includes(activeStep.id) ? prev : [...prev, activeStep.id]
    );

    const registry = modelerRef.current?.get("elementRegistry");
    if (registry?.get(activeStep.id)) {
      modelerRef.current.get("canvas").addMarker(activeStep.id, "swim-done-node");
    }

    let nextIds = [];
    if (Array.isArray(activeStep.branches) && activeStep.branches.length > 0) {
      if (activeStep.type === "andGateway") {
        nextIds = activeStep.branches.map((b) => b.target);
        setDecisionsLog((prev) => [
          `AND en "${activeStep.label}": activa ${nextIds.length} rutas paralelas.`,
          ...prev,
        ]);
      } else if (activeStep.type === "orGateway") {
        const chosenIdx = branchChoices[activeStep.id] ?? 0;
        const chosen = activeStep.branches[chosenIdx] || activeStep.branches[0];
        nextIds = [
          chosen.target,
          ...activeStep.branches
            .filter((b) => b.target !== chosen.target && b.condition === "true")
            .map((b) => b.target),
        ];
        setDecisionsLog((prev) => [
          `OR en "${activeStep.label}": ruta "${chosen.label}" (${chosen.condition}).`,
          ...prev,
        ]);
      } else {
        const chosenIdx = branchChoices[activeStep.id] ?? 0;
        const chosen = activeStep.branches[chosenIdx] || activeStep.branches[0];
        nextIds = [chosen.target];
        setDecisionsLog((prev) => [
          `XOR en "${activeStep.label}" [${activeStep.lane}]: elige "${chosen.label}" (${chosen.condition}).`,
          ...prev,
        ]);
      }
    } else if (Array.isArray(activeStep.next)) {
      nextIds = activeStep.next;
    }

    const nextStep = scenario.steps.find((s) => s.id === nextIds[0]);
    const transferText =
      nextStep && nextStep.lane !== activeStep.lane
        ? ` → Transfiere a ${nextStep.lane}`
        : "";

    setHistory((prev) => [
      `[${activeStep.lane}] ${activeStep.label} (${stepCost} min)${transferText}`,
      ...prev,
    ]);

    if (!nextStep) {
      setStatus("completed");
      setActiveStepId(null);
      return;
    }

    setActiveStepId(nextStep.id);
    setSelectedStepId(nextStep.id);
    highlightNode(nextStep.id);
  }, [activeStep, branchChoices, delays, errors, highlightNode, scenario.steps]);

  useEffect(() => {
    if (status !== "running") return;
    const timer = setTimeout(() => {
      executeSingleStep();
    }, speedMs);
    return () => clearTimeout(timer);
  }, [status, executeSingleStep, speedMs]);

  const handleZoom = (delta) => {
    const modeler = modelerRef.current;
    if (!modeler) return;
    const canvas = modeler.get("canvas");
    if (delta === "fit") {
      canvas.zoom("fit-viewport");
      canvas.zoom(canvas.zoom() * 0.92);
    } else {
      canvas.zoom(canvas.zoom() + delta);
    }
  };

  return (
    <motion.div
      className="bpmn-swimlane-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <ToolbarArea
        scenarios={SCENARIOS}
        scenarioId={scenarioId}
        onSelectScenario={setScenarioId}
        status={status}
        onStart={() => {
          if (status === "completed" || status === "rejected") resetSimulation(true);
          setStatus("running");
        }}
        onPause={() => setStatus("paused")}
        onStepNext={() => {
          setStatus("paused");
          executeSingleStep();
        }}
        onReset={() => resetSimulation(true)}
        speedMs={speedMs}
        onChangeSpeed={setSpeedMs}
        orientation={orientation}
        onToggleOrientation={() =>
          setOrientation((o) => (o === "horizontal" ? "vertical" : "horizontal"))
        }
        mode={mode}
        onChangeMode={setMode}
        onZoom={handleZoom}
      />

      <div className="swim-workspace">
        <ParticipantsPanel
          participants={scenario.participants}
          activeLane={activeStep?.lane}
          delays={delays}
          errors={errors}
          onChangeDelay={(lane, val) => setDelays((d) => ({ ...d, [lane]: val }))}
          onToggleError={(lane) =>
            setErrors((e) => ({ ...e, [lane]: !e[lane] }))
          }
        />

        <main className="swim-canvas-wrap">
          <div className="swim-canvas-meta">
            <span>
              <strong>{scenario.title}</strong> · {scenario.context}
            </span>
            <span>
              Carriles: <strong>{scenario.participants.length}</strong> · Nodos BPMN:{" "}
              <strong>{bpmnElementCount}</strong>
            </span>
          </div>
          <div className="swim-canvas" ref={canvasRef} />
        </main>

        <PropertiesPanel
          step={inspectedStep}
          mode={mode}
          selectedBranchIdx={
            inspectedStep ? branchChoices[inspectedStep.id] ?? 0 : 0
          }
          onChangeBranch={(stepId, idx) =>
            setBranchChoices((prev) => ({ ...prev, [stepId]: idx }))
          }
        />
      </div>

      <MonitoringPanel
        status={status}
        activeStep={activeStep}
        completedIds={completedIds}
        totalSteps={scenario.steps.length}
        totalMinutes={totalMinutes}
        bottleneckLane={bottleneckLane}
        decisionsLog={decisionsLog}
        history={history}
        mode={mode}
      />
    </motion.div>
  );
}