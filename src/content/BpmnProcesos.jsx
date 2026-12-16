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

const ROLES = {
  empleado: '#60a5fa',
  rrhh: '#a78bfa',
  jefe: '#34d399',
  mesero: '#22d3ee',
  cocina: '#fb923c',
  caja: '#34d399',
  recepcion: '#60a5fa',
  taller: '#fb923c',
  supervisor: '#a78bfa',
  atencion: '#60a5fa',
  logistica: '#22d3ee',
  operaciones: '#a78bfa',
  repartidor: '#34d399',
  comercial: '#60a5fa',
  credito: '#a78bfa',
  almacen: '#fbbf24',
  n1: '#60a5fa',
  n2: '#a78bfa',
  desarrollo: '#fbbf24',
  devops: '#34d399',
}

const procesos = [
  {
    id: 'vacaciones',
    titulo: 'Solicitud de vacaciones de un empleado',
    subtitulo:
      'El empleado registra la solicitud, RRHH valida el saldo y el jefe aprueba. Si no hay saldo, la solicitud vuelve para ajustar fechas.',
    roles: [
      { nombre: 'Empleado', color: ROLES.empleado },
      { nombre: 'RRHH', color: ROLES.rrhh },
      { nombre: 'Jefe', color: ROLES.jefe },
    ],
    nodos: [
      { id: 'p1-inicio', tipo: 'inicio', label: 'Solicitud de vacaciones' },
      { id: 'p1-registrar', tipo: 'tarea', label: 'Registrar solicitud', rol: 'Empleado' },
      { id: 'p1-saldo', tipo: 'decision', label: '¿Saldo suficiente?', rol: 'RRHH', salida: 'Sí' },
      { id: 'p1-aprobar', tipo: 'tarea', label: 'Aprobar solicitud', rol: 'Jefe' },
      { id: 'p1-notificar', tipo: 'tarea', label: 'Notificar resultado', rol: 'RRHH' },
      { id: 'p1-fin', tipo: 'fin', label: 'Proceso cerrado' },
    ],
    ramas: [
      {
        desde: 'p1-saldo',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'p1-ajustar', tipo: 'tarea', label: 'Rechazar y ajustar fechas', rol: 'Empleado' },
        ],
        vuelveA: 'p1-registrar',
        etiquetaRetorno: '↺ nueva solicitud',
      },
    ],
    nota:
      'La compuerta XOR obliga a elegir un solo camino. Si el saldo no alcanza, el flujo regresa a registrar la solicitud con otras fechas en lugar de terminar el proceso.',
  },
  {
    id: 'restaurante',
    titulo: 'Atención y preparación de platos en un restaurante',
    subtitulo:
      'El mesero toma el pedido y cocina lo prepara. Si faltan ingredientes se abre una ruta de reposición que puede terminar cancelando el pedido.',
    roles: [
      { nombre: 'Mesero', color: ROLES.mesero },
      { nombre: 'Cocina', color: ROLES.cocina },
      { nombre: 'Caja', color: ROLES.caja },
    ],
    nodos: [
      { id: 'p2-inicio', tipo: 'inicio', label: 'Cliente llega' },
      { id: 'p2-pedido', tipo: 'tarea', label: 'Tomar pedido', rol: 'Mesero' },
      { id: 'p2-ingredientes', tipo: 'decision', label: '¿Ingredientes disponibles?', rol: 'Cocina', salida: 'Sí' },
      { id: 'p2-preparar', tipo: 'tarea', label: 'Preparar y emplatar', rol: 'Cocina' },
      { id: 'p2-servir', tipo: 'tarea', label: 'Servir el plato', rol: 'Mesero' },
      { id: 'p2-cobrar', tipo: 'tarea', label: 'Cobrar y cerrar', rol: 'Caja' },
      { id: 'p2-fin', tipo: 'fin', label: 'Pedido cerrado' },
    ],
    ramas: [
      {
        desde: 'p2-ingredientes',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'p2-reponer', tipo: 'tarea', label: 'Solicitar reposición', rol: 'Cocina' },
          { id: 'p2-proveedor', tipo: 'decision', label: '¿Proveedor responde?', rol: 'Cocina', salida: 'Sí' },
        ],
        vuelveA: 'p2-preparar',
        etiquetaRetorno: '↺ ya hay stock',
      },
      {
        desde: 'p2-proveedor',
        etiqueta: 'No',
        nivel: 2,
        nodos: [{ id: 'p2-cancelado', tipo: 'fin', label: 'Cancelar pedido' }],
      },
    ],
    nota:
      'La primera decisión separa el camino feliz de la reposición. La segunda decisión demuestra que una rama puede tener su propia compuerta y terminar en un fin distinto.',
  },
  {
    id: 'autos',
    titulo: 'Control y mantenimiento de autos',
    subtitulo:
      'Recepción inspecciona el vehículo, el taller ejecuta el mantenimiento y el supervisor valida la calidad. Las reparaciones extra se autorizan con el cliente.',
    roles: [
      { nombre: 'Recepción', color: ROLES.recepcion },
      { nombre: 'Taller', color: ROLES.taller },
      { nombre: 'Supervisor', color: ROLES.supervisor },
    ],
    nodos: [
      { id: 'p3-inicio', tipo: 'inicio', label: 'Vehículo llega' },
      { id: 'p3-recepcion', tipo: 'tarea', label: 'Recibir e inspeccionar', rol: 'Recepción' },
      { id: 'p3-mantenimiento', tipo: 'decision', label: '¿Requiere mantenimiento?', rol: 'Recepción', salida: 'Sí' },
      { id: 'p3-mantener', tipo: 'tarea', label: 'Realizar mantenimiento', rol: 'Taller' },
      { id: 'p3-extra', tipo: 'decision', label: '¿Reparación adicional?', rol: 'Taller', salida: 'No' },
      { id: 'p3-calidad', tipo: 'tarea', label: 'Prueba de calidad', rol: 'Taller' },
      { id: 'p3-aprobado', tipo: 'decision', label: '¿Aprobado?', rol: 'Supervisor', salida: 'Sí' },
      { id: 'p3-entregar', tipo: 'tarea', label: 'Entregar vehículo', rol: 'Recepción' },
      { id: 'p3-fin', tipo: 'fin', label: 'Servicio cerrado' },
    ],
    ramas: [
      {
        desde: 'p3-mantenimiento',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'p3-sin-servicio', tipo: 'tarea', label: 'Entregar sin servicio', rol: 'Recepción' },
          { id: 'p3-devuelto', tipo: 'fin', label: 'Vehículo devuelto' },
        ],
      },
      {
        desde: 'p3-extra',
        etiqueta: 'Sí',
        nivel: 2,
        nodos: [
          { id: 'p3-autorizar', tipo: 'tarea', label: 'Autorizar con cliente', rol: 'Recepción' },
        ],
        vuelveA: 'p3-mantener',
        etiquetaRetorno: '↺ reparar',
      },
      {
        desde: 'p3-aprobado',
        etiqueta: 'No',
        nivel: 3,
        nodos: [
          { id: 'p3-corregir', tipo: 'tarea', label: 'Corregir fallas', rol: 'Taller' },
        ],
        vuelveA: 'p3-calidad',
        etiquetaRetorno: '↺ nueva prueba',
      },
    ],
    nota:
      'Tres decisiones encadenadas: sin mantenimiento se entrega igual; una reparación extra exige autorización; y si la prueba de calidad falla, el vehículo vuelve al taller antes de entregarse.',
  },
  {
    id: 'encomiendas',
    titulo: 'Envío y entrega de encomiendas',
    subtitulo:
      'Se validan los datos, se clasifica la ruta y se hace seguimiento. La entrega puede reintentarse; al tercer intento fallido, la encomienda se devuelve.',
    roles: [
      { nombre: 'Atención', color: ROLES.atencion },
      { nombre: 'Logística', color: ROLES.logistica },
      { nombre: 'Operaciones', color: ROLES.operaciones },
      { nombre: 'Repartidor', color: ROLES.repartidor },
    ],
    nodos: [
      { id: 'p4-inicio', tipo: 'inicio', label: 'Registrar envío' },
      { id: 'p4-validar', tipo: 'tarea', label: 'Validar datos', rol: 'Atención' },
      { id: 'p4-datos', tipo: 'decision', label: '¿Datos válidos?', rol: 'Atención', salida: 'Sí' },
      { id: 'p4-clasificar', tipo: 'tarea', label: 'Clasificar envío', rol: 'Logística' },
      { id: 'p4-nacional', tipo: 'decision', label: '¿Destino nacional?', rol: 'Logística', salida: 'Sí' },
      { id: 'p4-transporte', tipo: 'tarea', label: 'Transporte y seguimiento', rol: 'Operaciones' },
      { id: 'p4-entregado', tipo: 'decision', label: '¿Entregado?', rol: 'Repartidor', salida: 'Sí' },
      { id: 'p4-confirmar', tipo: 'tarea', label: 'Confirmar entrega', rol: 'Repartidor' },
      { id: 'p4-fin', tipo: 'fin', label: 'Encomienda entregada' },
    ],
    ramas: [
      {
        desde: 'p4-datos',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'p4-corregir', tipo: 'tarea', label: 'Notificar corrección', rol: 'Atención' },
        ],
        vuelveA: 'p4-validar',
        etiquetaRetorno: '↺ corregir datos',
      },
      {
        desde: 'p4-nacional',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'p4-aereo', tipo: 'tarea', label: 'Gestionar ruta aérea', rol: 'Operaciones' },
        ],
        vuelveA: 'p4-transporte',
        etiquetaRetorno: '↺ en tránsito',
      },
      {
        desde: 'p4-entregado',
        etiqueta: 'No',
        nivel: 2,
        nodos: [
          { id: 'p4-reintentar', tipo: 'tarea', label: 'Reintentar entrega', rol: 'Repartidor' },
          { id: 'p4-tercer', tipo: 'decision', label: '¿Tercer intento?', rol: 'Repartidor', salida: 'Sí' },
        ],
        vuelveA: 'p4-entregado',
        etiquetaRetorno: '↺ otro intento',
      },
      {
        desde: 'p4-tercer',
        etiqueta: 'Sí',
        nivel: 3,
        nodos: [
          { id: 'p4-devolver', tipo: 'fin', label: 'Devolver al remitente' },
        ],
      },
    ],
    nota:
      'Se muestran tres decisiones reales: validación de datos, destino nacional o internacional y entrega fallida. El flujo de devolución solo se activa cuando se agota el tercer intento.',
  },
  {
    id: 'b2b',
    titulo: 'Gestión de pedidos B2B (mayorista)',
    subtitulo:
      'El pedido pasa por validación de cliente, crédito y stock. Cada compuerta puede abrir una ruta alternativa antes de despachar.',
    roles: [
      { nombre: 'Comercial', color: ROLES.comercial },
      { nombre: 'Crédito', color: ROLES.credito },
      { nombre: 'Almacén', color: ROLES.almacen },
      { nombre: 'Logística', color: ROLES.logistica },
    ],
    nodos: [
      { id: 'p5-inicio', tipo: 'inicio', label: 'Pedido mayorista' },
      { id: 'p5-cliente', tipo: 'decision', label: '¿Cliente activo?', rol: 'Comercial', salida: 'Sí' },
      { id: 'p5-credito', tipo: 'tarea', label: 'Evaluar crédito', rol: 'Crédito' },
      { id: 'p5-aprobado', tipo: 'decision', label: '¿Crédito aprobado?', rol: 'Crédito', salida: 'Sí' },
      { id: 'p5-stock', tipo: 'tarea', label: 'Reservar y preparar', rol: 'Almacén' },
      { id: 'p5-disponible', tipo: 'decision', label: '¿Stock disponible?', rol: 'Almacén', salida: 'Sí' },
      { id: 'p5-despachar', tipo: 'tarea', label: 'Despachar pedido', rol: 'Logística' },
      { id: 'p5-fin', tipo: 'fin', label: 'Pedido entregado' },
    ],
    ramas: [
      {
        desde: 'p5-cliente',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'p5-rechazar', tipo: 'tarea', label: 'Rechazar pedido', rol: 'Comercial' },
          { id: 'p5-rechazado-fin', tipo: 'fin', label: 'Pedido rechazado' },
        ],
      },
      {
        desde: 'p5-aprobado',
        etiqueta: 'No',
        nivel: 1,
        nodos: [
          { id: 'p5-anticipo', tipo: 'tarea', label: 'Solicitar anticipo', rol: 'Crédito' },
          { id: 'p5-pago', tipo: 'decision', label: '¿Pago recibido?', rol: 'Crédito', salida: 'Sí' },
        ],
        vuelveA: 'p5-stock',
        etiquetaRetorno: '↺ continuar',
      },
      {
        desde: 'p5-pago',
        etiqueta: 'No',
        nivel: 2,
        nodos: [{ id: 'p5-cancelar', tipo: 'fin', label: 'Cancelar pedido' }],
      },
      {
        desde: 'p5-disponible',
        etiqueta: 'No',
        nivel: 2,
        nodos: [
          { id: 'p5-comprar', tipo: 'tarea', label: 'Comprar a proveedor', rol: 'Almacén' },
        ],
        vuelveA: 'p5-stock',
        etiquetaRetorno: '↺ reponer stock',
      },
    ],
    nota:
      'El proceso B2B combina tres compuertas: cliente activo, crédito aprobado y stock disponible. Las rutas de anticipo y compra a proveedor vuelven al flujo principal cuando se resuelven.',
  },
  {
    id: 'tickets',
    titulo: 'Atención de tickets de soporte',
    subtitulo:
      'El ticket se clasifica y se resuelve en primer nivel. Si es crítico o no se resuelve, se escala a N2, donde puede requerir desarrollo y despliegue.',
    roles: [
      { nombre: 'N1', color: ROLES.n1 },
      { nombre: 'N2', color: ROLES.n2 },
      { nombre: 'Desarrollo', color: ROLES.desarrollo },
      { nombre: 'DevOps', color: ROLES.devops },
    ],
    nodos: [
      { id: 'p6-inicio', tipo: 'inicio', label: 'Ticket recibido' },
      { id: 'p6-clasificar', tipo: 'tarea', label: 'Clasificar ticket', rol: 'N1' },
      { id: 'p6-critico', tipo: 'decision', label: '¿Crítico?', rol: 'N1', salida: 'No' },
      { id: 'p6-resolver', tipo: 'tarea', label: 'Resolver en N1', rol: 'N1' },
      { id: 'p6-resuelto', tipo: 'decision', label: '¿Resuelto?', rol: 'N1', salida: 'Sí' },
      { id: 'p6-notificar', tipo: 'tarea', label: 'Notificar solución', rol: 'N1' },
      { id: 'p6-fin', tipo: 'fin', label: 'Ticket cerrado' },
    ],
    ramas: [
      {
        desde: 'p6-critico',
        etiqueta: 'Sí',
        nivel: 1,
        nodos: [
          { id: 'p6-escalar', tipo: 'tarea', label: 'Escalar a N2', rol: 'N2' },
          { id: 'p6-diagnosticar', tipo: 'tarea', label: 'Diagnosticar causa', rol: 'N2' },
          { id: 'p6-cambio', tipo: 'decision', label: '¿Requiere cambio?', rol: 'N2', salida: 'No' },
        ],
        vuelveA: 'p6-notificar',
        etiquetaRetorno: 'No, workaround',
      },
      {
        desde: 'p6-cambio',
        etiqueta: 'Sí',
        nivel: 2,
        nodos: [
          { id: 'p6-desarrollar', tipo: 'tarea', label: 'Desarrollar parche', rol: 'Desarrollo' },
          { id: 'p6-desplegar', tipo: 'tarea', label: 'Desplegar', rol: 'DevOps' },
        ],
        vuelveA: 'p6-notificar',
        etiquetaRetorno: '↺ notificar',
      },
      {
        desde: 'p6-resuelto',
        etiqueta: 'No',
        nivel: 3,
        nodos: [
          { id: 'p6-reabrir', tipo: 'tarea', label: 'Reabrir y priorizar', rol: 'N1' },
        ],
        vuelveA: 'p6-clasificar',
        etiquetaRetorno: '↺ reclasificar',
      },
    ],
    nota:
      'Los tickets críticos se escalan; los que no se resuelven vuelven a clasificarse. La compuerta de N2 decide si basta un workaround o si hace falta un parche y un despliegue.',
  },
]

