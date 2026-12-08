import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import WhatsAppButton from '../components/WhatsAppButton'
import { authService, orderService, productService } from '../services/api'
import { useCart } from '../context/CartContext'
import { resolverImagen, formatPrecio } from '../utils/imageResolver'

const TODOS = 'Todos'

const badgeColor = {
  'Tortas Artesanales': 'bg-logo-pink/20 text-logo-brown',
  'Tartas & Cheesecakes': 'bg-yellow-100 text-yellow-800',
  'Postres Tradicionales': 'bg-green-100 text-green-800',
  'Postres de Café & Chocolate': 'bg-amber-100 text-amber-900',
}

export default function Productos() {
  const [productos, setProductos] = useState([])
  const [loading, setLoading] = useState(true)
  const [categoriaActiva, setCategoriaActiva] = useState(TODOS)
  const [caracteristicaActiva, setCaracteristicaActiva] = useState(TODOS)
  const [busqueda, setBusqueda] = useState('')

  // Seguimiento rápido de pedidos del cliente
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false)
  const [myOrders, setMyOrders] = useState([])
  const [loadingMyOrders, setLoadingMyOrders] = useState(false)

  const { addItem, setIsCartOpen, cartCount } = useCart()
  const session = authService.getCurrentSession()
  const isLoggedIn = Boolean(session && (session.access_token || session.token))

  const loadProducts = useCallback(async () => {
    const res = await productService.getAll({ solo_activos: true })
    if (res.ok && Array.isArray(res.data)) {
      setProductos(res.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const loadMyOrders = async () => {
    if (!isLoggedIn) return
    setLoadingMyOrders(true)
    const res = await orderService.getAll()
    if (res.ok && Array.isArray(res.data)) {
      setMyOrders(res.data)
    }
    setLoadingMyOrders(false)
  }

  // Categorías y características únicas desde la API
  const categorias = [
    TODOS,
    ...Array.from(new Set(productos.map((p) => p.categoria?.nombre).filter(Boolean)))
  ]

  const caracteristicasUnicas = [
    TODOS,
    ...Array.from(
      new Set(
        productos
          .flatMap((p) => (p.etiquetas ? p.etiquetas.split(',').map((t) => t.trim()) : []))
          .filter(Boolean)
      )
    ).slice(0, 8)
  ]

  const filtrados = productos.filter((p) => {
    const coincideCategoria =
      categoriaActiva === TODOS || p.categoria?.nombre === categoriaActiva
    const coincideCaracteristica =
      caracteristicaActiva === TODOS ||
      (p.etiquetas || '').toLowerCase().includes(caracteristicaActiva.toLowerCase()) ||
      (p.caracteristicas || '').toLowerCase().includes(caracteristicaActiva.toLowerCase())
    const coincideBusqueda =
      busqueda.trim() === '' ||
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.descripcion.toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.etiquetas || '').toLowerCase().includes(busqueda.toLowerCase())
    return coincideCategoria && coincideCaracteristica && coincideBusqueda
  })

  const grupos = categoriaActiva === TODOS ? categorias.slice(1) : [categoriaActiva]

  return (
    <div className="min-h-screen flex flex-col bg-logo-vanilla text-logo-brown">
      <Header />

      <main className="flex-1">
        {/* Banner de cabecera */}
        <section className="bg-gradient-to-br from-logo-brown via-[#7a3528] to-logo-brown text-white py-14 px-4 sm:px-6 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 select-none pointer-events-none text-[200px] flex items-center justify-center">
            🧁
          </div>
          <div className="relative z-10 max-w-2xl mx-auto space-y-3">
            <span className="inline-block px-4 py-1 rounded-full bg-logo-pink/20 border border-logo-pink/30 text-logo-pink text-xs font-bold tracking-widest uppercase">
              Nuestro Menú
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
              Catálogo de <span className="text-logo-pink">Productos</span>
            </h1>
            <p className="text-sm sm:text-base text-white/75 max-w-lg mx-auto font-light">
              Descubre nuestras creaciones artesanales, consulta sus detalles y agrégalas a tu carrito de compras.
            </p>
          </div>
        </section>

        {/* Filtros y búsqueda */}
        <section className="bg-white border-b border-logo-pink/20 sticky top-[80px] z-30 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              {/* Tabs de categoría */}
              <div className="flex flex-wrap gap-2">
                {categorias.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoriaActiva(cat)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer border ${
                      categoriaActiva === cat
                        ? 'bg-logo-brown text-white border-logo-brown shadow-sm'
                        : 'bg-white text-logo-brownLight border-logo-pink/30 hover:border-logo-brown hover:text-logo-brown'
                    }`}
                  >
                    {cat === TODOS ? '🍰 Todos' : cat}
                  </button>
                ))}
              </div>

              {/* Búsqueda y acciones de pedido */}
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-52">
                  <input
                    type="text"
                    placeholder="Buscar producto..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs border border-logo-pink/30 bg-logo-cream/60 focus:outline-none focus:border-logo-brown placeholder-logo-brownLight/60 text-logo-brown"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-logo-brownLight/60 text-xs">
                    🔍
                  </span>
                  {busqueda && (
                    <button
                      onClick={() => setBusqueda('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-logo-brownLight/60 hover:text-logo-brown text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMyOrdersOpen(true)
                      loadMyOrders()
                    }}
                    className="px-3.5 py-1.5 rounded-full border border-logo-pink/40 text-logo-brown text-xs font-semibold hover:bg-logo-pinkLight/50 transition-colors cursor-pointer"
                  >
                    📦 Mis Pedidos
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  className="relative px-4 py-1.5 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>🛒</span>
                  <span>Carrito</span>
                  {cartCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-logo-brown text-white text-[10px] font-bold">
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Filtro secundario por características / etiquetas */}
            {caracteristicasUnicas.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-logo-pink/10">
                <span className="text-[11px] font-semibold text-logo-brownLight mr-1">
                  Características:
                </span>
                {caracteristicasUnicas.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setCaracteristicaActiva(tag)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer border ${
                      caracteristicaActiva === tag
                        ? 'bg-logo-pink text-white border-logo-pink'
                        : 'bg-logo-cream/60 text-logo-brownLight border-logo-pink/20 hover:border-logo-pink'
                    }`}
                  >
                    {tag === TODOS ? 'Todas' : tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Contenido del catálogo */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          {loading ? (
            <div className="text-center py-24 text-logo-brownLight">
              <span className="text-5xl block mb-4 animate-bounce">🧁</span>
              <p className="text-sm">Cargando productos...</p>
            </div>
          ) : filtrados.length === 0 ? (
            <div className="text-center py-24 text-logo-brownLight">
              <span className="text-5xl block mb-4">🔍</span>
              <p className="font-display text-lg font-semibold text-logo-brown">
                No encontramos productos con esos filtros
              </p>
              <p className="text-sm mt-1">
                Intenta con otro término o limpia los filtros de categoría y características.
              </p>
              <button
                onClick={() => {
                  setBusqueda('')
                  setCategoriaActiva(TODOS)
                  setCaracteristicaActiva(TODOS)
                }}
                className="mt-5 px-6 py-2 rounded-full bg-logo-brown text-white text-sm font-medium hover:bg-logo-pinkHover transition-colors cursor-pointer"
              >
                Ver todos los productos
              </button>
            </div>
          ) : (
            grupos.map((grupo) => {
              const items = filtrados.filter(
                (p) => categoriaActiva !== TODOS || p.categoria?.nombre === grupo
              )
              if (items.length === 0) return null
              return (
                <div key={grupo} className="mb-14">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex-1 h-px bg-logo-pink/25" />
                    <span
                      className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide ${
                        badgeColor[grupo] || 'bg-logo-pink/15 text-logo-brown'
                      }`}
                    >
                      {grupo}
                    </span>
                    <div className="flex-1 h-px bg-logo-pink/25" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                    {items.map((producto) => (
                      <article
                        key={producto.id}
                        className="group bg-white rounded-2xl overflow-hidden border border-logo-pink/20 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
                      >
                        <div>
                          <Link to={`/productos/${producto.id}`} className="block relative h-48 sm:h-56 overflow-hidden">
                            <img
                              src={resolverImagen(producto.imagen_url)}
                              alt={producto.nombre}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
                            <span
                              className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                badgeColor[producto.categoria?.nombre] || 'bg-logo-pink/20 text-logo-brown'
                              }`}
                            >
                              {producto.categoria?.nombre}
                            </span>
                            {producto.porciones && (
                              <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 text-logo-brown text-[10px] font-semibold">
                                🍽️ {producto.porciones}
                              </span>
                            )}
                          </Link>

                          <div className="p-4 sm:p-5 space-y-2">
                            <Link to={`/productos/${producto.id}`}>
                              <h3 className="font-display text-base sm:text-lg font-bold text-logo-brown leading-snug hover:text-logo-pinkHover transition-colors">
                                {producto.nombre}
                              </h3>
                            </Link>
                            <p className="text-xs text-logo-brownLight leading-relaxed line-clamp-3">
                              {producto.descripcion}
                            </p>
                          </div>
                        </div>

                        <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-logo-pink/15 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-logo-pinkHover font-bold text-base">
                                {formatPrecio(producto.precio)}
                              </p>
                              <span className="text-[10px] text-logo-brownLight">
                                {producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}
                              </span>
                            </div>

                            <Link
                              to={`/productos/${producto.id}`}
                              className="px-3 py-1.5 rounded-full border border-logo-brown/30 text-logo-brown text-[11px] font-semibold hover:bg-logo-cream transition-colors"
                            >
                              Ver detalle
                            </Link>
                          </div>

                          <button
                            type="button"
                            disabled={producto.stock <= 0}
                            onClick={() => {
                              addItem(producto, 'producto', 1)
                              setIsCartOpen(true)
                            }}
                            className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-logo-brown text-white text-xs font-semibold hover:bg-logo-pinkHover transition-colors duration-200 shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {producto.stock > 0 ? '🛒 Agregar al carrito' : 'Agotado'}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )
            })
          )}

          {!loading && filtrados.length > 0 && (
            <p className="text-center text-xs text-logo-brownLight/70 mt-4">
              Mostrando {filtrados.length} de {productos.length} productos
            </p>
          )}
        </section>

        {/* CTA Final */}
        <section className="bg-gradient-to-r from-logo-pink/25 via-white to-logo-pink/20 border-t border-logo-pink/20 py-12 px-4 text-center">
          <div className="max-w-xl mx-auto space-y-3">
            <span className="text-4xl block">🎂</span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-logo-brown">
              ¿Buscas tortas personalizadas o mesas dulces?
            </h2>
            <p className="text-sm text-logo-brownLight">
              Explora nuestros servicios para eventos y celebraciones especiales.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to="/servicios"
                className="px-6 py-2.5 rounded-full bg-logo-brown text-white text-sm font-semibold hover:bg-logo-pinkHover transition-all"
              >
                Ver Servicios
              </Link>
              <Link
                to="/contacto"
                className="px-6 py-2.5 rounded-full border-2 border-logo-brown text-logo-brown text-sm font-medium hover:bg-logo-brown hover:text-white transition-all"
              >
                Solicitar Cotización
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Modal rápido: Seguimiento de Mis Pedidos */}
      {isMyOrdersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-logo-brown/60 backdrop-blur-sm animate-fadeIn"
          onClick={() => setIsMyOrdersOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-logo-pink/30 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-logo-cream to-white p-5 border-b border-logo-pink/20 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-logo-brown">
                📦 Mis Pedidos Recientes
              </h3>
              <button
                type="button"
                onClick={() => setIsMyOrdersOpen(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-logo-pink/20 text-gray-500 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-3 max-h-[75vh] overflow-y-auto">
              {loadingMyOrders ? (
                <p className="text-center text-xs text-logo-brownLight py-6">Cargando tus pedidos...</p>
              ) : myOrders.length === 0 ? (
                <p className="text-center text-xs text-logo-brownLight py-6">
                  Aún no has realizado pedidos en línea.
                </p>
              ) : (
                myOrders.map((o) => (
                  <div
                    key={o.id}
                    className="p-4 rounded-2xl border border-logo-pink/20 bg-logo-cream/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-logo-brown">
                        Pedido #{o.id}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-logo-pink/30 text-logo-brown">
                        {o.estado}
                      </span>
                    </div>
                    <p className="text-[11px] text-logo-brownLight">
                      {o.items
                        ?.map((i) => `${i.cantidad}x ${i.producto?.nombre || i.servicio?.nombre || 'Ítem'}`)
                        .join(', ')}
                    </p>
                    <div className="flex items-center justify-between text-xs font-semibold text-logo-brown">
                      <span>📍 {o.direccion_entrega}</span>
                      <span className="text-logo-pinkHover">{formatPrecio(o.total)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
      <WhatsAppButton />
    </div>
  )
}
