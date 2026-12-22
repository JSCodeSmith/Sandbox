import { Fragment } from "react";
import BpmnIntroPage from "./BpmnIntroPage";
import BpmnModelerPage from "./BpmnModelerPage";
import BpmnSwimlaneSimulatorPage from "./BpmnSwimlaneSimulatorPage";
import BpmnGatewayLabPage from "./BpmnGatewayLabPage";
import BpmnSubprocessExplorerPage from "./BpmnSubprocessExplorerPage";



export default function BpmnPage() {
    return(
        <Fragment>
             <BpmnIntroPage />
             <BpmnModelerPage />
             <BpmnSwimlaneSimulatorPage />
             <BpmnGatewayLabPage />
             <BpmnSubprocessExplorerPage />

        </Fragment>
    )
}