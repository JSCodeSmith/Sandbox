import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { DefinicionAnimada, FlujoPasoAPaso } from './BpmnFlujo'
import './BpmnVisual.css'

const casos = [
  {
    id: 'onboarding',
    icono: '🧑‍💼',
    titulo: 'Onboarding de empleados',
    subtitulo:
      'Desde la oferta aceptada hasta la incorporación: documentos, accesos e inducción.',
    roles: [
      { nombre: 'RRHH', color: '#60a5fa' },
      { nombre: 'TI', color: '#a78bfa' },
    ],
    nodos: [
      { id: 'c1-inicio', tipo: 'inicio', label: 'Oferta aceptada' },
      { id: 'c1-docs', tipo: 'tarea', label: 'Recibir documentos', rol: 'RRHH' },
      { id: 'c1-completos', tipo: 'decision', label: '¿Documentos completos?', rol: 'RRHH', salida: 'Sí' },
      { id: 'c1-accesos', tipo: 'tarea', label: 'Crear accesos', rol: 'TI' },
      { id: 'c1-induccion', tipo: 'tarea', label: 'Inducción', rol: 'RRHH' },
      { id: 'c1-fin', tipo: 'fin', label: 'Empleado activo' },
    ],
    ramas: [
      {
        desde: 'c1-completos',
        etiqueta: 'No',
        nivel: 1,
        nodos: [{ id: 'c1-faltantes', tipo: 'tarea', label: 'Solicitar faltantes', rol: 'RRHH' }],
        vuelveA: 'c1-docs',
        etiquetaRetorno: '↺ revisar',
      },
    ],
  },
  {
    id: 'atencion',
    icono: '🎧',
    titulo: 'Atención al cliente',
    subtitulo:
      'Clasificación de tickets, resolución en primer nivel y escalado cuando hace falta.',
    roles: [
      { nombre: 'Soporte', color: '#22d3ee' },
      { nombre: 'Especialista', color: '#a78bfa' },
    ],
    nodos: [
      { id: 'c2-inicio', tipo: 'inicio', label: 'Ticket recibido' },
      { id: 'c2-clasificar', tipo: 'tarea', label: 'Clasificar solicitud', rol: 'Soporte' },
      { id: 'c2-n1', tipo: 'decision', label: '¿Resoluble en N1?', rol: 'Soporte', salida: 'Sí' },
      { id: 'c2-resolver', tipo: 'tarea', label: 'Resolver y registrar', rol: 'Soporte' },
      { id: 'c2-encuesta', tipo: 'tarea', label: 'Encuesta de satisfacción', rol: 'Soporte' },
      { id: 'c2-fin', tipo: 'fin', label: 'Caso cerrado' },
    ],
    ramas: [
      {
        desde: 'c2-n1',
        etiqueta: 'No',
        nivel: 1,
        nodos: [{ id: 'c2-escalar', tipo: 'tarea', label: 'Escalar a especialista', rol: 'Especialista' }],
        vuelveA: 'c2-resolver',
        etiquetaRetorno: '↺ resolver',
      },
    ],
  },
  {
    id: 'financiero',
    icono: '💳',
    titulo: 'Procesos financieros',
    subtitulo:
      'Aprobación de un crédito: documentación, capacidad de pago y desembolso.',
    roles: [
      { nombre: 'Riesgo', color: '#60a5fa' },
      { nombre: 'Comité', color: '#a78bfa' },
    ],
    nodos: [
      { id: 'c3-inicio', tipo: 'inicio', label: 'Solicitud de crédito' },
      { id: 'c3-docs', tipo: 'tarea', label: 'Verificar documentación', rol: 'Riesgo' },
      { id: 'c3-requisitos', tipo: 'decision', label: '¿Cumple requisitos?', rol: 'Riesgo', salida: 'Sí' },
      { id: 'c3-capacidad', tipo: 'tarea', label: 'Evaluar capacidad de pago', rol: 'Riesgo' },
      { id: 'c3-aprobar', tipo: 'tarea', label: 'Aprobar y desembolsar', rol: 'Comité' },
      { id: 'c3-fin', tipo: 'fin', label: 'Crédito otorgado' },
    ],
    ramas: [
      {
        desde: 'c3-requisitos',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'c3-rechazar', tipo: 'tarea', label: 'Rechazar y notificar', rol: 'Riesgo' },
          { id: 'c3-rechazo-fin', tipo: 'fin', label: 'Solicitud rechazada' },
        ],
      },
    ],
  },
  {
    id: 'logistica',
    icono: '📦',
    titulo: 'Logística',
    subtitulo:
      'Pedidos, inventario y envíos: reserva de stock, preparación y despacho.',
    roles: [
      { nombre: 'Almacén', color: '#fbbf24' },
      { nombre: 'Compras', color: '#a78bfa' },
      { nombre: 'Transporte', color: '#34d399' },
    ],
    nodos: [
      { id: 'c4-inicio', tipo: 'inicio', label: 'Pedido confirmado' },
      { id: 'c4-reservar', tipo: 'tarea', label: 'Reservar inventario', rol: 'Almacén' },
      { id: 'c4-stock', tipo: 'decision', label: '¿Stock disponible?', rol: 'Almacén', salida: 'Sí' },
      { id: 'c4-preparar', tipo: 'tarea', label: 'Preparar y empacar', rol: 'Almacén' },
      { id: 'c4-despachar', tipo: 'tarea', label: 'Despachar y rastrear', rol: 'Transporte' },
      { id: 'c4-fin', tipo: 'fin', label: 'Pedido entregado' },
    ],
    ramas: [
      {
        desde: 'c4-stock',
        etiqueta: 'No',
        nivel: 1,
        nodos: [{ id: 'c4-comprar', tipo: 'tarea', label: 'Comprar a proveedor', rol: 'Compras' }],
        vuelveA: 'c4-reservar',
        etiquetaRetorno: '↺ reponer',
      },
    ],
  },
  {
    id: 'salud',
    icono: '🏥',
    titulo: 'Salud',
    subtitulo:
      'Admisión de pacientes y triaje: urgencias o consulta programada.',
    roles: [
      { nombre: 'Enfermería', color: '#22d3ee' },
      { nombre: 'Urgencias', color: '#f87171' },
      { nombre: 'Consulta', color: '#34d399' },
    ],
    nodos: [
      { id: 'c5-inicio', tipo: 'inicio', label: 'Paciente llega' },
      { id: 'c5-triaje', tipo: 'tarea', label: 'Admisión y triaje', rol: 'Enfermería' },
      { id: 'c5-urgencia', tipo: 'decision', label: '¿Urgencia?', rol: 'Enfermería', salida: 'Sí' },
      { id: 'c5-derivar', tipo: 'tarea', label: 'Derivar a urgencias', rol: 'Urgencias' },
      { id: 'c5-fin', tipo: 'fin', label: 'Atención urgente' },
    ],
    ramas: [
      {
        desde: 'c5-urgencia',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'c5-agendar', tipo: 'tarea', label: 'Agendar consulta', rol: 'Consulta' },
          { id: 'c5-autorizar', tipo: 'tarea', label: 'Autorizar tratamiento', rol: 'Consulta' },
          { id: 'c5-consulta-fin', tipo: 'fin', label: 'Consulta atendida' },
        ],
      },
    ],
  },
  {
    id: 'bpms',
    icono: '⚙️',
    titulo: 'Automatización con BPMS',
    subtitulo:
      'Del modelo BPMN a la ejecución: formularios, reglas, despliegue y métricas.',
    roles: [
      { nombre: 'Negocio', color: '#60a5fa' },
      { nombre: 'TI', color: '#a78bfa' },
    ],
    nodos: [
      { id: 'c6-inicio', tipo: 'inicio', label: 'Modelo BPMN listo' },
      { id: 'c6-formularios', tipo: 'tarea', label: 'Configurar formularios', rol: 'TI' },
      { id: 'c6-reglas', tipo: 'decision', label: '¿Reglas completas?', rol: 'TI', salida: 'Sí' },
      { id: 'c6-desplegar', tipo: 'tarea', label: 'Desplegar en BPMS', rol: 'TI' },
      { id: 'c6-metricas', tipo: 'tarea', label: 'Monitorear métricas', rol: 'Negocio' },
      { id: 'c6-fin', tipo: 'fin', label: 'Proceso automatizado' },
    ],
    ramas: [
      {
        desde: 'c6-reglas',
        etiqueta: 'No',
        nivel: 1,
        nodos: [{ id: 'c6-dmn', tipo: 'tarea', label: 'Completar DMN', rol: 'Negocio' }],
        vuelveA: 'c6-formularios',
        etiquetaRetorno: '↺ ajustar',
      },
    ],
  },
  {
    id: 'iso',
    icono: '📋',
    titulo: 'Certificaciones ISO',
    subtitulo:
      'Documentar un proceso crítico, corregir hallazgos y preparar la auditoría.',
    roles: [
      { nombre: 'Calidad', color: '#60a5fa' },
      { nombre: 'Auditor', color: '#a78bfa' },
    ],
    nodos: [
      { id: 'c7-inicio', tipo: 'inicio', label: 'Proceso crítico' },
      { id: 'c7-documentar', tipo: 'tarea', label: 'Documentar procedimiento', rol: 'Calidad' },
      { id: 'c7-norma', tipo: 'decision', label: '¿Cumple norma?', rol: 'Calidad', salida: 'Sí' },
      { id: 'c7-auditoria', tipo: 'tarea', label: 'Auditoría interna', rol: 'Auditor' },
      { id: 'c7-evidencia', tipo: 'tarea', label: 'Registrar evidencia', rol: 'Calidad' },
      { id: 'c7-fin', tipo: 'fin', label: 'Certificación lista' },
    ],
    ramas: [
      {
        desde: 'c7-norma',
        etiqueta: 'No',
        nivel: 1,
        nodos: [{ id: 'c7-corregir', tipo: 'tarea', label: 'Corregir hallazgos', rol: 'Calidad' }],
        vuelveA: 'c7-documentar',
        etiquetaRetorno: '↺ documentar',
      },
    ],
  },
  {
    id: 'digital',
    icono: '🚀',
    titulo: 'Transformación digital',
    subtitulo:
      'Mapear el proceso actual (AS-IS), diseñar el futuro (TO-BE) y medir un piloto.',
    roles: [
      { nombre: 'Negocio', color: '#60a5fa' },
      { nombre: 'Tecnología', color: '#a78bfa' },
    ],
    nodos: [
      { id: 'c8-inicio', tipo: 'inicio', label: 'Proceso actual (AS-IS)' },
      { id: 'c8-mapear', tipo: 'tarea', label: 'Mapear flujo y dolor', rol: 'Negocio' },
      { id: 'c8-automatizar', tipo: 'decision', label: '¿Automatizar?', rol: 'Negocio', salida: 'Sí' },
      { id: 'c8-tobe', tipo: 'tarea', label: 'Diseñar TO-BE', rol: 'Tecnología' },
      { id: 'c8-piloto', tipo: 'tarea', label: 'Piloto y medición', rol: 'Tecnología' },
      { id: 'c8-fin', tipo: 'fin', label: 'Proceso digital' },
    ],
    ramas: [
      {
        desde: 'c8-automatizar',
        etiqueta: 'No',
        nivel: 1,
        nodos: [{ id: 'c8-manual', tipo: 'tarea', label: 'Rediseñar manual', rol: 'Negocio' }],
        vuelveA: 'c8-mapear',
        etiquetaRetorno: '↺ reevaluar',
      },
    ],
  },
]

