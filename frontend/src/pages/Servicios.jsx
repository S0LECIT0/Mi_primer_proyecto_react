import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import WhatsAppButton from '../components/WhatsAppButton'
import { serviceCatalogService } from '../services/api'
import { useCart } from '../context/CartContext'
import { resolverImagen, formatPrecio } from '../utils/imageResolver'

export default function Servicios() {
  const [servicios, setServicios] = useState([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [selectedService, setSelectedService] = useState(null)
  const { addItem, setIsCartOpen } = useCart()

  useEffect(() => {
    let active = true
    async function loadServices() {
      setLoading(true)
      const res = await serviceCatalogService.getAll({ solo_activos: true })
      if (!active) return
      if (res.ok && Array.isArray(res.data)) {
        setServicios(res.data)
      }
      setLoading(false)
    }
    loadServices()
    return () => {
      active = false
    }
  }, [])

  const filtrados = servicios.filter((s) => {
    if (!busqueda.trim()) return true
    const q = busqueda.toLowerCase()
    return (
      s.nombre.toLowerCase().includes(q) ||
      s.descripcion.toLowerCase().includes(q) ||
      (s.caracteristicas || '').toLowerCase().includes(q)
    )
  })

  const handleContratar = (servicio) => {
    addItem(servicio, 'servicio', 1)
    setSelectedService(null)
    setIsCartOpen(true)
  }

  return (
    <div className="min-h-screen flex flex-col bg-logo-vanilla text-logo-brown">
      <Header />

      <main className="flex-1">
        {/* Banner superior */}
        <section className="bg-gradient-to-br from-logo-brown via-[#7a3528] to-logo-brown text-white py-14 px-4 sm:px-6 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 select-none pointer-events-none text-[180px] flex items-center justify-center">
            🎂
          </div>
          <div className="relative z-10 max-w-2xl mx-auto space-y-3">
            <span className="inline-block px-4 py-1 rounded-full bg-logo-pink/20 border border-logo-pink/30 text-logo-pink text-xs font-bold tracking-widest uppercase">
              Eventos & Personalización
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
              Nuestros <span className="text-logo-pink">Servicios</span>
            </h1>
            <p className="text-sm sm:text-base text-white/75 max-w-lg mx-auto font-light">
              Tortas a medida, mesas dulces, catering corporativo y cajas regalo diseñadas para hacer inolvidable cada celebración.
            </p>
          </div>
        </section>

        {/* Barra de búsqueda */}
        <section className="bg-white border-b border-logo-pink/20 sticky top-[80px] z-30 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <p className="text-xs text-logo-brownLight font-medium">
              Explora cada servicio, revisa sus condiciones de prestación y contrátalo en línea.
            </p>
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Buscar servicio o evento..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs border border-logo-pink/30 bg-logo-cream/60 focus:outline-none focus:border-logo-brown text-logo-brown"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-logo-brownLight">
                🔍
              </span>
            </div>
          </div>
        </section>

        {/* Catálogo de Servicios */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          {loading ? (
            <div className="text-center py-20 text-logo-brownLight">
              <span className="text-5xl block mb-3 animate-bounce">🎉</span>
              <p className="text-sm">Cargando servicios disponibles...</p>
            </div>
          ) : filtrados.length === 0 ? (
            <div className="text-center py-20 text-logo-brownLight space-y-2">
              <span className="text-5xl block">🔍</span>
              <p className="font-display text-lg font-semibold text-logo-brown">
                No encontramos servicios para "{busqueda}"
              </p>
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="mt-3 px-5 py-2 rounded-full bg-logo-brown text-white text-xs font-semibold cursor-pointer"
              >
                Ver todos los servicios
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filtrados.map((servicio) => {
                const chars = servicio.caracteristicas
                  ? servicio.caracteristicas.split('|').map((c) => c.trim()).filter(Boolean)
                  : []

                return (
                  <article
                    key={servicio.id}
                    className="bg-white rounded-3xl overflow-hidden border border-logo-pink/25 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-52 overflow-hidden">
                        <img
                          src={resolverImagen(servicio.imagen_url)}
                          alt={servicio.nombre}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-white">
                          <span className="px-3 py-1 rounded-full bg-logo-pink text-white text-xs font-bold shadow">
                            {servicio.precio_referencial || formatPrecio(servicio.precio)}
                          </span>
                          {servicio.duracion_estimada && (
                            <span className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm text-[11px] font-medium">
                              ⏱️ {servicio.duracion_estimada}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-6 space-y-3">
                        <h2 className="font-display text-xl font-bold text-logo-brown">
                          {servicio.nombre}
                        </h2>
                        <p className="text-xs sm:text-sm text-logo-brownLight leading-relaxed">
                          {servicio.descripcion}
                        </p>

                        {chars.length > 0 && (
                          <ul className="space-y-1 text-xs text-logo-brownLight pt-1">
                            {chars.slice(0, 3).map((c, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-logo-pinkHover">✓</span>
                                <span>{c}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="p-3 rounded-2xl bg-logo-cream/70 border border-logo-pink/20 text-[11px] text-logo-brownLight">
                          <strong className="text-logo-brown">Condiciones:</strong> {servicio.condiciones}
                        </div>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-logo-pink/15">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-logo-brownLight block">
                          Valor del servicio
                        </span>
                        <span className="text-base font-bold text-logo-pinkHover">
                          {formatPrecio(servicio.precio)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedService(servicio)}
                          className="px-4 py-2 rounded-full border border-logo-brown/30 text-logo-brown text-xs font-semibold hover:bg-logo-cream transition-colors cursor-pointer"
                        >
                          Consultar detalles
                        </button>
                        <button
                          type="button"
                          onClick={() => handleContratar(servicio)}
                          className="px-4 py-2 rounded-full bg-logo-brown hover:bg-logo-pinkHover text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                        >
                          Solicitar / Contratar
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* CTA cotización especial */}
        <section className="bg-gradient-to-r from-logo-pink/20 via-white to-logo-pink/20 border-t border-logo-pink/20 py-12 px-4 text-center">
          <div className="max-w-xl mx-auto space-y-3">
            <h2 className="font-display text-2xl font-bold text-logo-brown">
              ¿Necesitas un evento a mayor escala?
            </h2>
            <p className="text-xs sm:text-sm text-logo-brownLight">
              También realizamos cotizaciones personalizadas para bodas, ferias y eventos empresariales de más de 100 invitados.
            </p>
            <div className="pt-2">
              <Link
                to="/contacto"
                className="inline-block px-6 py-2.5 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-sm font-semibold shadow-sm transition-colors"
              >
                Solicitar Cotización Personalizada
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Modal de Detalle del Servicio */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-logo-brown/60 backdrop-blur-sm animate-fadeIn"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-logo-pink/30 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-48">
              <img
                src={resolverImagen(selectedService.imagen_url)}
                alt={selectedService.nombre}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-logo-brown flex items-center justify-center shadow cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-logo-pinkHover">
                  Detalle del Servicio
                </span>
                <h3 className="font-display text-2xl font-bold text-logo-brown mt-0.5">
                  {selectedService.nombre}
                </h3>
                <p className="text-base font-bold text-logo-pinkHover mt-1">
                  {formatPrecio(selectedService.precio)}
                  {selectedService.precio_referencial ? ` · ${selectedService.precio_referencial}` : ''}
                </p>
              </div>

              <p className="text-xs sm:text-sm text-logo-brownLight leading-relaxed">
                {selectedService.descripcion}
              </p>

              {selectedService.caracteristicas && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase text-logo-brown">¿Qué incluye?</h4>
                  <ul className="space-y-1 text-xs text-logo-brownLight">
                    {selectedService.caracteristicas
                      .split('|')
                      .map((c) => c.trim())
                      .filter(Boolean)
                      .map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-logo-pinkHover">✦</span>
                          <span>{item}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-bold">Condiciones de prestación del servicio</p>
                <p>{selectedService.condiciones}</p>
                {selectedService.duracion_estimada && (
                  <p className="font-medium pt-1">⏱️ Tiempo / Duración: {selectedService.duracion_estimada}</p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleContratar(selectedService)}
                  className="flex-1 py-2.5 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-xs sm:text-sm font-semibold shadow cursor-pointer"
                >
                  🛒 Agregar servicio y contratar
                </button>
                <Link
                  to="/contacto"
                  className="py-2.5 px-5 rounded-full border border-logo-brown/30 text-logo-brown text-xs sm:text-sm font-semibold text-center hover:bg-logo-cream"
                >
                  Consultar asesor
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
      <WhatsAppButton />
    </div>
  )
}
