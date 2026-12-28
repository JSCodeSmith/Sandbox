import React from "react";
import BpmnModelerPage from "../bpmn-modeler/components/BpmnModelerPage";
import SwimlaneSimulatorPage from "../swimlane-simulator/components/SwimlaneSimulatorPage";

export default function BpmnPageHome() {
     return (
         <>
            <BpmnModelerPage />
            <h2>Simulador Interactivo de Diagramas Swimlane (Carriles)</h2>
            <SwimlaneSimulatorPage />
      
         </>
     )
}