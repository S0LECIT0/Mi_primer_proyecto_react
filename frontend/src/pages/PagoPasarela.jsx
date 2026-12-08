import React, { useState, useEffect } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { paymentService } from '../services/api'
import { formatPrecio } from '../utils/imageResolver'

const PAYMENT_METHODS = [
  { id: 'Tarjeta de Crédito / Débito', label: '💳 Tarjeta Crédito / Débito' },
  { id: 'Nequi', label: '📱 Nequi' },
  { id: 'PSE', label: '🏦 PSE' },
  { id: 'Botón Bancolombia', label: '🟡 Bancolombia' }
]

const STATUS_UI = {
  Aprobada: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    box: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: '✅',
    title: '¡Pago Aprobado Exitosamente!'
  },
  Pendiente: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    box: 'bg-amber-50 border-amber-200 text-amber-900',
    icon: '⏳',
    title: 'Pago Pendiente de Confirmación'
  },
  Rechazada: {
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    box: 'bg-rose-50 border-rose-200 text-rose-900',
    icon: '❌',
    title: 'Transacción Rechazada'
  },
  Cancelada: {
    badge: 'bg-gray-100 text-gray-800 border-gray-300',
    box: 'bg-gray-50 border-gray-300 text-gray-800',
    icon: '🚫',
    title: 'Pago Cancelado'
  }
}

