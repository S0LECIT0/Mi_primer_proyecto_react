import React, { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { authService, orderService, addressService, paymentService } from '../services/api'
import { formatPrecio } from '../utils/imageResolver'

const ORDER_BADGE = {
  Pendiente: 'bg-amber-100 text-amber-800 border-amber-200',
  'En Preparacion': 'bg-purple-100 text-purple-800 border-purple-200',
  'Listo en Cocina': 'bg-blue-100 text-blue-800 border-blue-200',
  'En Camino': 'bg-cyan-100 text-cyan-800 border-cyan-200',
  Completado: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Entregado: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Cancelado: 'bg-rose-100 text-rose-800 border-rose-200'
}

const PAY_BADGE = {
  Aprobada: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pendiente: 'bg-amber-50 text-amber-800 border-amber-200',
  Rechazada: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelada: 'bg-gray-100 text-gray-700 border-gray-300'
}

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function MisPedidos() {
  const navigate = useNavigate()
  const session = authService.getCurrentSession()
  const isLoggedIn = Boolean(session && (session.access_token || session.token))

  const [profile, setProfile] = useState(session)
  const [orders, setOrders] = useState([])
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)
  const [payingOrderId, setPayingOrderId] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  const [newAddr, setNewAddr] = useState({
    alias: '',
    direccion: '',
    ciudad: 'Medellín',
    departamento: 'Antioquia',
    referencia: ''
  })
  const [savingAddr, setSavingAddr] = useState(false)

  const loadAll = useCallback(async () => {
    if (!isLoggedIn) {
      setLoading(false)
      return
    }
    setLoading(true)
    const [meRes, ordRes, addrRes] = await Promise.all([
      authService.getProfile(),
      orderService.getAll(),
      addressService.getAll()
    ])
    if (meRes.ok && meRes.data) setProfile(meRes.data)
    if (ordRes.ok && Array.isArray(ordRes.data)) setOrders(ordRes.data)
    if (addrRes.ok && Array.isArray(addrRes.data)) setAddresses(addrRes.data)
    setLoading(false)
  }, [isLoggedIn])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handlePayNow = async (order) => {
    setErrorMsg('')
    setPayingOrderId(order.id)
    const res = await paymentService.initiate({
      pedido_id: order.id,
      metodo_pago: 'Wompi Sandbox',
      pasarela: 'Wompi'
    })
    setPayingOrderId(null)
    if (!res.ok || !res.data) {
      setErrorMsg(res.error || 'No fue posible iniciar el pago para este pedido.')
      return
    }
    navigate(`/pago-pasarela?ref=${encodeURIComponent(res.data.referencia)}`, {
      state: { paymentInit: res.data, order }
    })
  }

  const handleAddAddress = async (e) => {
    e.preventDefault()
    if (!newAddr.alias.trim() || newAddr.direccion.trim().length < 4) return
    setSavingAddr(true)
    const res = await addressService.create({
      ...newAddr,
      es_principal: addresses.length === 0
    })
    setSavingAddr(false)
    if (res.ok) {
      setNewAddr({ alias: '', direccion: '', ciudad: 'Medellín', departamento: 'Antioquia', referencia: '' })
      loadAll()
    }
  }

  const handleDeleteAddress = async (id) => {
    const res = await addressService.delete(id)
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id))
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-logo-vanilla text-logo-brown">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-widest font-bold text-logo-pinkHover">
              Perfil del Cliente
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-logo-brown mt-1">
              Mis Pedidos y Compras
            </h1>
            <p className="text-xs sm:text-sm text-logo-brownLight mt-1">
              Consulta tu historial de compras, el estado de tus pedidos y el resultado de tus transacciones.
            </p>
          </div>
          <Link
            to="/productos"
            className="px-5 py-2.5 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-xs sm:text-sm font-semibold shadow-sm text-center"
          >
            + Nuevo Pedido
          </Link>
        </div>

        {!isLoggedIn ? (
          <div className="bg-white rounded-3xl border border-logo-pink/25 p-10 text-center max-w-lg mx-auto space-y-4">
            <span className="text-5xl block">🔐</span>
            <h2 className="font-display text-2xl font-bold text-logo-brown">
              Inicia sesión para ver tu historial
            </h2>
            <p className="text-xs sm:text-sm text-logo-brownLight">
              Por seguridad, cada cliente solo puede consultar sus propias compras y transacciones.
            </p>
            <Link
              to="/login"
              className="inline-block px-6 py-2.5 rounded-full bg-logo-brown text-white text-sm font-semibold"
            >
              Iniciar Sesión
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Historial de compras */}
            <section className="lg:col-span-8 space-y-4">
              <h2 className="font-display text-xl font-bold text-logo-brown">
                Historial de Compras ({orders.length})
              </h2>

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              {loading ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-logo-pink/20 text-xs text-logo-brownLight">
                  Cargando tu historial...
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-logo-pink/20 space-y-3">
                  <span className="text-4xl block">🧁</span>
                  <p className="font-display text-lg font-bold text-logo-brown">
                    Aún no tienes compras registradas
                  </p>
                  <p className="text-xs text-logo-brownLight">
                    Explora nuestro catálogo de postres y servicios para realizar tu primer pedido.
                  </p>
                </div>
              ) : (
                orders.map((order) => {
                  const latestPay =
                    order.pagos && order.pagos.length > 0
                      ? [...order.pagos].sort((a, b) => b.id - a.id)[0]
                      : null
                  const canRetryPay =
                    order.estado !== 'Cancelado' &&
                    (!latestPay || latestPay.estado !== 'Aprobada') &&
                    order.metodo_pago !== 'Contraentrega'

                  return (
                    <article
                      key={order.id}
                      className="bg-white rounded-3xl border border-logo-pink/25 shadow-sm p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-logo-pink/15 pb-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-display text-lg font-bold text-logo-brown">
                              Pedido #{order.id}
                            </h3>
                            <span
                              className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${
                                ORDER_BADGE[order.estado] || 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {order.estado}
                            </span>
                            {latestPay ? (
                              <span
                                className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${
                                  PAY_BADGE[latestPay.estado] || 'bg-gray-100 text-gray-700'
                                }`}
                              >
                                💳 Pago: {latestPay.estado}
                              </span>
                            ) : (
                              <span className="px-3 py-0.5 rounded-full text-[11px] font-semibold bg-logo-cream text-logo-brownLight border border-logo-pink/20">
                                {order.metodo_pago}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-logo-brownLight mt-1">
                            📅 {formatDate(order.fecha_pedido)} · 📍 {order.direccion_entrega}
                            {order.ciudad ? `, ${order.ciudad}` : ''}
                            {order.departamento ? ` (${order.departamento})` : ''}
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] uppercase text-logo-brownLight block">
                            Valor Total
                          </span>
                          <span className="text-lg font-bold text-logo-pinkHover">
                            {formatPrecio(order.total)}
                          </span>
                        </div>
                      </div>

                      {/* Productos o servicios adquiridos */}
                      <div className="space-y-1.5">
                        {order.items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-xs bg-logo-cream/50 px-3 py-2 rounded-xl"
                          >
                            <span className="font-medium text-logo-brown">
                              {item.cantidad}x {item.producto?.nombre || item.servicio?.nombre || 'Ítem'}
                              {item.tipo_item === 'servicio' && (
                                <span className="ml-1.5 text-[10px] px-2 py-0.5 rounded-full bg-logo-pink/20 text-logo-brown font-semibold">
                                  Servicio
                                </span>
                              )}
                            </span>
                            <span className="font-semibold text-logo-brown">
                              {formatPrecio(item.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Info de transacción y acción de pago */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-logo-brownLight">
                        <div>
                          {latestPay ? (
                            <span>
                              Ref. Pasarela: <strong className="font-mono text-logo-brown">{latestPay.referencia_externa}</strong> ({latestPay.pasarela})
                            </span>
                          ) : (
                            <span>Método acordado: {order.metodo_pago}</span>
                          )}
                        </div>

                        {canRetryPay && (
                          <button
                            type="button"
                            disabled={payingOrderId === order.id}
                            onClick={() => handlePayNow(order)}
                            className="px-4 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {payingOrderId === order.id
                              ? 'Abriendo pasarela...'
                              : latestPay
                              ? 'Reintentar / Completar Pago →'
                              : 'Pagar con Wompi →'}
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })
              )}
            </section>

            {/* Perfil y Libreta de Direcciones */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-white rounded-3xl border border-logo-pink/25 shadow-sm p-5 space-y-2">
                <h2 className="font-display text-lg font-bold text-logo-brown">
                  👤 Mi Perfil
                </h2>
                <p className="text-xs font-semibold text-logo-brown">
                  {profile?.nombre} {profile?.apellido}
                </p>
                <p className="text-xs text-logo-brownLight">{profile?.email || profile?.correo}</p>
                {profile?.telefono && (
                  <p className="text-xs text-logo-brownLight">📞 {profile.telefono}</p>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-logo-pink/25 shadow-sm p-5 space-y-3">
                <h2 className="font-display text-lg font-bold text-logo-brown">
                  📍 Mis Direcciones
                </h2>

                {addresses.length === 0 ? (
                  <p className="text-xs text-logo-brownLight">
                    No tienes direcciones guardadas aún.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-3 rounded-2xl bg-logo-cream/50 border border-logo-pink/15 flex items-start justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-logo-brown">
                            {addr.alias} {addr.es_principal ? '⭐' : ''}
                          </p>
                          <p className="text-logo-brownLight">{addr.direccion}</p>
                          <p className="text-[11px] text-logo-brownLight">
                            {addr.ciudad}, {addr.departamento}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          title="Eliminar dirección"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddAddress} className="space-y-2 pt-2 border-t border-logo-pink/15">
                  <p className="text-[11px] font-bold text-logo-brown">Agregar dirección rápida</p>
                  <input
                    type="text"
                    placeholder="Alias (Ej. Casa, Oficina)"
                    value={newAddr.alias}
                    onChange={(e) => setNewAddr({ ...newAddr, alias: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-xl border border-logo-pink/30 text-xs outline-none"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Dirección completa"
                    value={newAddr.direccion}
                    onChange={(e) => setNewAddr({ ...newAddr, direccion: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-xl border border-logo-pink/30 text-xs outline-none"
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Ciudad"
                      value={newAddr.ciudad}
                      onChange={(e) => setNewAddr({ ...newAddr, ciudad: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-xl border border-logo-pink/30 text-xs outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Departamento"
                      value={newAddr.departamento}
                      onChange={(e) => setNewAddr({ ...newAddr, departamento: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-xl border border-logo-pink/30 text-xs outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingAddr}
                    className="w-full py-2 rounded-full bg-logo-brown text-white text-xs font-semibold hover:bg-logo-pinkHover cursor-pointer disabled:opacity-50"
                  >
                    {savingAddr ? 'Guardando...' : '+ Guardar Dirección'}
                  </button>
                </form>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