function BpmnCustomNode({ data, selected }) {
  const { tipo, label, rol, colorRol, activo, visitado, esRama } = data
  const esEvento = tipo === 'inicio' || tipo === 'fin'
  const esDecision = tipo === 'decision'

  const borderColor = activo
    ? '#facc15'
    : selected
      ? '#38bdf8'
      : tipo === 'inicio'
        ? '#4ade80'
        : tipo === 'fin'
          ? '#f87171'
          : esDecision
            ? '#fbbf24'
            : '#3b82f6'

  return (
    <div
      style={{
        padding: esEvento ? '10px 14px' : esDecision ? '10px 14px' : '8px 12px',
        minWidth: esEvento ? 96 : esDecision ? 124 : 148,
        borderRadius: esEvento ? 999 : esDecision ? 12 : 10,
        background: activo
          ? '#1e293b'
          : tipo === 'inicio'
            ? '#0d2a1b'
            : tipo === 'fin'
              ? '#2a0f14'
              : esDecision
                ? '#2c2109'
                : '#10233f',
        border: `2px solid ${borderColor}`,
        borderTop: !esEvento && !esDecision && colorRol ? `4px solid ${colorRol}` : undefined,
        opacity: visitado || activo ? 1 : 0.85,
        transform: activo ? 'scale(1.04)' : 'scale(1)',
        transition: 'all 0.2s ease',
        color: '#f4f4f6',
        textAlign: 'center',
        fontSize: '12px',
        lineHeight: 1.25,
        boxShadow: activo
          ? '0 0 0 3px rgba(250, 204, 21, 0.35), 0 8px 20px rgba(0,0,0,0.45)'
          : selected
            ? '0 0 0 2px rgba(56, 189, 248, 0.4), 0 6px 16px rgba(0,0,0,0.35)'
            : '0 6px 16px rgba(0,0,0,0.35)',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ opacity: 0.4 }} />
      <Handle type="target" position={Position.Top} id="top" style={{ opacity: 0.4 }} />

      {activo && (
        <div
          style={{
            fontSize: '9px',
            fontWeight: 800,
            color: '#facc15',
            letterSpacing: '0.08em',
            marginBottom: 2,
          }}
        >
          ● TOKEN ACTIVO
        </div>
      )}

      <div style={{ fontWeight: 700 }}>{label}</div>

      <div
        style={{
          marginTop: 4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          fontSize: '10px',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: colorRol ?? '#93c5fd',
        }}
      >
        {rol && <span>{rol}</span>}
        {esRama && <span style={{ color: '#fde68a' }}>· Rama</span>}
      </div>

      <Handle type="source" position={Position.Right} style={{ opacity: 0.4 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" style={{ opacity: 0.4 }} />
    </div>
  )
}

const nodeTypes = { bpmnNode: BpmnCustomNode }

function construirGrafo(caso, { activeId, visitedIds, activeEdges }) {
  const colorRol = Object.fromEntries((caso.roles ?? []).map((r) => [r.nombre, r.color]))
  const colStep = 210
  const rowStep = 135
  const posById = new Map()
  const mainIndexById = new Map()
  const ramaMetaById = new Map()

  caso.nodos.forEach((n, idx) => mainIndexById.set(n.id, idx))
  for (const r of caso.ramas ?? []) {
    r.nodos.forEach((rn, j) => {
      ramaMetaById.set(rn.id, { rama: r, index: j })
    })
  }

  const rfNodes = caso.nodos.map((nodo, idx) => {
    const position = { x: idx * colStep + 24, y: 40 }
    posById.set(nodo.id, position)
    return {
      id: nodo.id,
      type: 'bpmnNode',
      position,
      selected: nodo.id === activeId,
      data: {
        ...nodo,
        colorRol: colorRol[nodo.rol],
        activo: nodo.id === activeId,
        visitado: visitedIds.has(nodo.id),
        esRama: false,
      },
    }
  })

  const rfEdges = []
  for (let i = 1; i < caso.nodos.length; i++) {
    const prev = caso.nodos[i - 1]
    const curr = caso.nodos[i]
    const edgeId = `${prev.id}->${curr.id}`
    const enCamino = activeEdges.has(edgeId)
    rfEdges.push({
      id: edgeId,
      source: prev.id,
      target: curr.id,
      label: prev.tipo === 'decision' ? prev.salida ?? 'Sí' : undefined,
      animated: enCamino,
      style: {
        stroke: enCamino ? '#facc15' : '#7c8aa5',
        strokeWidth: enCamino ? 2.6 : 1.8,
      },
      labelStyle: {
        fill: enCamino ? '#fef08a' : '#cbd5e1',
        fontWeight: 700,
        fontSize: 11,
      },
    })
  }

  for (const r of caso.ramas ?? []) {
    const nivel = r.nivel ?? 1
    const origenPos = posById.get(r.desde) ?? { x: 120, y: 40 }
    const baseX = origenPos.x

    r.nodos.forEach((rn, j) => {
      const position = { x: baseX + j * colStep, y: 40 + nivel * rowStep }
      posById.set(rn.id, position)
      rfNodes.push({
        id: rn.id,
        type: 'bpmnNode',
        position,
        selected: rn.id === activeId,
        data: {
          ...rn,
          colorRol: colorRol[rn.rol],
          activo: rn.id === activeId,
          visitado: visitedIds.has(rn.id),
          esRama: true,
        },
      })

      if (j === 0) {
        const edgeId = `${r.desde}->${rn.id}`
        const enCamino = activeEdges.has(edgeId)
        rfEdges.push({
          id: edgeId,
          source: r.desde,
          sourceHandle: 'bottom',
          target: rn.id,
          targetHandle: 'top',
          label: r.etiqueta ?? 'No',
          animated: enCamino,
          style: {
            stroke: enCamino ? '#facc15' : '#fbbf24',
            strokeWidth: enCamino ? 2.6 : 1.8,
          },
          labelStyle: { fill: '#fde68a', fontWeight: 700, fontSize: 11 },
        })
      } else {
        const prevRama = r.nodos[j - 1]
        const edgeId = `${prevRama.id}->${rn.id}`
        const enCamino = activeEdges.has(edgeId)
        rfEdges.push({
          id: edgeId,
          source: prevRama.id,
          target: rn.id,
          animated: enCamino,
          style: {
            stroke: enCamino ? '#facc15' : '#7c8aa5',
            strokeWidth: enCamino ? 2.6 : 1.8,
          },
        })
      }
    })

    if (r.vuelveA) {
      const ultimo = r.nodos[r.nodos.length - 1]
      const edgeId = `retorno-${ultimo.id}->${r.vuelveA}`
      const enCamino = activeEdges.has(edgeId)
      rfEdges.push({
        id: edgeId,
        source: ultimo.id,
        target: r.vuelveA,
        label: r.etiquetaRetorno ?? '↺ reintentar',
        animated: true,
        style: {
          stroke: enCamino ? '#facc15' : '#94a3b8',
          strokeDasharray: '5 4',
          strokeWidth: enCamino ? 2.4 : 1.6,
        },
        labelStyle: {
          fill: enCamino ? '#fef08a' : '#94a3b8',
          fontSize: 10,
          fontStyle: 'italic',
        },
      })
    }
  }

  return { rfNodes, rfEdges, mainIndexById, ramaMetaById, posById }
}

function ahoraHora() {
  return new Date().toLocaleTimeString('es-PE', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function CasoFlowInner({ caso }) {
  const { setCenter } = useReactFlow()
  const inicioId = caso.nodos[0]?.id ?? null

  const [activeId, setActiveId] = useState(inicioId)
  const [selectedId, setSelectedId] = useState(inicioId)
  const [visitedIds, setVisitedIds] = useState(() => (inicioId ? new Set([inicioId]) : new Set()))
  const [activeEdges, setActiveEdges] = useState(() => new Set())
  const [decisionMode, setDecisionMode] = useState('si')
  const [running, setRunning] = useState(false)
  const [speedMs, setSpeedMs] = useState(950)
  const [historial, setHistorial] = useState([])
  const [logs, setLogs] = useState(() => [
    {
      ts: ahoraHora(),
      tag: 'INIT',
      texto: `Token inicializado en "${caso.nodos[0]?.label ?? 'Inicio'}".`,
    },
  ])

  const consoleEndRef = useRef(null)

  const { rfNodes, rfEdges, mainIndexById, ramaMetaById, posById } = useMemo(
    () => construirGrafo(caso, { activeId, visitedIds, activeEdges }),
    [caso, activeId, visitedIds, activeEdges]
  )

  const allNodesMap = useMemo(() => {
    const map = new Map()
    for (const n of caso.nodos) map.set(n.id, { ...n, esRama: false, ramaInfo: null })
    for (const r of caso.ramas ?? []) {
      for (const rn of r.nodos) map.set(rn.id, { ...rn, esRama: true, ramaInfo: r })
    }
    return map
  }, [caso])

  const appendLog = (tag, texto) => {
    setLogs((prev) => [...prev.slice(-39), { ts: ahoraHora(), tag, texto }])
  }

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [logs])

  const enfocarNodo = (id) => {
    const pos = posById.get(id)
    if (pos) {
      setCenter(pos.x + 80, pos.y + 35, { zoom: 1, duration: 350 })
    }
  }

  const guardarPaso = () => {
    setHistorial((prev) => [
      ...prev.slice(-24),
      {
        activeId,
        selectedId,
        visited: [...visitedIds],
        edges: [...activeEdges],
      },
    ])
  }

  const ejecutarPaso = () => {
    if (!activeId) return false
    const actual = allNodesMap.get(activeId)
    if (!actual) return false

    if (actual.tipo === 'fin') {
      setRunning(false)
      appendLog('FIN', `Proceso finalizado en "${actual.label}".`)
      return false
    }

    if (actual.esRama && actual.ramaInfo) {
      const { rama, index } = ramaMetaById.get(activeId) ?? {}
      if (rama && typeof index === 'number' && index + 1 < rama.nodos.length) {
        const nextNode = rama.nodos[index + 1]
        const edgeId = `${actual.id}->${nextNode.id}`
        guardarPaso()
        setActiveId(nextNode.id)
        setSelectedId(nextNode.id)
        setVisitedIds((prev) => new Set(prev).add(nextNode.id))
        setActiveEdges(new Set([edgeId]))
        appendLog('RAMA', `Avanza en rama a "${nextNode.label}" (${nextNode.rol ?? 'Sistema'}).`)
        enfocarNodo(nextNode.id)
        return true
      }

      if (rama?.vuelveA) {
        const target = allNodesMap.get(rama.vuelveA)
        const edgeId = `retorno-${actual.id}->${rama.vuelveA}`
        guardarPaso()
        setActiveId(rama.vuelveA)
        setSelectedId(rama.vuelveA)
        setVisitedIds((prev) => new Set(prev).add(rama.vuelveA))
        setActiveEdges(new Set([edgeId]))
        appendLog(
          'RETORNO',
          `${rama.etiquetaRetorno ?? '↺'} desde "${actual.label}" hacia "${target?.label ?? rama.vuelveA}".`
        )
        enfocarNodo(rama.vuelveA)
        return true
      }

      setRunning(false)
      appendLog('FIN', `Rama completada en "${actual.label}".`)
      return false
    }

    const idxMain = mainIndexById.get(activeId) ?? -1
    if (actual.tipo === 'decision' && decisionMode === 'no') {
      const ramaNo = (caso.ramas ?? []).find((r) => r.desde === actual.id)
      if (ramaNo && ramaNo.nodos.length > 0) {
        const firstBranchNode = ramaNo.nodos[0]
        const edgeId = `${actual.id}->${firstBranchNode.id}`
        guardarPaso()
        setActiveId(firstBranchNode.id)
        setSelectedId(firstBranchNode.id)
        setVisitedIds((prev) => new Set(prev).add(firstBranchNode.id))
        setActiveEdges(new Set([edgeId]))
        appendLog(
          'DECISIÓN',
          `"${actual.label}" → ${ramaNo.etiqueta ?? 'No'}: entra a "${firstBranchNode.label}".`
        )
        enfocarNodo(firstBranchNode.id)
        return true
      }
    }

    if (idxMain + 1 < caso.nodos.length) {
      const nextNode = caso.nodos[idxMain + 1]
      const edgeId = `${actual.id}->${nextNode.id}`
      guardarPaso()
      setActiveId(nextNode.id)
      setSelectedId(nextNode.id)
      setVisitedIds((prev) => new Set(prev).add(nextNode.id))
      setActiveEdges(new Set([edgeId]))

      if (actual.tipo === 'decision') {
        appendLog(
          'DECISIÓN',
          `"${actual.label}" → ${actual.salida ?? 'Sí'}: continúa a "${nextNode.label}".`
        )
      } else {
        appendLog(
          'PASO',
          `"${actual.label}" → "${nextNode.label}"${nextNode.rol ? ` [${nextNode.rol}]` : ''}.`
        )
      }
      enfocarNodo(nextNode.id)
      return true
    }

    setRunning(false)
    appendLog('FIN', `Flujo completado en "${actual.label}".`)
    return false
  }

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      const ok = ejecutarPaso()
      if (!ok) setRunning(false)
    }, speedMs)
    return () => clearInterval(timer)
  })

  const reiniciar = () => {
    setRunning(false)
    setHistorial([])
    setActiveId(inicioId)
    setSelectedId(inicioId)
    setVisitedIds(inicioId ? new Set([inicioId]) : new Set())
    setActiveEdges(new Set())
    setLogs([
      {
        ts: ahoraHora(),
        tag: 'RESET',
        texto: `Simulación reiniciada en "${caso.nodos[0]?.label ?? 'Inicio'}".`,
      },
    ])
    if (inicioId) enfocarNodo(inicioId)
  }

  const atras = () => {
    setRunning(false)
    if (!historial.length) return
    const previo = historial[historial.length - 1]
    setHistorial((prev) => prev.slice(0, -1))
    setActiveId(previo.activeId)
    setSelectedId(previo.selectedId)
    setVisitedIds(new Set(previo.visited))
    setActiveEdges(new Set(previo.edges))
    appendLog(
      'ATRÁS',
      `Token devuelto a "${allNodesMap.get(previo.activeId)?.label ?? previo.activeId}".`
    )
    enfocarNodo(previo.activeId)
  }

  const inspeccionado = allNodesMap.get(selectedId ?? activeId)
  const ramaDesdeActual = (caso.ramas ?? []).find((r) => r.desde === inspeccionado?.id)

  return (
    <div className="bpmn-proceso bpmn-proceso--compacto">
      <div className="bpmn-proceso__head">
        <span className="bpmn-proceso__icono" aria-hidden="true">
          {caso.icono}
        </span>
        <div>
          <h4>{caso.titulo}</h4>
          <p>{caso.subtitulo}</p>
        </div>
      </div>

      {caso.roles?.length > 0 && (
        <div className="bpmn-leyenda" aria-label="Roles del proceso">
          {caso.roles.map((r) => (
            <span key={r.nombre} className="bpmn-leyenda__rol">
              <i style={{ background: r.color }} />
              {r.nombre}
            </span>
          ))}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          borderRadius: '10px',
          background: '#12131a',
          border: '1px solid #262836',
          marginBottom: '10px',
          fontSize: '12px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={atras}
            disabled={!historial.length}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #475569',
              background: '#1e293b',
              color: '#e2e8f0',
              fontWeight: 600,
              cursor: 'pointer',
              opacity: historial.length ? 1 : 0.45,
            }}
          >
            ⟵ Anterior
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false)
              ejecutarPaso()
            }}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #3b82f6',
              background: '#172554',
              color: '#eff6ff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ⏭ Paso a paso
          </button>

          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: `1px solid ${running ? '#f59e0b' : '#22c55e'}`,
              background: running ? '#451a03' : '#052e16',
              color: '#f8fafc',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {running ? '⏸ Pausar' : '▶ Animar'}
          </button>

          <button
            type="button"
            onClick={reiniciar}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #475569',
              background: '#1e293b',
              color: '#e2e8f0',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ↺ Reiniciar
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#cbd5e1' }}>
            Decisión:
            <select
              value={decisionMode}
              onChange={(e) => {
                setDecisionMode(e.target.value)
                appendLog(
                  'CONFIG',
                  `Compuerta configurada para tomar salida "${e.target.value === 'si' ? 'Sí' : 'No'}" cuando aplique.`
                )
              }}
              style={{
                background: '#0b0c10',
                color: '#f8fafc',
                border: '1px solid #334155',
                borderRadius: '6px',
                padding: '3px 6px',
                fontSize: '11px',
              }}
            >
              <option value="si">Camino Sí (principal)</option>
              <option value="no">Camino No (rama/excepción)</option>
            </select>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#cbd5e1' }}>
            Velocidad:
            <select
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              style={{
                background: '#0b0c10',
                color: '#f8fafc',
                border: '1px solid #334155',
                borderRadius: '6px',
                padding: '3px 6px',
                fontSize: '11px',
              }}
            >
              <option value={1400}>Lenta (1.4s)</option>
              <option value={950}>Normal (0.95s)</option>
              <option value={500}>Rápida (0.5s)</option>
            </select>
          </label>
        </div>
      </div>

      <div
        style={{
          height: 280,
          borderRadius: 12,
          overflow: 'hidden',
          border: '1px solid #262630',
          background: '#0c0c10',
        }}
      >
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => {
            setSelectedId(node.id)
            appendLog('INSPECT', `Seleccionado "${node.data?.label ?? node.id}".`)
          }}
          fitView
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
        >
          <Background color="rgba(148,163,184,.08)" gap={24} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '10px',
          marginTop: '10px',
        }}
      >
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: '#101218',
            border: '1px solid #252836',
            fontSize: '12px',
          }}
        >
          <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: 6 }}>
            🎯 Selección inteligente
          </div>
          {inspeccionado ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, color: '#e2e8f0' }}>
              <div>
                <strong>Paso:</strong> {inspeccionado.label}
              </div>
              <div>
                <strong>Tipo BPMN:</strong> {inspeccionado.tipo}
                {inspeccionado.esRama ? ' (rama alternativa)' : ' (flujo principal)'}
              </div>
              <div>
                <strong>Responsable:</strong> {inspeccionado.rol ?? 'Evento / Sistema'}
              </div>
              <div>
                <strong>Estado:</strong>{' '}
                {inspeccionado.id === activeId
                  ? 'Token activo ahora'
                  : visitedIds.has(inspeccionado.id)
                    ? 'Visitado en esta ejecución'
                    : 'Pendiente'}
              </div>
              {inspeccionado.tipo === 'decision' && (
                <div style={{ color: '#fde68a' }}>
                  <strong>Rutas:</strong> {inspeccionado.salida ?? 'Sí'} (principal) /{' '}
                  {ramaDesdeActual?.etiqueta ?? 'No'} (
                  {ramaDesdeActual?.nodos?.[0]?.label ?? 'sin rama'})
                </div>
              )}
              {inspeccionado.tipo === 'decision' && ramaDesdeActual && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setDecisionMode('si')
                      appendLog(
                        'DECISIÓN',
                        `Compuerta "${inspeccionado.label}": se tomará la salida ${inspeccionado.salida ?? 'Sí'}.`
                      )
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #22c55e',
                      background: decisionMode === 'si' ? '#14532d' : '#0b1f14',
                      color: '#dcfce7',
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Tomar {inspeccionado.salida ?? 'Sí'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDecisionMode('no')
                      appendLog(
                        'DECISIÓN',
                        `Compuerta "${inspeccionado.label}": se tomará la rama ${ramaDesdeActual.etiqueta ?? 'No'}.`
                      )
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #f59e0b',
                      background: decisionMode === 'no' ? '#451a03' : '#1c1206',
                      color: '#fef3c7',
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Tomar {ramaDesdeActual.etiqueta ?? 'No'}
                  </button>
                </div>
              )}
              {inspeccionado.esRama && inspeccionado.ramaInfo?.vuelveA && (
                <div style={{ color: '#cbd5e1' }}>
                  <strong>Retorno:</strong> {inspeccionado.ramaInfo.etiquetaRetorno ?? '↺'} →{' '}
                  {allNodesMap.get(inspeccionado.ramaInfo.vuelveA)?.label ??
                    inspeccionado.ramaInfo.vuelveA}
                </div>
              )}
              {inspeccionado.id !== activeId && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(inspeccionado.id)
                    setVisitedIds((prev) => new Set(prev).add(inspeccionado.id))
                    appendLog('JUMP', `Token movido manualmente a "${inspeccionado.label}".`)
                    enfocarNodo(inspeccionado.id)
                  }}
                  style={{
                    marginTop: 4,
                    alignSelf: 'flex-start',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #38bdf8',
                    background: '#0c4a6e',
                    color: '#f0f9ff',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Mover token aquí
                </button>
              )}
            </div>
          ) : null}
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: '#090a0e',
            border: '1px solid #252836',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '11px',
            maxHeight: '155px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 6,
              color: '#94a3b8',
              fontWeight: 700,
            }}
          >
            <span>🖥 Consola de depuración</span>
            <button
              type="button"
              onClick={() => setLogs([])}
              style={{
                background: 'transparent',
                border: '1px solid #334155',
                color: '#cbd5e1',
                borderRadius: '5px',
                padding: '1px 6px',
                fontSize: '10px',
                cursor: 'pointer',
              }}
            >
              Limpiar
            </button>
          </div>
          {logs.length === 0 ? (
            <div style={{ color: '#64748b' }}>Sin eventos en consola.</div>
          ) : (
            logs.map((item, i) => (
              <div key={i} style={{ marginBottom: 4, lineHeight: 1.35, color: '#cbd5e1' }}>
                <span style={{ color: '#64748b' }}>[{item.ts}]</span>{' '}
                <span style={{ color: '#facc15', fontWeight: 700 }}>{item.tag}</span>{' '}
                <span>{item.texto}</span>
              </div>
            ))
          )}
          <div ref={consoleEndRef} />
        </div>
      </div>
    </div>
  )
}