export default function PagoPasarela() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const refFromUrl = searchParams.get('ref') || location.state?.paymentInit?.referencia || ''

  const [paymentInit] = useState(location.state?.paymentInit || null)
  const [pago, setPago] = useState(location.state?.paymentInit?.pago || null)
  const [loading, setLoading] = useState(!location.state?.paymentInit?.pago)
  const [processing, setProcessing] = useState(false)
  const [selectedMethod, setSelectedMethod] = useState('Tarjeta de Crédito / Débito')
  const [errorMsg, setErrorMsg] = useState('')
  const [hasSimulatedResult, setHasSimulatedResult] = useState(false)

  useEffect(() => {
    let active = true
    async function loadStatus() {
      if (!refFromUrl) {
        setLoading(false)
        setErrorMsg('No se especificó una referencia de pago.')
        return
      }
      setLoading(true)
      const res = await paymentService.getStatusByReference(refFromUrl)
      if (!active) return
      if (res.ok && res.data) {
        setPago(res.data)
        if (res.data.estado !== 'Pendiente' || (res.data.transacciones?.length || 0) > 1) {
          setHasSimulatedResult(true)
        }
      } else {
        setErrorMsg(res.error || 'No se pudo consultar la referencia de pago.')
      }
      setLoading(false)
    }

    if (!pago && refFromUrl) {
      loadStatus()
    } else {
      setLoading(false)
    }
    return () => {
      active = false
    }
  }, [refFromUrl, pago])

  const handleSimulateOutcome = async (estado) => {
    if (!pago) return
    setErrorMsg('')
    setProcessing(true)
    const res = await paymentService.processSandbox({
      referencia: pago.referencia_externa,
      estado,
      metodo: `${selectedMethod} (Wompi Sandbox)`
    })
    setProcessing(false)

    if (!res.ok || !res.data) {
      setErrorMsg(res.error || 'Error al procesar la respuesta de la pasarela.')
      return
    }
    setPago(res.data)
    setHasSimulatedResult(true)
  }

  const latestTx =
    pago?.transacciones && pago.transacciones.length > 0
      ? pago.transacciones[pago.transacciones.length - 1]
      : null

  const ui = STATUS_UI[pago?.estado || 'Pendiente'] || STATUS_UI.Pendiente

  return (
    <div className="min-h-screen flex flex-col bg-logo-vanilla text-logo-brown">
      <Header />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-logo-pink/20 shadow-sm">
            <span className="text-4xl block mb-3 animate-spin">💳</span>
            <p className="text-sm text-logo-brownLight">Conectando con Wompi Sandbox...</p>
          </div>
        ) : errorMsg && !pago ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-rose-200 space-y-4">
            <span className="text-4xl block">⚠️</span>
            <h1 className="font-display text-2xl font-bold text-logo-brown">
              No encontramos la transacción
            </h1>
            <p className="text-sm text-rose-700">{errorMsg}</p>
            <Link
              to="/mis-pedidos"
              className="inline-block px-6 py-2.5 rounded-full bg-logo-brown text-white text-sm font-semibold"
            >
              Ir a Mis Pedidos
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-logo-pink/25 shadow-xl overflow-hidden">
            {/* Barra superior estilo Pasarela Wompi */}
            <div className="bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#4338ca] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                    Wompi Sandbox · Ambiente de Pruebas
                  </span>
                </div>
                <h1 className="font-display text-2xl font-bold mt-2">
                  Dulce Delicia Repostería
                </h1>
                <p className="text-xs text-indigo-100 mt-0.5">
                  Referencia: <span className="font-mono font-semibold">{pago.referencia_externa}</span> · Pedido #{pago.pedido_id}
                </p>
              </div>
              <div className="sm:text-right">
                <span className="text-[11px] uppercase tracking-wider text-indigo-200 block">
                  Total a pagar
                </span>
                <span className="text-2xl font-bold">{formatPrecio(pago.monto)}</span>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              {/* Firma / Llave pública generada en servidor */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <div className="flex flex-wrap justify-between gap-2">
                  <span>
                    <strong>Pasarela:</strong> {pago.pasarela} (Test Mode)
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${ui.badge}`}>
                    Estado: {pago.estado}
                  </span>
                </div>
                {paymentInit?.public_key && (
                  <p className="font-mono truncate">
                    <strong>Public Key:</strong> {paymentInit.public_key}
                  </p>
                )}
                {paymentInit?.firma_integridad && (
                  <p className="font-mono truncate">
                    <strong>Firma SHA-256:</strong> {paymentInit.firma_integridad}
                  </p>
                )}
              </div>

              {/* Resultado cuando ya fue procesada o en curso */}
              {hasSimulatedResult && (
                <div className={`p-5 rounded-2xl border space-y-2 ${ui.box}`}>
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{ui.icon}</span>
                    <div>
                      <h2 className="font-display text-lg font-bold">{ui.title}</h2>
                      <p className="text-xs opacity-90">
                        {latestTx?.mensaje_respuesta || 'Transacción registrada en la plataforma.'}
                      </p>
                    </div>
                  </div>
                  {latestTx?.transaccion_pasarela_id && (
                    <p className="text-[11px] font-mono pt-1">
                      ID Transacción Pasarela: {latestTx.transaccion_pasarela_id} · Método: {latestTx.metodo}
                    </p>
                  )}
                </div>
              )}

              {/* Selector de medio de pago y simulador de estados */}
              {pago.estado !== 'Aprobada' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-logo-brown mb-2.5">
                      Selecciona tu medio de pago de prueba
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {PAYMENT_METHODS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethod(m.id)}
                          className={`p-3 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
                            selectedMethod === m.id
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-sm'
                              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Formulario visual de datos de prueba */}
                  <div className="p-4 rounded-2xl bg-logo-cream/50 border border-logo-pink/20 space-y-3">
                    <p className="text-xs font-semibold text-logo-brown">
                      Datos simulados ({selectedMethod})
                    </p>
                    {selectedMethod.includes('Tarjeta') ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <input
                          type="text"
                          readOnly
                          value="4242 •••• •••• 4242"
                          className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 font-mono"
                        />
                        <input
                          type="text"
                          readOnly
                          value="12/29 · CVC 123"
                          className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 font-mono"
                        />
                      </div>
                    ) : (
                      <input
                        type="text"
                        readOnly
                        value={`Cuenta de prueba Sandbox - ${selectedMethod}`}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs text-gray-600"
                      />
                    )}
                  </div>

                  {/* Controles de simulación de los 4 estados */}
                  <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/60 space-y-3">
                    <p className="text-xs font-bold text-indigo-950">
                      Simular respuesta de la pasarela (4 estados requeridos):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleSimulateOutcome('Aprobada')}
                        className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        ✅ Simular Pago Aprobado
                      </button>
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleSimulateOutcome('Pendiente')}
                        className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        ⏳ Simular Pago Pendiente
                      </button>
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleSimulateOutcome('Rechazada')}
                        className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        ❌ Simular Pago Rechazado
                      </button>
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleSimulateOutcome('Cancelada')}
                        className="py-2.5 px-4 rounded-xl bg-gray-600 hover:bg-gray-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        🚫 Simular Pago Cancelado
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Acciones posteriores */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-logo-pink/20">
                <Link
                  to="/mis-pedidos"
                  className="px-5 py-2.5 rounded-full bg-logo-brown hover:bg-logo-pinkHover text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  📦 Ver Mis Pedidos y Estado de Pago
                </Link>
                <Link
                  to="/productos"
                  className="px-5 py-2.5 rounded-full border border-logo-brown/30 text-logo-brown text-xs sm:text-sm font-semibold hover:bg-logo-cream transition-colors"
                >
                  Volver a la Tienda
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
