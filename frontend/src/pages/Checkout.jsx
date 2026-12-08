import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import FieldMessage from '../components/FieldMessage'
import { useCart } from '../context/CartContext'
import {
  authService,
  addressService,
  orderService,
  paymentService
} from '../services/api'
import {
  validatePersonName,
  validateEmail,
  validatePhone,
  validateAddress,
  inputBorderClass
} from '../utils/validators'
import { resolverImagen, formatPrecio } from '../utils/imageResolver'

const DEPARTAMENTOS_COL = [
  'Antioquia',
  'Cundinamarca',
  'Bogotá D.C.',
  'Valle del Cauca',
  'Atlántico',
  'Santander',
  'Bolívar',
  'Risaralda',
  'Caldas',
  'Quindío',
  'Tolima',
  'Otro'
]

export default function Checkout() {
  const navigate = useNavigate()
  const { items, subtotal, shippingCost, total, clearCart, setIsCartOpen } = useCart()

  const session = authService.getCurrentSession()
  const isLoggedIn = Boolean(session && (session.access_token || session.token))

  const [savedAddresses, setSavedAddresses] = useState([])
  const [saveAddress, setSaveAddress] = useState(false)
  const [touched, setTouched] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [orderCompletedNoGateway, setOrderCompletedNoGateway] = useState(null)

  const [form, setForm] = useState({
    nombre_contacto: session ? `${session.nombre || ''} ${session.apellido || ''}`.trim() : '',
    correo_contacto: session?.correo || session?.email || '',
    telefono_contacto: session?.telefono || '',
    direccion_entrega: session?.direccion || '',
    ciudad: 'Medellín',
    departamento: 'Antioquia',
    metodo_pago: 'Wompi (Pasarela Electrónica)',
    notas: ''
  })

  useEffect(() => {
    let active = true
    async function loadProfileAndAddresses() {
      if (!isLoggedIn) return
      const [meRes, addrRes] = await Promise.all([
        authService.getProfile(),
        addressService.getAll()
      ])
      if (!active) return

      if (meRes.ok && meRes.data) {
        const u = meRes.data
        setForm((prev) => ({
          ...prev,
          nombre_contacto: prev.nombre_contacto || `${u.nombre} ${u.apellido}`.trim(),
          correo_contacto: prev.correo_contacto || u.email || '',
          telefono_contacto: prev.telefono_contacto || u.telefono || '',
          direccion_entrega: prev.direccion_entrega || u.direccion || ''
        }))
      }

      if (addrRes.ok && Array.isArray(addrRes.data)) {
        setSavedAddresses(addrRes.data)
        const primary = addrRes.data.find((a) => a.es_principal) || addrRes.data[0]
        if (primary) {
          setForm((prev) => ({
            ...prev,
            direccion_entrega: primary.direccion,
            ciudad: primary.ciudad,
            departamento: primary.departamento
          }))
        }
      }
    }
    loadProfileAndAddresses()
    return () => {
      active = false
    }
  }, [isLoggedIn])

  // Validaciones
  const nombreError = validatePersonName(form.nombre_contacto, 'El nombre completo')
  const correoError = validateEmail(form.correo_contacto)
  const telefonoError = validatePhone(form.telefono_contacto, { required: true })
  const direccionError = validateAddress(form.direccion_entrega, { required: true, minLen: 5 })
  const ciudadError = form.ciudad.trim().length < 2 ? 'Ingresa una ciudad válida.' : ''
  const deptoError = form.departamento.trim().length < 2 ? 'Selecciona un departamento.' : ''

  const showField = (field) => Boolean(touched[field] || String(form[field] || '').length > 0)

  const handleSelectAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      direccion_entrega: addr.direccion,
      ciudad: addr.ciudad,
      departamento: addr.departamento
    }))
    setTouched((prev) => ({ ...prev, direccion_entrega: true, ciudad: true, departamento: true }))
  }

  const handleConfirmCheckout = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setTouched({
      nombre_contacto: true,
      correo_contacto: true,
      telefono_contacto: true,
      direccion_entrega: true,
      ciudad: true,
      departamento: true
    })

    if (items.length === 0) {
      setErrorMsg('Tu carrito está vacío. Agrega productos o servicios antes de pagar.')
      return
    }

    if (nombreError || correoError || telefonoError || direccionError || ciudadError || deptoError) {
      setErrorMsg(
        nombreError || correoError || telefonoError || direccionError || ciudadError || deptoError
      )
      return
    }

    setSubmitting(true)

    if (saveAddress) {
      await addressService.create({
        alias: 'Dirección Checkout',
        direccion: form.direccion_entrega.trim(),
        ciudad: form.ciudad.trim(),
        departamento: form.departamento.trim(),
        es_principal: savedAddresses.length === 0
      })
    }

    const orderPayload = {
      nombre_contacto: form.nombre_contacto.trim(),
      correo_contacto: form.correo_contacto.trim(),
      telefono_contacto: form.telefono_contacto.trim(),
      direccion_entrega: form.direccion_entrega.trim(),
      ciudad: form.ciudad.trim(),
      departamento: form.departamento.trim(),
      metodo_pago: form.metodo_pago,
      notas: form.notas.trim() || null,
      items: items.map((item) => ({
        tipo_item: item.tipo_item,
        producto_id: item.tipo_item === 'producto' ? item.id : null,
        servicio_id: item.tipo_item === 'servicio' ? item.id : null,
        cantidad: item.cantidad
      }))
    }

    const orderRes = await orderService.create(orderPayload)
    if (!orderRes.ok || !orderRes.data) {
      setSubmitting(false)
      setErrorMsg(orderRes.error || 'No fue posible registrar tu pedido.')
      return
    }

    const createdOrder = orderRes.data

    // Si eligió Pasarela Electrónica Wompi, iniciar sesión de pago en el servidor
    if (form.metodo_pago.includes('Wompi')) {
      const payRes = await paymentService.initiate({
        pedido_id: createdOrder.id,
        metodo_pago: 'Wompi Sandbox',
        pasarela: 'Wompi'
      })
      setSubmitting(false)

      if (!payRes.ok || !payRes.data) {
        setErrorMsg(
          payRes.error ||
            `El pedido #${createdOrder.id} fue creado, pero no se pudo iniciar la pasarela. Puedes reintentar desde Mis Pedidos.`
        )
        return
      }

      clearCart()
      navigate(`/pago-pasarela?ref=${encodeURIComponent(payRes.data.referencia)}`, {
        state: { paymentInit: payRes.data, order: createdOrder }
      })
      return
    }

    // Pago contraentrega
    setSubmitting(false)
    clearCart()
    setOrderCompletedNoGateway(createdOrder)
  }

  return (
    <div className="min-h-screen flex flex-col bg-logo-vanilla text-logo-brown">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-8">
          <span className="text-[11px] uppercase tracking-widest font-bold text-logo-pinkHover">
            Finalizar Compra
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-logo-brown mt-1">
            Proceso de Compra (Checkout)
          </h1>
          <p className="text-xs sm:text-sm text-logo-brownLight mt-1">
            Verifica la información de entrega y resumen de tu pedido antes de realizar el pago.
          </p>
        </div>

        {orderCompletedNoGateway ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 sm:p-10 text-center max-w-xl mx-auto space-y-4 shadow-sm">
            <span className="text-5xl block">✅</span>
            <h2 className="font-display text-2xl font-bold text-logo-brown">
              ¡Pedido #{orderCompletedNoGateway.id} Confirmado!
            </h2>
            <p className="text-sm text-logo-brownLight">
              Tu pedido quedó registrado con pago <strong>{orderCompletedNoGateway.metodo_pago}</strong> por{' '}
              <strong>{formatPrecio(orderCompletedNoGateway.total)}</strong>.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/mis-pedidos"
                className="px-6 py-2.5 rounded-full bg-logo-brown text-white text-sm font-semibold hover:bg-logo-pinkHover transition-colors"
              >
                Ver Mis Pedidos
              </Link>
              <Link
                to="/productos"
                className="px-6 py-2.5 rounded-full border border-logo-brown/30 text-logo-brown text-sm font-semibold hover:bg-logo-cream"
              >
                Seguir Comprando
              </Link>
            </div>
          </div>
        ) : !isLoggedIn ? (
          <div className="bg-white rounded-3xl border border-logo-pink/25 p-8 sm:p-10 text-center max-w-xl mx-auto space-y-4 shadow-sm">
            <span className="text-5xl block">🔐</span>
            <h2 className="font-display text-2xl font-bold text-logo-brown">
              Inicia sesión para completar tu compra
            </h2>
            <p className="text-sm text-logo-brownLight">
              Tu carrito se mantendrá guardado. Inicia sesión o regístrate para asociar tu pedido y hacer seguimiento de tu pago y entrega.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/login"
                className="px-6 py-2.5 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-sm font-semibold shadow-sm"
              >
                Iniciar Sesión / Registrarse
              </Link>
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="px-6 py-2.5 rounded-full border border-logo-brown/30 text-logo-brown text-sm font-semibold hover:bg-logo-cream cursor-pointer"
              >
                Revisar Carrito ({items.length})
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-logo-pink/25 p-10 text-center max-w-xl mx-auto space-y-4 shadow-sm">
            <span className="text-5xl block">🛒</span>
            <h2 className="font-display text-2xl font-bold text-logo-brown">
              No tienes productos ni servicios en tu carrito
            </h2>
            <p className="text-sm text-logo-brownLight">
              Agrega postres o servicios antes de continuar al checkout.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/productos"
                className="px-6 py-2.5 rounded-full bg-logo-brown text-white text-sm font-semibold"
              >
                Explorar Productos
              </Link>
              <Link
                to="/servicios"
                className="px-6 py-2.5 rounded-full border border-logo-brown text-logo-brown text-sm font-semibold"
              >
                Explorar Servicios
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Formulario de datos del cliente y envío */}
            <form
              noValidate
              onSubmit={handleConfirmCheckout}
              className="lg:col-span-7 bg-white rounded-3xl border border-logo-pink/25 shadow-sm p-6 sm:p-8 space-y-5"
            >
              <h2 className="font-display text-xl font-bold text-logo-brown border-b border-logo-pink/15 pb-3">
                1. Datos de Contacto y Entrega
              </h2>

              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
                  {errorMsg}
                </div>
              )}

              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-logo-brown">
                    Usar una dirección guardada:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectAddress(addr)}
                        className="px-3 py-1.5 rounded-xl text-xs border border-logo-pink/30 bg-logo-cream/60 hover:bg-logo-pinkLight transition-colors cursor-pointer text-left"
                      >
                        <strong className="block text-logo-brown">{addr.alias}</strong>
                        <span className="text-[11px] text-logo-brownLight">
                          {addr.direccion} · {addr.ciudad}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Nombre completo del cliente *
                  </label>
                  <input
                    type="text"
                    value={form.nombre_contacto}
                    onChange={(e) => {
                      setForm({ ...form, nombre_contacto: e.target.value })
                      setTouched((prev) => ({ ...prev, nombre_contacto: true }))
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none ${inputBorderClass(
                      showField('nombre_contacto'),
                      nombreError
                    )}`}
                    placeholder="Ej. Sofía Gómez"
                  />
                  <FieldMessage show={showField('nombre_contacto')} error={nombreError} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    value={form.correo_contacto}
                    onChange={(e) => {
                      setForm({ ...form, correo_contacto: e.target.value })
                      setTouched((prev) => ({ ...prev, correo_contacto: true }))
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none ${inputBorderClass(
                      showField('correo_contacto'),
                      correoError
                    )}`}
                    placeholder="correo@ejemplo.com"
                  />
                  <FieldMessage show={showField('correo_contacto')} error={correoError} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Número de contacto (10 dígitos) *
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={form.telefono_contacto}
                    onChange={(e) => {
                      setForm({ ...form, telefono_contacto: e.target.value.replace(/\D/g, '') })
                      setTouched((prev) => ({ ...prev, telefono_contacto: true }))
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none ${inputBorderClass(
                      showField('telefono_contacto'),
                      telefonoError
                    )}`}
                    placeholder="3182345678"
                  />
                  <FieldMessage show={showField('telefono_contacto')} error={telefonoError} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Dirección de entrega *
                  </label>
                  <input
                    type="text"
                    value={form.direccion_entrega}
                    onChange={(e) => {
                      setForm({ ...form, direccion_entrega: e.target.value })
                      setTouched((prev) => ({ ...prev, direccion_entrega: true }))
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none ${inputBorderClass(
                      showField('direccion_entrega'),
                      direccionError
                    )}`}
                    placeholder="Calle 45 # 24-10, Apto 301"
                  />
                  <FieldMessage show={showField('direccion_entrega')} error={direccionError} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Departamento *
                  </label>
                  <select
                    value={form.departamento}
                    onChange={(e) => {
                      setForm({ ...form, departamento: e.target.value })
                      setTouched((prev) => ({ ...prev, departamento: true }))
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-logo-pink/30 bg-white text-xs sm:text-sm outline-none focus:border-logo-pink"
                  >
                    {DEPARTAMENTOS_COL.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-logo-brown mb-1">
                    Ciudad / Municipio *
                  </label>
                  <input
                    type="text"
                    value={form.ciudad}
                    onChange={(e) => {
                      setForm({ ...form, ciudad: e.target.value })
                      setTouched((prev) => ({ ...prev, ciudad: true }))
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none ${inputBorderClass(
                      showField('ciudad'),
                      ciudadError
                    )}`}
                    placeholder="Medellín"
                  />
                  <FieldMessage show={showField('ciudad')} error={ciudadError} />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-logo-brownLight cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="rounded border-logo-pink text-logo-pink focus:ring-logo-pink"
                />
                <span>Guardar esta dirección en mi perfil para futuras compras</span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-logo-brown mb-1">
                  Notas, fecha de evento o dedicatoria (opcional)
                </label>
                <textarea
                  rows={2}
                  value={form.notas}
                  onChange={(e) => setForm({ ...form, notas: e.target.value })}
                  placeholder="Ej. Entregar en portería, tarjeta con mensaje de Feliz Cumpleaños..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-logo-pink/30 text-xs sm:text-sm outline-none focus:border-logo-pink resize-none"
                />
              </div>

              <div className="pt-2 border-t border-logo-pink/15 space-y-3">
                <h3 className="font-display text-lg font-bold text-logo-brown">
                  2. Método de Pago
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, metodo_pago: 'Wompi (Pasarela Electrónica)' })}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      form.metodo_pago.includes('Wompi')
                        ? 'border-logo-pink bg-logo-pinkLight/50 shadow-sm'
                        : 'border-logo-pink/25 bg-white hover:bg-logo-cream/50'
                    }`}
                  >
                    <p className="text-xs font-bold text-logo-brown">
                      💳 Pasarela Wompi (Sandbox)
                    </p>
                    <p className="text-[11px] text-logo-brownLight mt-0.5">
                      Tarjeta Crédito/Débito, Nequi, PSE o Bancolombia.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm({ ...form, metodo_pago: 'Contraentrega' })}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      form.metodo_pago === 'Contraentrega'
                        ? 'border-logo-pink bg-logo-pinkLight/50 shadow-sm'
                        : 'border-logo-pink/25 bg-white hover:bg-logo-cream/50'
                    }`}
                  >
                    <p className="text-xs font-bold text-logo-brown">
                      💵 Pago Contraentrega
                    </p>
                    <p className="text-[11px] text-logo-brownLight mt-0.5">
                      Efectivo o transferencia al recibir tu pedido.
                    </p>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-sm font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? 'Procesando pedido...'
                  : form.metodo_pago.includes('Wompi')
                  ? `Continuar al Pago (${formatPrecio(total)}) →`
                  : `Confirmar Pedido (${formatPrecio(total)})`}
              </button>
            </form>

            {/* Resumen del pedido */}
            <aside className="lg:col-span-5 bg-white rounded-3xl border border-logo-pink/25 shadow-sm p-6 space-y-4 sticky top-24">
              <div className="flex items-center justify-between border-b border-logo-pink/15 pb-3">
                <h2 className="font-display text-xl font-bold text-logo-brown">
                  Resumen del Pedido
                </h2>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  className="text-xs font-semibold text-logo-pinkHover hover:underline cursor-pointer"
                >
                  Editar carrito
                </button>
              </div>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-logo-cream/50 border border-logo-pink/15"
                  >
                    <img
                      src={resolverImagen(item.imagen_url)}
                      alt={item.nombre}
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-logo-brown truncate">{item.nombre}</p>
                      <p className="text-[11px] text-logo-brownLight">
                        {item.tipo_item === 'servicio' ? 'Servicio' : 'Producto'} · Cant: {item.cantidad}
                      </p>
                    </div>
                    <p className="text-xs font-bold text-logo-pinkHover shrink-0">
                      {formatPrecio(item.precio * item.cantidad)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-3 border-t border-logo-pink/15 text-xs">
                <div className="flex justify-between text-logo-brownLight">
                  <span>Subtotal</span>
                  <span className="font-semibold text-logo-brown">{formatPrecio(subtotal)}</span>
                </div>
                <div className="flex justify-between text-logo-brownLight">
                  <span>Costos adicionales (Domicilio)</span>
                  <span className="font-semibold text-logo-brown">
                    {shippingCost === 0 ? 'Gratis ($0)' : formatPrecio(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-logo-pink/20 text-base font-bold text-logo-brown">
                  <span>Total a pagar</span>
                  <span className="text-logo-pinkHover">{formatPrecio(total)}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-logo-vanilla border border-logo-pink/20 text-[11px] text-logo-brownLight">
                🔒 Conexión segura con nuestro servidor FastAPI. El valor total se valida y calcula directamente en el backend antes de generar la orden de pago.
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