function CasoFlowCard({ caso }) {
  return (
    <ReactFlowProvider>
      <CasoFlowInner caso={caso} />
    </ReactFlowProvider>
  )
}

export default function BpmnCasosUso() {
  return (
    <section className="doc-card doc-card--full bpmn-casos" id="bpmn-casos">
      <div className="bpmn-seccion__head">
        <span className="bpmn-seccion__icono">💼</span>
        <div>
          <h3>Casos de uso · un diagrama por caso</h3>
          <p>
            Ocho aplicaciones reales de BPMN con ejecución paso a paso,
            animación, selección inteligente y consola de depuración.
          </p>
        </div>
      </div>

      <DefinicionAnimada
        icono="💼"
        etiqueta="Definición"
        titulo="Un caso de uso BPMN traduce una situación real a un proceso ejecutable"
        texto="El caso de uso fija el alcance: quién participa, qué tareas se ejecutan, qué decisiones se toman y cómo termina el proceso. El mismo patrón (evento, tarea, compuerta, fin) se adapta a cualquier industria."
        puntos={[
          'Un diagrama por caso, con roles y responsabilidades claras.',
          'Las compuertas muestran validaciones y excepciones.',
          'Cada caso puede simularse paso a paso con su token.',
        ]}
        herramientas={['React Flow', '@xyflow/react', 'SVG animado (SMIL)', 'Framer Motion']}
        tipo="tarjetas"
        color="#22d3ee"
      />

      <FlujoPasoAPaso
        titulo="Cómo funciona: de un caso real a su diagrama"
        subtitulo="Las preguntas que conviene responder antes de dibujar. Cada respuesta abre una ruta de modelado distinta."
        color="#22d3ee"
        icono="🧭"
        nodos={[
          { id: 'cu-inicio', tipo: 'inicio', label: 'Caso real', siguiente: 'cu-mapear' },
          { id: 'cu-mapear', tipo: 'tarea', label: 'Mapear pasos y roles', siguiente: 'cu-decisiones' },
          {
            id: 'cu-decisiones',
            tipo: 'decision',
            label: '¿Hay decisiones?',
            si: 'cu-compuerta',
            no: 'cu-lineal',
            siTexto: 'modelar compuertas con condición',
            noTexto: 'flujo lineal de tareas',
          },
          { id: 'cu-compuerta', tipo: 'tarea', label: 'Dibujar compuertas y etiquetas', siguiente: 'cu-areas' },
          { id: 'cu-lineal', tipo: 'tarea', label: 'Encadenar tareas simples', siguiente: 'cu-fin-lineal' },
          { id: 'cu-fin-lineal', tipo: 'fin', label: 'Caso lineal modelado' },
          {
            id: 'cu-areas',
            tipo: 'decision',
            label: '¿Participan varias áreas?',
            si: 'cu-carriles',
            no: 'cu-unico',
            siTexto: 'usar pools y lanes',
            noTexto: 'un solo responsable',
          },
          { id: 'cu-carriles', tipo: 'tarea', label: 'Asignar pools y lanes', siguiente: 'cu-excepciones' },
          { id: 'cu-unico', tipo: 'tarea', label: 'Un responsable por tarea', siguiente: 'cu-fin-unico' },
          { id: 'cu-fin-unico', tipo: 'fin', label: 'Caso con un responsable' },
          {
            id: 'cu-excepciones',
            tipo: 'decision',
            label: '¿Hay excepciones?',
            si: 'cu-ruta',
            no: 'cu-fin',
            siTexto: 'ruta alternativa y evento de fin propio',
            noTexto: 'cerrar con un único fin',
          },
          { id: 'cu-ruta', tipo: 'tarea', label: 'Modelar ruta alternativa', siguiente: 'cu-fin-ruta' },
          { id: 'cu-fin-ruta', tipo: 'fin', label: 'Caso con excepción modelado' },
          { id: 'cu-fin', tipo: 'fin', label: 'Caso feliz modelado' },
        ]}
        nota="En los ocho casos de esta sección puedes cambiar la decisión de la compuerta y avanzar o retroceder paso a paso para comparar el camino feliz con la excepción."
      />

      <div className="bpmn-casos__lista">
        {casos.map((caso) => (
          <CasoFlowCard key={caso.id} caso={caso} />
        ))}
      </div>
    </section>
  )
}