import React, { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import ToastAlert from '../../components/admin/ToastAlert'
import FieldMessage from '../../components/FieldMessage'
import { orderService, productService, userService } from '../../services/api'
import { validateAddress, inputBorderClass } from '../../utils/validators'

const STATUS_STYLES = {
  Pendiente: 'bg-amber-100 text-amber-800 border-amber-200',
  'En Preparacion': 'bg-purple-100 text-purple-800 border-purple-200',
  'Listo en Cocina': 'bg-blue-100 text-blue-800 border-blue-200',
  'En Camino': 'bg-cyan-100 text-cyan-800 border-cyan-200',
  Completado: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Entregado: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Cancelado: 'bg-rose-100 text-rose-800 border-rose-200'
}

const STATUS_LABELS = {
  Pendiente: '⏳ Pendiente (Sin repostero)',
  'En Preparacion': '🧁 En Preparación (Cocina)',
  'Listo en Cocina': '📦 Listo en Cocina (Esperando repartidor)',
  'En Camino': '🛵 En Camino',
  Completado: '✅ Completado',
  Entregado: '✅ Completado',
  Cancelado: '❌ Cancelado'
}

const PAY_BADGE_STYLES = {
  Aprobada: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pendiente: 'bg-amber-50 text-amber-800 border-amber-200',
  Rechazada: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelada: 'bg-gray-100 text-gray-700 border-gray-300'
}

function formatDateTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function AdminOrders() {
  const { currentUser, refreshNotifications } = useOutletContext() || {}
  const isAdmin = currentUser?.rol === 'Administrador' || currentUser?.rol_id === 1
  const isRepostero = currentUser?.rol === 'Empleado' && currentUser?.subrol === 'Repostero'
  const isRepartidor = currentUser?.rol === 'Empleado' && currentUser?.subrol === 'Repartidor'
  const isEmployeeWithoutSubrol = currentUser?.rol === 'Empleado' && !currentUser?.subrol

  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoadingId, setActionLoadingId] = useState(null)
  const [apiError, setApiError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })

  const [activeTab, setActiveTab] = useState(() => {
    if (isRepostero) return 'cocina_disponibles'
    if (isRepartidor) return 'reparto_disponibles'
    return 'Todos'
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [loadingReport, setLoadingReport] = useState(false)
  const [reportData, setReportData] = useState(null)

  // Modal Registrar Pedido Pendiente
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [savingOrder, setSavingOrder] = useState(false)
  const [modalError, setModalError] = useState('')
  const [orderTouched, setOrderTouched] = useState({})
  const [newOrderForm, setNewOrderForm] = useState({
    cliente_id: '',
    metodo_pago: 'Transferencia',
    direccion_entrega: '',
    notas: '',
    items: [{ producto_id: '', cantidad: 1 }]
  })

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setApiError('')

    const requests = [
      orderService.getAll(),
      productService.getAll({ solo_activos: true }),
      isAdmin ? userService.getAll() : Promise.resolve({ ok: false, skipped: true })
    ]
    const [oRes, pRes, uRes] = await Promise.all(requests)

    if (oRes.ok && Array.isArray(oRes.data)) {
      setOrders(oRes.data)
    } else if (!oRes.ok) {
      setApiError(oRes.error || 'No fue posible cargar los pedidos.')
    }

    if (pRes.ok && Array.isArray(pRes.data)) {
      setProducts(pRes.data)
    }
    if (uRes.ok && Array.isArray(uRes.data)) {
      setUsers(uRes.data)
    }

    if (!silent) setLoading(false)
  }, [isAdmin])

  useEffect(() => {
    loadData()
    const timer = setInterval(() => {
      loadData(true)
    }, 10000)
    return () => clearInterval(timer)
  }, [loadData])

  const syncAfterAction = async (updatedOrder, successMessage) => {
    setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)))
    setToast({ message: successMessage, type: 'success' })
    if (refreshNotifications) refreshNotifications()
  }

  const handleOrderAction = async (orderId, actionFn, successMessage) => {
    setActionLoadingId(orderId)
    const res = await actionFn(orderId)
    setActionLoadingId(null)

    if (!res.ok) {
      setToast({ message: res.error || 'No fue posible actualizar el pedido.', type: 'error' })
      loadData(true)
      return
    }
    await syncAfterAction(res.data, successMessage)
  }

  const handleCancelOrder = async (orderId) => {
    setActionLoadingId(orderId)
    const res = await orderService.updateStatus(orderId, 'Cancelado')
    setActionLoadingId(null)
    if (!res.ok) {
      setToast({ message: res.error || 'No fue posible cancelar el pedido.', type: 'error' })
      return
    }
    await syncAfterAction(res.data, `Pedido #${orderId} marcado como Cancelado.`)
  }

  const handleManualStatusChange = async (orderId, nextStatus) => {
    setActionLoadingId(orderId)
    const res = await orderService.updateStatus(orderId, nextStatus)
    setActionLoadingId(null)
    if (!res.ok) {
      setToast({ message: res.error || 'No fue posible actualizar el estado.', type: 'error' })
      return
    }
    await syncAfterAction(res.data, `Pedido #${orderId} actualizado a ${nextStatus}.`)
  }

  const handleOpenReport = async () => {
    setIsReportOpen(true)
    setLoadingReport(true)
    const res = await orderService.getSalesReport({
      fecha_inicio: fechaInicio || undefined,
      fecha_fin: fechaFin || undefined
    })
    setLoadingReport(false)
    if (res.ok && res.data) {
      setReportData(res.data)
    } else {
      setToast({ message: res.error || 'No se pudo generar el reporte de ventas.', type: 'error' })
    }
  }

  const handleExportCsv = () => {
    const headers = ['Pedido', 'Fecha', 'Cliente', 'Estado', 'Metodo Pago', 'Estado Pago', 'Total']
    const rows = filteredOrders.map((o) => {
      const client = o.usuario ? `${o.usuario.nombre} ${o.usuario.apellido}` : o.nombre_contacto || `Usuario #${o.usuario_id}`
      const latestPay = o.pagos && o.pagos.length > 0 ? [...o.pagos].sort((a, b) => b.id - a.id)[0] : null
      return [
        o.id,
        o.fecha_pedido,
        `"${client.replace(/"/g, '""')}"`,
        o.estado,
        `"${o.metodo_pago}"`,
        latestPay ? latestPay.estado : 'N/A',
        o.total
      ].join(',')
    })
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `reporte_ventas_dulce_delicia.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleOpenCreateModal = () => {
    setModalError('')
    setOrderTouched({})
    const firstProductId = products[0]?.id ? String(products[0].id) : ''
    setNewOrderForm({
      cliente_id: currentUser?.id ? String(currentUser.id) : '',
      metodo_pago: 'Transferencia',
      direccion_entrega: '',
      notas: '',
      items: [{ producto_id: firstProductId, cantidad: 1 }]
    })
    setIsCreateOpen(true)
  }

  const handleAddOrderItem = () => {
    const firstProductId = products[0]?.id ? String(products[0].id) : ''
    setNewOrderForm((prev) => ({
      ...prev,
      items: [...prev.items, { producto_id: firstProductId, cantidad: 1 }]
    }))
    setOrderTouched((prev) => ({ ...prev, items: true }))
  }

  const handleRemoveOrderItem = (idx) => {
    setNewOrderForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx)
    }))
    setOrderTouched((prev) => ({ ...prev, items: true }))
  }

  const handleItemChange = (idx, field, value) => {
    setNewOrderForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    }))
    setOrderTouched((prev) => ({ ...prev, items: true }))
    if (modalError) setModalError('')
  }

  const direccionError = validateAddress(newOrderForm.direccion_entrega, {
    required: true,
    minLen: 3
  })
  const itemsError = (() => {
    const validCount = newOrderForm.items.filter(
      (i) => i.producto_id && Number(i.cantidad) > 0
    ).length
    if (validCount === 0) return 'Agrega al menos un postre válido con cantidad mayor a 0.'
    for (const item of newOrderForm.items) {
      const prod = products.find((p) => String(p.id) === String(item.producto_id))
      if (prod && Number(item.cantidad) > prod.stock) {
        return `Stock insuficiente para "${prod.nombre}" (disponible: ${prod.stock}).`
      }
      if (Number(item.cantidad) <= 0 || isNaN(Number(item.cantidad))) {
        return 'La cantidad de cada postre debe ser mayor a 0.'
      }
    }
    return ''
  })()

  const showDireccionState = Boolean(
    orderTouched.direccion_entrega || newOrderForm.direccion_entrega.length > 0
  )

  const estimatedTotal = newOrderForm.items.reduce((sum, item) => {
    const prod = products.find((p) => String(p.id) === String(item.producto_id))
    return sum + (prod ? Number(prod.precio) * Number(item.cantidad || 0) : 0)
  }, 0)

  const handleCreateOrder = async (e) => {
    e.preventDefault()
    setModalError('')
    setOrderTouched({ items: true, direccion_entrega: true })

    const validItems = newOrderForm.items
      .filter((i) => i.producto_id && Number(i.cantidad) > 0)
      .map((i) => ({
        producto_id: Number(i.producto_id),
        cantidad: Number(i.cantidad)
      }))

    if (itemsError || direccionError) {
      setModalError(itemsError || direccionError)
      return
    }

    setSavingOrder(true)
    const payload = {
      cliente_id: newOrderForm.cliente_id ? Number(newOrderForm.cliente_id) : undefined,
      metodo_pago: newOrderForm.metodo_pago,
      direccion_entrega: newOrderForm.direccion_entrega.trim(),
      notas: newOrderForm.notas.trim() || null,
      items: validItems
    }

    const res = await orderService.create(payload)
    setSavingOrder(false)

    if (!res.ok) {
      setModalError(res.error || 'No fue posible registrar el pedido.')
      return
    }

    setOrders((prev) => [res.data, ...prev])
    setIsCreateOpen(false)
    setToast({
      message: `Pedido #${res.data.id} creado como Pendiente. Los Reposteros han sido notificados.`,
      type: 'success'
    })
    if (refreshNotifications) refreshNotifications()
  }

  // Contadores y filtros según rol/subrol
  const pendingCount = orders.filter((o) => o.estado === 'Pendiente').length
  const myKitchenCount = orders.filter(
    (o) => o.estado === 'En Preparacion' && o.repostero_id === currentUser?.id
  ).length
  const readyCount = orders.filter((o) => o.estado === 'Listo en Cocina').length
  const myDeliveryCount = orders.filter(
    (o) => o.estado === 'En Camino' && o.repartidor_id === currentUser?.id
  ).length

  const tabs = isRepostero
    ? [
        { id: 'cocina_disponibles', label: `⏳ Pendientes (${pendingCount})` },
        { id: 'mis_preparaciones', label: `🧁 Mis Preparaciones (${myKitchenCount})` },
        { id: 'Todos', label: `Todos (${orders.length})` }
      ]
    : isRepartidor
    ? [
        { id: 'reparto_disponibles', label: `📦 Listos en Cocina (${readyCount})` },
        { id: 'mis_entregas', label: `🛵 Mis Entregas (${myDeliveryCount})` },
        { id: 'Todos', label: `Todos (${orders.length})` }
      ]
    : [
        { id: 'Todos', label: `Todos (${orders.length})` },
        { id: 'Pendiente', label: `⏳ Pendientes (${pendingCount})` },
        { id: 'En Preparacion', label: '🧁 En Preparación' },
        { id: 'Listo en Cocina', label: `📦 Listo en Cocina (${readyCount})` },
        { id: 'En Camino', label: '🛵 En Camino' },
        { id: 'Completado', label: '✅ Completados' }
      ]

  const filteredOrders = orders.filter((o) => {
    let matchesTab = true
    if (activeTab === 'cocina_disponibles') matchesTab = o.estado === 'Pendiente'
    else if (activeTab === 'mis_preparaciones') {
      matchesTab = o.repostero_id === currentUser?.id && (o.estado === 'En Preparacion' || o.estado === 'Listo en Cocina')
    } else if (activeTab === 'reparto_disponibles') matchesTab = o.estado === 'Listo en Cocina'
    else if (activeTab === 'mis_entregas') {
      matchesTab = o.repartidor_id === currentUser?.id && (o.estado === 'En Camino' || o.estado === 'Completado')
    } else if (activeTab !== 'Todos') {
      matchesTab = o.estado === activeTab
    }

    if (!matchesTab) return false

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase().replace(/^#/, '')
      const fullName = `${o.usuario?.nombre || ''} ${o.usuario?.apellido || ''}`.toLowerCase()
      const contact = (o.nombre_contacto || '').toLowerCase()
      const email = (o.usuario?.email || o.correo_contacto || '').toLowerCase()
      const matchesSearch =
        String(o.id) === q ||
        fullName.includes(q) ||
        contact.includes(q) ||
        email.includes(q)
      if (!matchesSearch) return false
    }

    if (fechaInicio) {
      const orderDay = (o.fecha_pedido || '').slice(0, 10)
      if (orderDay && orderDay < fechaInicio) return false
    }
    if (fechaFin) {
      const orderDay = (o.fecha_pedido || '').slice(0, 10)
      if (orderDay && orderDay > fechaFin) return false
    }

    return true
  })

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      <ToastAlert
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-2xl font-bold text-logo-brown">
              Pedidos, Cocina y Reparto
            </h2>
            {isRepostero && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                🧁 Subrol: Repostero
              </span>
            )}
            {isRepartidor && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800">
                🛵 Subrol: Repartidor
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-logo-brownLight font-light mt-0.5">
            {isRepostero
              ? 'Toma pedidos pendientes para prepararlos y márcalos como listos en cocina cuando termines.'
              : isRepartidor
              ? 'Toma pedidos listos en cocina para llevarlos al cliente y márcalos como completados al entregar.'
              : 'Registra pedidos pendientes, monitorea qué repostero los prepara y qué repartidor los entrega.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData()}
            className="px-4 py-2 rounded-full border border-logo-pink/40 text-logo-brown text-xs font-semibold hover:bg-logo-pinkLight/40 transition-all cursor-pointer"
          >
            🔄 Actualizar
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={handleOpenReport}
              className="px-4 py-2 rounded-full border border-logo-brown/30 bg-white text-logo-brown text-xs font-semibold hover:bg-logo-cream transition-all cursor-pointer"
            >
              📊 Reporte de Ventas
            </button>
          )}
          {(isAdmin || currentUser?.rol === 'Empleado') && (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-xs sm:text-sm font-semibold shadow-md transition-all cursor-pointer"
            >
              <span>➕</span>
              <span>Registrar Pedido Pendiente</span>
            </button>
          )}
        </div>
      </div>

      {isEmployeeWithoutSubrol && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm">
          ⚠️ Tu cuenta de Empleado aún no tiene un subrol asignado (<strong>Repostero</strong> o <strong>Repartidor</strong>). Pide al Administrador que lo asigne en <strong>Usuarios y Roles</strong> para poder tomar pedidos.
        </div>
      )}

      {apiError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center justify-between gap-3">
          <span>{apiError}</span>
          <button
            type="button"
            onClick={() => loadData()}
            className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-semibold"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Barra de búsqueda y filtro por fecha */}
      <div className="bg-white rounded-3xl border border-logo-pink/20 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-5">
          <label className="block text-[11px] font-semibold text-logo-brown mb-1">
            Buscar por # de pedido o cliente
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Ej. #12, Sofía Gómez o correo..."
            className="w-full px-3.5 py-2 rounded-xl border border-logo-pink/30 text-xs outline-none focus:border-logo-pink"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-logo-brown mb-1">
            Desde fecha
          </label>
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-logo-pink/30 text-xs outline-none focus:border-logo-pink"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-logo-brown mb-1">
            Hasta fecha
          </label>
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-logo-pink/30 text-xs outline-none focus:border-logo-pink"
          />
        </div>
        <div className="sm:col-span-1">
          <button
            type="button"
            onClick={() => {
              setSearchTerm('')
              setFechaInicio('')
              setFechaFin('')
            }}
            className="w-full py-2 px-2 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 cursor-pointer"
            title="Limpiar filtros"
          >
            Limpiar
          </button>
        </div>
      </div>

      {/* Tabs de estado / rol */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-logo-brown text-white border-logo-brown shadow-sm'
                : 'bg-white text-logo-brownLight border-logo-pink/30 hover:border-logo-brown'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Listado de Pedidos */}
      {loading ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-logo-pink/20 text-sm text-gray-500">
          Cargando pedidos desde FastAPI...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-logo-pink/20 space-y-2">
          <span className="text-4xl block">📦</span>
          <p className="font-display text-lg font-bold text-logo-brown">
            No hay pedidos en esta sección
          </p>
          <p className="text-xs text-logo-brownLight">
            {isAdmin
              ? 'Puedes registrar un nuevo pedido pendiente con el botón "+ Registrar Pedido Pendiente" o los clientes pueden pedir desde el catálogo.'
              : 'Cuando haya pedidos disponibles para tu área, aparecerán aquí y recibirás una notificación.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredOrders.map((order) => {
            const clientName = order.usuario
              ? `${order.usuario.nombre} ${order.usuario.apellido}`
              : `Usuario #${order.usuario_id}`
            const reposteroName = order.repostero
              ? `${order.repostero.nombre} ${order.repostero.apellido}`
              : null
            const repartidorName = order.repartidor
              ? `${order.repartidor.nombre} ${order.repartidor.apellido}`
              : null

            const isBusy = actionLoadingId === order.id
            const canClaimKitchen = isRepostero && order.estado === 'Pendiente' && !order.repostero_id
            const canFinishKitchen =
              order.estado === 'En Preparacion' &&
              ((isRepostero && order.repostero_id === currentUser?.id) || isAdmin)
            const canClaimDelivery =
              isRepartidor && order.estado === 'Listo en Cocina' && !order.repartidor_id
            const canCompleteDelivery =
              order.estado === 'En Camino' &&
              ((isRepartidor && order.repartidor_id === currentUser?.id) || isAdmin)

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-logo-pink/25 shadow-sm p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Encabezado de tarjeta */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-lg font-bold text-logo-brown">
                          Pedido #{order.id}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {formatDateTime(order.fecha_pedido)}
                        </span>
                      </div>
                      <p className="text-xs text-logo-brownLight">
                        Cliente: <strong className="text-logo-brown">{clientName}</strong>
                        {order.usuario?.telefono ? ` · 📞 ${order.usuario.telefono}` : ''}
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                        STATUS_STYLES[order.estado] || 'bg-gray-100 text-gray-700 border-gray-200'
                      }`}
                    >
                      {STATUS_LABELS[order.estado] || order.estado}
                    </span>
                  </div>

                  {/* Productos y servicios del pedido */}
                  <div className="bg-logo-cream/60 rounded-2xl p-3 border border-logo-pink/15 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-logo-brownLight">
                        Detalle de la compra
                      </p>
                      {order.pagos && order.pagos.length > 0 && (() => {
                        const latestPay = [...order.pagos].sort((a, b) => b.id - a.id)[0]
                        return (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              PAY_BADGE_STYLES[latestPay.estado] || 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            💳 Pago: {latestPay.estado} ({latestPay.referencia_externa})
                          </span>
                        )
                      })()}
                    </div>
                    {Array.isArray(order.items) && order.items.length > 0 ? (
                      order.items.map((it) => (
                        <div key={it.id} className="flex items-center justify-between text-xs">
                          <span className="text-logo-brown">
                            <strong>{it.cantidad}x</strong>{' '}
                            {it.producto?.nombre || it.servicio?.nombre || `Ítem #${it.producto_id || it.servicio_id}`}
                            {it.tipo_item === 'servicio' && (
                              <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-logo-pink/20 text-logo-brown font-semibold">
                                Servicio
                              </span>
                            )}
                          </span>
                          <span className="font-semibold text-logo-brownLight">
                            ${Number(it.subtotal).toLocaleString('es-CO')}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-500">Sin detalle de productos</p>
                    )}
                    {Number(order.costo_envio || 0) > 0 && (
                      <div className="flex items-center justify-between text-[11px] text-logo-brownLight">
                        <span>Domicilio</span>
                        <span>${Number(order.costo_envio).toLocaleString('es-CO')}</span>
                      </div>
                    )}
                    <div className="pt-1.5 border-t border-logo-pink/20 flex items-center justify-between text-xs font-bold text-logo-brown">
                      <span>Total ({order.metodo_pago})</span>
                      <span className="text-sm text-logo-pinkHover">
                        ${Number(order.total).toLocaleString('es-CO')} COP
                      </span>
                    </div>
                  </div>

                  {/* Entrega y notas */}
                  <div className="text-xs space-y-1 text-logo-brownLight">
                    <p>
                      <strong className="text-logo-brown">📍 Dirección:</strong> {order.direccion_entrega}
                    </p>
                    {order.notas && (
                      <p>
                        <strong className="text-logo-brown">📝 Notas:</strong> {order.notas}
                      </p>
                    )}
                  </div>

                  {/* Responsables asignados */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200/70">
                      <span className="block text-amber-700 font-semibold">🧁 Repostero</span>
                      <span className="font-bold text-logo-brown">
                        {reposteroName || 'Sin asignar'}
                      </span>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-cyan-50/70 border border-cyan-200/70">
                      <span className="block text-cyan-700 font-semibold">🛵 Repartidor</span>
                      <span className="font-bold text-logo-brown">
                        {repartidorName || 'Sin asignar'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Botones de flujo según estado y rol */}
                <div className="pt-3 border-t border-logo-pink/15 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    {canClaimKitchen && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleOrderAction(
                            order.id,
                            orderService.claimKitchen,
                            `¡Tomaste el pedido #${order.id} en cocina!`
                          )
                        }
                        className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? 'Procesando...' : '🧁 Tomar Pedido (Cocina)'}
                      </button>
                    )}

                    {canFinishKitchen && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleOrderAction(
                            order.id,
                            orderService.finishKitchen,
                            `Pedido #${order.id} marcado Listo en Cocina. Repartidores y Admin notificados.`
                          )
                        }
                        className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? 'Procesando...' : '✅ Marcar Listo en Cocina'}
                      </button>
                    )}

                    {canClaimDelivery && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleOrderAction(
                            order.id,
                            orderService.claimDelivery,
                            `¡Tomaste el pedido #${order.id}! Estado: En Camino.`
                          )
                        }
                        className="px-4 py-2 rounded-full bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? 'Procesando...' : '🛵 Tomar Pedido para Llevar'}
                      </button>
                    )}

                    {canCompleteDelivery && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleOrderAction(
                            order.id,
                            orderService.completeDelivery,
                            `¡Pedido #${order.id} entregado y Completado!`
                          )
                        }
                        className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? 'Procesando...' : '🎉 Marcar Entregado (Completado)'}
                      </button>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <select
                        value={order.estado}
                        disabled={isBusy}
                        onChange={(e) => handleManualStatusChange(order.id, e.target.value)}
                        className="px-2.5 py-1 rounded-full border border-logo-pink/30 text-[11px] font-semibold bg-white text-logo-brown outline-none cursor-pointer"
                        title="Cambiar estado manualmente"
                      >
                        <option value="Pendiente">Pendiente</option>
                        <option value="En Preparacion">En Preparación</option>
                        <option value="Listo en Cocina">Listo en Cocina</option>
                        <option value="En Camino">En Camino</option>
                        <option value="Completado">Completado</option>
                        <option value="Cancelado">Cancelado</option>
                      </select>

                      {order.estado !== 'Completado' && order.estado !== 'Cancelado' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCancelOrder(order.id)}
                          className="px-3 py-1.5 rounded-full text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal: Registrar Pedido Pendiente */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-logo-brown/60 backdrop-blur-sm animate-fadeIn">
          <div
            className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-logo-pink/30 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-logo-cream to-white p-5 border-b border-logo-pink/20 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg text-logo-brown">
                  Registrar Pedido Pendiente
                </h3>
                <p className="text-[11px] text-logo-brownLight">
                  Al guardar, se creará como Pendiente y llegará notificación a todos los Reposteros.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-logo-pink/20 text-gray-500 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form noValidate onSubmit={handleCreateOrder} className="p-5 sm:p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {modalError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <span>⚠️</span>
                  <span>{modalError}</span>
                </div>
              )}

              {isAdmin && users.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Cliente del Pedido
                  </label>
                  <select
                    value={newOrderForm.cliente_id}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, cliente_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-logo-pink/30 text-xs bg-white outline-none focus:border-logo-pink"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nombre} {u.apellido} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Postres del pedido */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-logo-brown">Postres *</label>
                  <button
                    type="button"
                    onClick={handleAddOrderItem}
                    className="text-xs font-semibold text-logo-pinkHover hover:underline cursor-pointer"
                  >
                    + Agregar otro postre
                  </button>
                </div>

                {newOrderForm.items.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={item.producto_id}
                      onChange={(e) => handleItemChange(idx, 'producto_id', e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-logo-pink/30 text-xs bg-white outline-none focus:border-logo-pink"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre} (${Number(p.precio).toLocaleString('es-CO')} · Stock: {p.stock})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={item.cantidad}
                      onChange={(e) => handleItemChange(idx, 'cantidad', e.target.value)}
                      className="w-20 px-3 py-2 rounded-xl border border-logo-pink/30 text-xs outline-none focus:border-logo-pink"
                    />
                    {newOrderForm.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOrderItem(idx)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg text-xs"
                        title="Quitar"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <FieldMessage show={Boolean(orderTouched.items || itemsError)} error={itemsError} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Dirección de Entrega *
                  </label>
                  <input
                    type="text"
                    value={newOrderForm.direccion_entrega}
                    onChange={(e) => {
                      setNewOrderForm({ ...newOrderForm, direccion_entrega: e.target.value })
                      setOrderTouched((prev) => ({ ...prev, direccion_entrega: true }))
                      if (modalError) setModalError('')
                    }}
                    onBlur={() => setOrderTouched((prev) => ({ ...prev, direccion_entrega: true }))}
                    placeholder="Calle 45 # 24-10"
                    className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                      showDireccionState,
                      direccionError
                    )}`}
                  />
                  <FieldMessage
                    show={showDireccionState}
                    error={direccionError}
                    successText="Dirección válida"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Método de Pago
                  </label>
                  <select
                    value={newOrderForm.metodo_pago}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, metodo_pago: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-logo-pink/30 text-xs bg-white outline-none focus:border-logo-pink"
                  >
                    <option value="Transferencia">Transferencia</option>
                    <option value="Nequi / Daviplata">Nequi / Daviplata</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="Contraentrega">Contraentrega</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-logo-brown mb-1">
                  Notas / Dedicatoria (opcional)
                </label>
                <textarea
                  rows={2}
                  value={newOrderForm.notas}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, notas: e.target.value })}
                  placeholder="Ej: Con letrero de Feliz Cumpleaños, entregar a las 4 PM..."
                  className="w-full px-3 py-2 rounded-xl border border-logo-pink/30 text-xs sm:text-sm outline-none focus:border-logo-pink resize-none"
                />
              </div>

              <div className="p-3 rounded-2xl bg-logo-cream flex items-center justify-between text-xs font-bold text-logo-brown">
                <span>Total estimado del pedido:</span>
                <span className="text-base text-logo-pinkHover">
                  ${estimatedTotal.toLocaleString('es-CO')} COP
                </span>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-logo-pink/20">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-full border border-gray-300 text-gray-700 text-xs font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingOrder}
                  className="px-6 py-2 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-xs font-semibold shadow-md transition-all disabled:opacity-50"
                >
                  {savingOrder ? 'Registrando...' : 'Crear Pedido Pendiente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reporte Básico de Ventas */}
      {isReportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-logo-brown/60 backdrop-blur-sm animate-fadeIn"
          onClick={() => setIsReportOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-logo-pink/30 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-logo-cream to-white p-5 border-b border-logo-pink/20 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-lg text-logo-brown">
                  📊 Reporte Básico de Ventas
                </h3>
                <p className="text-[11px] text-logo-brownLight">
                  {fechaInicio || fechaFin
                    ? `Período: ${fechaInicio || 'Inicio'} hasta ${fechaFin || 'Hoy'}`
                    : 'Histórico general de ventas y transacciones'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReportOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-logo-pink/20 text-gray-500 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              {loadingReport ? (
                <p className="text-center text-xs text-logo-brownLight py-8">Calculando métricas...</p>
              ) : reportData ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl bg-logo-cream/60 border border-logo-pink/20">
                      <span className="text-[10px] uppercase text-logo-brownLight font-semibold">Ingresos Totales</span>
                      <p className="text-base font-bold text-logo-pinkHover mt-0.5">
                        ${Number(reportData.total_ingresos || 0).toLocaleString('es-CO')}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-logo-cream/60 border border-logo-pink/20">
                      <span className="text-[10px] uppercase text-logo-brownLight font-semibold">Pedidos Válidos</span>
                      <p className="text-base font-bold text-logo-brown mt-0.5">
                        {reportData.pedidos_validos} / {reportData.total_pedidos}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-logo-cream/60 border border-logo-pink/20">
                      <span className="text-[10px] uppercase text-logo-brownLight font-semibold">Ticket Promedio</span>
                      <p className="text-base font-bold text-logo-brown mt-0.5">
                        ${Number(reportData.ticket_promedio || 0).toLocaleString('es-CO')}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-logo-cream/60 border border-logo-pink/20">
                      <span className="text-[10px] uppercase text-logo-brownLight font-semibold">Cancelados</span>
                      <p className="text-base font-bold text-rose-600 mt-0.5">
                        {reportData.pedidos_cancelados}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-2xl border border-logo-pink/20 space-y-2">
                      <h4 className="font-bold text-logo-brown">Pedidos por Estado</h4>
                      {Object.entries(reportData.por_estado || {}).map(([est, cnt]) => (
                        <div key={est} className="flex justify-between">
                          <span className="text-logo-brownLight">{est}</span>
                          <span className="font-bold text-logo-brown">{cnt}</span>
                        </div>
                      ))}
                    </div>
                    <div className="p-4 rounded-2xl border border-logo-pink/20 space-y-2">
                      <h4 className="font-bold text-logo-brown">Estado de Pagos</h4>
                      {Object.entries(reportData.por_estado_pago || {}).map(([est, cnt]) => (
                        <div key={est} className="flex justify-between">
                          <span className="text-logo-brownLight">{est}</span>
                          <span className="font-bold text-logo-brown">{cnt}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {reportData.top_items && reportData.top_items.length > 0 && (
                    <div className="p-4 rounded-2xl border border-logo-pink/20 space-y-2 text-xs">
                      <h4 className="font-bold text-logo-brown">Productos y Servicios más Vendidos</h4>
                      <div className="space-y-1.5">
                        {reportData.top_items.map((item) => (
                          <div key={item.nombre} className="flex items-center justify-between bg-logo-cream/40 px-3 py-1.5 rounded-xl">
                            <span className="font-medium text-logo-brown">
                              {item.nombre} ({item.cantidad} uds)
                            </span>
                            <span className="font-bold text-logo-pinkHover">
                              ${Number(item.total).toLocaleString('es-CO')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : null}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-logo-pink/20">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  ⬇ Exportar CSV
                </button>
                <button
                  type="button"
                  onClick={() => setIsReportOpen(false)}
                  className="px-4 py-2 rounded-full border border-gray-300 text-gray-700 text-xs font-semibold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
