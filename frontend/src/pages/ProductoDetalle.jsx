import React, { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import WhatsAppButton from '../components/WhatsAppButton'
import { productService } from '../services/api'
import { useCart } from '../context/CartContext'
import { resolverImagen, formatPrecio } from '../utils/imageResolver'

export default function ProductoDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addItem, setIsCartOpen } = useCart()

  const [producto, setProducto] = useState(null)
  const [relacionados, setRelacionados] = useState([])
  const [cantidad, setCantidad] = useState(1)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [addedFeedback, setAddedFeedback] = useState(false)

  useEffect(() => {
    let active = true
    async function loadDetail() {
      setLoading(true)
      setErrorMsg('')
      setCantidad(1)
      setAddedFeedback(false)

      const [res, listRes] = await Promise.all([
        productService.getById(id),
        productService.getAll({ solo_activos: true })
      ])
      if (!active) return

      if (!res.ok || !res.data) {
        setErrorMsg(res.error || 'No fue posible cargar este producto.')
        setLoading(false)
        return
      }

      setProducto(res.data)
      if (listRes.ok && Array.isArray(listRes.data)) {
        const rel = listRes.data
          .filter((p) => p.id !== res.data.id && p.categoria_id === res.data.categoria_id)
          .slice(0, 3)
        setRelacionados(rel)
      }
      setLoading(false)
    }

    loadDetail()
    return () => {
      active = false
    }
  }, [id])

  const handleAddToCart = () => {
    if (!producto || producto.stock <= 0) return
    const result = addItem(producto, 'producto', cantidad)
    if (result.ok) {
      setAddedFeedback(true)
      setIsCartOpen(true)
    }
  }

  const caracteristicasList = producto?.caracteristicas
    ? producto.caracteristicas.split('|').map((c) => c.trim()).filter(Boolean)
    : []

  const etiquetasList = producto?.etiquetas
    ? producto.etiquetas.split(',').map((t) => t.trim()).filter(Boolean)
    : []

  return (
    <div className="min-h-screen flex flex-col bg-logo-vanilla text-logo-brown">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Migas de pan */}
        <nav className="flex items-center gap-2 text-xs text-logo-brownLight mb-6">
          <Link to="/" className="hover:text-logo-brown">Inicio</Link>
          <span>/</span>
          <Link to="/productos" className="hover:text-logo-brown">Productos</Link>
          <span>/</span>
          <span className="text-logo-brown font-semibold truncate">
            {producto ? producto.nombre : 'Detalle'}
          </span>
        </nav>

        {loading ? (
          <div className="bg-white rounded-3xl p-14 text-center border border-logo-pink/20 shadow-sm">
            <span className="text-5xl block mb-3 animate-bounce">🧁</span>
            <p className="text-sm text-logo-brownLight">Cargando detalle del producto...</p>
          </div>
        ) : errorMsg || !producto ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-rose-200 space-y-4">
            <span className="text-5xl block">🍰</span>
            <h1 className="font-display text-2xl font-bold text-logo-brown">
              Producto no encontrado
            </h1>
            <p className="text-sm text-logo-brownLight">{errorMsg || 'Este postre ya no está disponible.'}</p>
            <button
              type="button"
              onClick={() => navigate('/productos')}
              className="px-6 py-2.5 rounded-full bg-logo-brown text-white text-sm font-semibold hover:bg-logo-pinkHover transition-colors cursor-pointer"
            >
              ← Volver al Catálogo
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Tarjeta Principal de Detalle */}
            <div className="bg-white rounded-3xl border border-logo-pink/25 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {/* Imagen del Producto */}
              <div className="lg:col-span-6 relative bg-logo-cream/50 min-h-[320px] sm:min-h-[420px]">
                <img
                  src={resolverImagen(producto.imagen_url)}
                  alt={producto.nombre}
                  className="w-full h-full object-cover"
                />
                {producto.categoria?.nombre && (
                  <span className="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-white/95 text-logo-brown text-xs font-bold shadow-sm border border-logo-pink/25">
                    {producto.categoria.nombre}
                  </span>
                )}
              </div>

              {/* Información Comercial y Técnica */}
              <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                        producto.stock > 5
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : producto.stock > 0
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          producto.stock > 5
                            ? 'bg-emerald-500'
                            : producto.stock > 0
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                      />
                      {producto.stock > 0
                        ? `Disponible (${producto.stock} unidades en existencia)`
                        : 'Agotado temporalmente'}
                    </span>

                    {producto.porciones && (
                      <span className="px-3 py-1 rounded-full bg-logo-cream text-logo-brown text-xs font-semibold border border-logo-pink/20">
                        🍽️ {producto.porciones}
                      </span>
                    )}
                  </div>

                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-logo-brown leading-tight">
                    {producto.nombre}
                  </h1>

                  <p className="text-2xl font-bold text-logo-pinkHover">
                    {formatPrecio(producto.precio)}
                  </p>

                  <p className="text-sm text-logo-brownLight leading-relaxed">
                    {producto.descripcion}
                  </p>

                  {/* Etiquetas */}
                  {etiquetasList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {etiquetasList.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-logo-pinkLight/70 text-logo-brown border border-logo-pink/20"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Características técnicas y comerciales */}
                  <div className="p-4 rounded-2xl bg-logo-cream/60 border border-logo-pink/20 space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-logo-brown">
                      Características del Producto
                    </h2>
                    {caracteristicasList.length > 0 ? (
                      <ul className="space-y-1.5 text-xs text-logo-brownLight">
                        {caracteristicasList.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-logo-pinkHover mt-0.5">✦</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-logo-brownLight">
                        Elaborado artesanalmente con ingredientes frescos de alta calidad y empaque protector para entrega.
                      </p>
                    )}
                  </div>
                </div>

                {/* Selector de cantidad y botón Agregar al carrito */}
                <div className="pt-4 border-t border-logo-pink/20 space-y-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <span className="block text-[11px] font-semibold text-logo-brownLight mb-1">
                        Cantidad
                      </span>
                      <div className="inline-flex items-center rounded-full border border-logo-pink/30 bg-logo-cream/50 p-1">
                        <button
                          type="button"
                          onClick={() => setCantidad((q) => Math.max(1, q - 1))}
                          disabled={producto.stock <= 0 || cantidad <= 1}
                          className="w-8 h-8 rounded-full bg-white text-logo-brown font-bold text-sm hover:bg-logo-pinkLight transition-colors cursor-pointer disabled:opacity-40"
                        >
                          -
                        </button>
                        <span className="w-10 text-center text-sm font-bold text-logo-brown">
                          {cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCantidad((q) => Math.min(producto.stock || 1, q + 1))}
                          disabled={producto.stock <= 0 || cantidad >= producto.stock}
                          className="w-8 h-8 rounded-full bg-white text-logo-brown font-bold text-sm hover:bg-logo-pinkLight transition-colors cursor-pointer disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 min-w-[180px]">
                      <span className="block text-[11px] font-semibold text-logo-brownLight mb-1">
                        Subtotal estimado
                      </span>
                      <p className="text-lg font-bold text-logo-brown">
                        {formatPrecio(Number(producto.precio) * cantidad)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      disabled={producto.stock <= 0}
                      onClick={handleAddToCart}
                      className="flex-1 py-3 px-6 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-sm font-semibold shadow-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {producto.stock > 0 ? '🛒 Agregar al carrito' : 'Producto Agotado'}
                    </button>
                    <Link
                      to="/productos"
                      className="py-3 px-6 rounded-full border border-logo-brown/30 text-logo-brown text-sm font-semibold hover:bg-logo-cream text-center transition-colors"
                    >
                      ← Seguir viendo
                    </Link>
                  </div>

                  {addedFeedback && (
                    <p className="text-xs text-emerald-700 font-medium">
                      ✓ Agregado al carrito correctamente.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Productos Relacionados */}
            {relacionados.length > 0 && (
              <section className="space-y-5">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-logo-brown">
                  También te puede encantar
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {relacionados.map((rel) => (
                    <Link
                      key={rel.id}
                      to={`/productos/${rel.id}`}
                      className="group bg-white rounded-2xl overflow-hidden border border-logo-pink/20 shadow-sm hover:shadow-lg transition-all"
                    >
                      <div className="h-44 overflow-hidden">
                        <img
                          src={resolverImagen(rel.imagen_url)}
                          alt={rel.nombre}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4 space-y-1">
                        <h3 className="font-display font-bold text-base text-logo-brown">
                          {rel.nombre}
                        </h3>
                        <p className="text-sm font-bold text-logo-pinkHover">
                          {formatPrecio(rel.precio)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  )
}