function BpmnProcesoNode({ data, selected }) {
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
        minWidth: esEvento ? 104 : esDecision ? 132 : 154,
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
        opacity: visitado || activo ? 1 : 0.86,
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

const nodeTypes = { bpmnProcesoNode: BpmnProcesoNode }

function construirGrafoProceso(proceso, { activeId, visitedIds, activeEdges }) {
  const colorRol = Object.fromEntries((proceso.roles ?? []).map((r) => [r.nombre, r.color]))
  const colStep = 215
  const rowStep = 135
  const posById = new Map()
  const mainIndexById = new Map()
  const ramaMetaById = new Map()

  proceso.nodos.forEach((n, idx) => mainIndexById.set(n.id, idx))
  for (const r of proceso.ramas ?? []) {
    r.nodos.forEach((rn, j) => {
      ramaMetaById.set(rn.id, { rama: r, index: j })
    })
  }

  const rfNodes = proceso.nodos.map((nodo, idx) => {
    const position = { x: idx * colStep + 24, y: 40 }
    posById.set(nodo.id, position)
    return {
      id: nodo.id,
      type: 'bpmnProcesoNode',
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
  for (let i = 1; i < proceso.nodos.length; i++) {
    const prev = proceso.nodos[i - 1]
    const curr = proceso.nodos[i]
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

  for (const r of proceso.ramas ?? []) {
    const nivel = r.nivel ?? 1
    const origenPos = posById.get(r.desde) ?? { x: 120, y: 40 }
    const baseX = origenPos.x

    r.nodos.forEach((rn, j) => {
      const position = { x: baseX + j * colStep, y: 40 + nivel * rowStep }
      posById.set(rn.id, position)
      rfNodes.push({
        id: rn.id,
        type: 'bpmnProcesoNode',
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

function ProcesoFlowInner({ proceso, numero }) {
  const { setCenter } = useReactFlow()
  const inicioId = proceso.nodos[0]?.id ?? null

  const [activeId, setActiveId] = useState(inicioId)
  const [selectedId, setSelectedId] = useState(inicioId)
  const [visitedIds, setVisitedIds] = useState(() => (inicioId ? new Set([inicioId]) : new Set()))
  const [activeEdges, setActiveEdges] = useState(() => new Set())
  const [decisionMode, setDecisionMode] = useState('principal') // 'principal' | 'alternativa'
  const [running, setRunning] = useState(false)
  const [speedMs, setSpeedMs] = useState(950)
  const [historial, setHistorial] = useState([])
  const [logs, setLogs] = useState(() => [
    {
      ts: ahoraHora(),
      tag: 'INIT',
      texto: `Proceso #${numero} listo en "${proceso.nodos[0]?.label ?? 'Inicio'}".`,
    },
  ])

  const consoleEndRef = useRef(null)

  const { rfNodes, rfEdges, mainIndexById, ramaMetaById, posById } = useMemo(
    () => construirGrafoProceso(proceso, { activeId, visitedIds, activeEdges }),
    [proceso, activeId, visitedIds, activeEdges]
  )

  const allNodesMap = useMemo(() => {
    const map = new Map()
    for (const n of proceso.nodos) map.set(n.id, { ...n, esRama: false, ramaInfo: null })
    for (const r of proceso.ramas ?? []) {
      for (const rn of r.nodos) map.set(rn.id, { ...rn, esRama: true, ramaInfo: r })
    }
    return map
  }, [proceso])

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

    // Si el nodo actual es una decisión en una rama y el usuario eligió alternativa
    const ramaDesdeNodo = (proceso.ramas ?? []).find((r) => r.desde === actual.id)
    if (actual.tipo === 'decision' && decisionMode === 'alternativa' && ramaDesdeNodo?.nodos?.length) {
      const firstBranchNode = ramaDesdeNodo.nodos[0]
      const edgeId = `${actual.id}->${firstBranchNode.id}`
      guardarPaso()
      setActiveId(firstBranchNode.id)
      setSelectedId(firstBranchNode.id)
      setVisitedIds((prev) => new Set(prev).add(firstBranchNode.id))
      setActiveEdges(new Set([edgeId]))
      appendLog(
        'DECISIÓN',
        `"${actual.label}" → ${ramaDesdeNodo.etiqueta ?? 'Alt'}: entra a "${firstBranchNode.label}".`
      )
      enfocarNodo(firstBranchNode.id)
      return true
    }

    // Si estamos dentro de una rama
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
      appendLog('FIN', `Rama finalizada en "${actual.label}".`)
      return false
    }

    // Flujo principal
    const idxMain = mainIndexById.get(activeId) ?? -1
    if (idxMain + 1 < proceso.nodos.length) {
      const nextNode = proceso.nodos[idxMain + 1]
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
        texto: `Proceso #${numero} reiniciado en "${proceso.nodos[0]?.label ?? 'Inicio'}".`,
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
  const ramaDesdeActual = (proceso.ramas ?? []).find((r) => r.desde === inspeccionado?.id)

  return (
    <div className="bpmn-proceso">
      <div className="bpmn-proceso__head">
        <span className="bpmn-proceso__icono" aria-hidden="true">
          🏭 #{numero}
        </span>
        <div>
          <h4>{proceso.titulo}</h4>
          <p>{proceso.subtitulo}</p>
        </div>
      </div>

      {proceso.roles?.length > 0 && (
        <div className="bpmn-leyenda" aria-label="Roles del proceso">
          {proceso.roles.map((r) => (
            <span key={r.nombre} className="bpmn-leyenda__rol">
              <i style={{ background: r.color }} />
              {r.nombre}
            </span>
          ))}
        </div>
      )}

      {/* Controles paso a paso y animación */}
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
            Compuerta:
            <select
              value={decisionMode}
              onChange={(e) => {
                setDecisionMode(e.target.value)
                appendLog(
                  'CONFIG',
                  `Compuertas en modo "${e.target.value === 'principal' ? 'Salida principal' : 'Rama alternativa'}".`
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
              <option value="principal">Salida principal</option>
              <option value="alternativa">Rama alternativa</option>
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

      {/* Diagrama React Flow */}
      <div
        style={{
          height: 310,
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

      {/* Selección inteligente + Consola de depuración */}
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
                {inspeccionado.esRama ? ' (rama)' : ' (flujo principal)'}
              </div>
              <div>
                <strong>Responsable:</strong> {inspeccionado.rol ?? 'Evento / Sistema'}
              </div>
              <div>
                <strong>Estado:</strong>{' '}
                {inspeccionado.id === activeId
                  ? 'Token activo ahora'
                  : visitedIds.has(inspeccionado.id)
                    ? 'Visitado'
                    : 'Pendiente'}
              </div>
              {inspeccionado.tipo === 'decision' && (
                <div style={{ color: '#fde68a' }}>
                  <strong>Salida principal:</strong> {inspeccionado.salida ?? 'Sí'} ·{' '}
                  <strong>Rama:</strong> {ramaDesdeActual?.etiqueta ?? '—'} (
                  {ramaDesdeActual?.nodos?.[0]?.label ?? 'sin rama'})
                </div>
              )}
              {inspeccionado.tipo === 'decision' && ramaDesdeActual && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setDecisionMode('principal')
                      appendLog(
                        'DECISIÓN',
                        `Compuerta "${inspeccionado.label}": se tomará la salida ${inspeccionado.salida ?? 'Sí'}.`
                      )
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #22c55e',
                      background: decisionMode === 'principal' ? '#14532d' : '#0b1f14',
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
                      setDecisionMode('alternativa')
                      appendLog(
                        'DECISIÓN',
                        `Compuerta "${inspeccionado.label}": se tomará la rama ${ramaDesdeActual.etiqueta ?? 'No'}.`
                      )
                    }}
                    style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #f59e0b',
                      background: decisionMode === 'alternativa' ? '#451a03' : '#1c1206',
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
                    appendLog('JUMP', `Token movido a "${inspeccionado.label}".`)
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

      {proceso.nota && (
        <p style={{ marginTop: 10, fontSize: 12, color: '#94a3b8', lineHeight: 1.45 }}>
          {proceso.nota}
        </p>
      )}
    </div>
  )
}

function ProcesoFlowCard({ proceso, numero }) {
  return (
    <ReactFlowProvider>
      <ProcesoFlowInner proceso={proceso} numero={numero} />
    </ReactFlowProvider>
  )
}

export default function BpmnProcesos() {
  return (
    <section className="doc-card doc-card--full bpmn-procesos" id="bpmn-procesos">
      <div className="bpmn-seccion__head">
        <span className="bpmn-seccion__icono">🏭</span>
        <div>
          <h3>Ejemplos de Procesos Empresariales</h3>
          <p>
            Seis procesos completos con figuras geométricas BPMN, roles,
            decisiones, ejecución paso a paso, selección inteligente y consola.
          </p>
        </div>
      </div>

      <DefinicionAnimada
        icono="🏭"
        etiqueta="Definición"
        titulo="Un proceso de negocio es una secuencia de trabajo con un objetivo y un responsable"
        texto="En BPMN cada proceso se dibuja de izquierda a derecha: empieza con un evento, avanza por tareas asignadas a roles y usa compuertas para decidir. El token representa una instancia concreta que recorre ese camino."
        puntos={[
          'Cada tarea declara quién la ejecuta (rol o lane).',
          'Cada compuerta declara la condición de sus salidas.',
          'Las excepciones y reprocesos se modelan con rutas alternativas.',
          'El proceso termina en uno o varios eventos de fin.',
        ]}
        herramientas={['React Flow', '@xyflow/react', 'SVG animado (SMIL)', 'Framer Motion']}
        tipo="carriles"
        color="#fb923c"
      />

      <FlujoPasoAPaso
        titulo="Cómo funciona: recorrido de un proceso"
        subtitulo="La misma lógica que aplican los seis procesos de esta sección: tarea, compuerta, ruta alternativa y cierre."
        color="#fb923c"
        icono="🧭"
        nodos={[
          { id: 'pr-inicio', tipo: 'inicio', label: 'Evento de inicio', siguiente: 'pr-tarea' },
          { id: 'pr-tarea', tipo: 'tarea', label: 'Ejecutar tarea', siguiente: 'pr-compuerta' },
          {
            id: 'pr-compuerta',
            tipo: 'decision',
            label: '¿Se cumple la condición?',
            si: 'pr-si',
            no: 'pr-rama',
            siTexto: 'seguir por la salida principal',
            noTexto: 'abrir ruta alternativa',
          },
          { id: 'pr-si', tipo: 'tarea', label: 'Continuar por la salida Sí', siguiente: 'pr-fin' },
          { id: 'pr-rama', tipo: 'tarea', label: 'Ruta alternativa o excepción', siguiente: 'pr-reintento' },
          {
            id: 'pr-reintento',
            tipo: 'decision',
            label: '¿Se puede reintentar?',
            si: 'pr-retorno',
            no: 'pr-fin-error',
            siTexto: 'volver al paso anterior',
            noTexto: 'cerrar con excepción',
          },
          { id: 'pr-retorno', tipo: 'tarea', label: 'Volver a ejecutar la tarea', siguiente: 'pr-tarea' },
          { id: 'pr-fin-error', tipo: 'excepcion', label: 'Proceso con excepción' },
          { id: 'pr-fin', tipo: 'fin', label: 'Proceso cerrado' },
        ]}
        nota="Las compuertas de cada proceso real se simulan con el selector «Compuerta» y con los botones de la selección inteligente: así puedes ver el camino principal o la ruta alternativa sin salir del diagrama."
      />

      <div className="bpmn-procesos__lista">
        {procesos.map((proceso, i) => (
          <ProcesoFlowCard key={proceso.id} proceso={proceso} numero={i + 1} />
        ))}
      </div>
    </section>
  )
}