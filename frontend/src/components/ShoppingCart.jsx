import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart, FREE_SHIPPING_THRESHOLD } from '../context/CartContext'
import { productService, serviceCatalogService } from '../services/api'
import { resolverImagen, formatPrecio } from '../utils/imageResolver'

export default function ShoppingCart() {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    updateQty,
    removeItem,
    syncCatalogStock,
    clearCart,
    cartCount,
    subtotal,
    shippingCost,
    total,
    stockIssues
  } = useCart()

  const navigate = useNavigate()
  const [checkingStock, setCheckingStock] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')

  if (!isCartOpen) return null

  const handleCheckout = async () => {
    setAvailabilityError('')
    if (items.length === 0) return

    setCheckingStock(true)
    const [pRes, sRes] = await Promise.all([
      productService.getAll({ solo_activos: true }),
      serviceCatalogService.getAll({ solo_activos: true })
    ])
    setCheckingStock(false)

    if (pRes.ok && Array.isArray(pRes.data)) {
      syncCatalogStock(pRes.data)
      for (const item of items) {
        if (item.tipo_item === 'producto') {
          const fresh = pRes.data.find((p) => p.id === item.id)
          if (!fresh || !fresh.activo) {
            setAvailabilityError(`"${item.nombre}" ya no se encuentra disponible en el catálogo.`)
            return
          }
          if (fresh.stock < item.cantidad) {
            setAvailabilityError(
              `Stock insuficiente para "${item.nombre}". Disponible actualmente: ${fresh.stock}.`
            )
            return
          }
        }
      }
    }

    if (sRes.ok && Array.isArray(sRes.data)) {
      for (const item of items) {
        if (item.tipo_item === 'servicio') {
          const freshSvc = sRes.data.find((s) => s.id === item.id)
          if (!freshSvc || !freshSvc.activo) {
            setAvailabilityError(`El servicio "${item.nombre}" no está disponible actualmente.`)
            return
          }
        }
      }
    }

    setIsCartOpen(false)
    navigate('/checkout')
  }

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-logo-brown/55 backdrop-blur-sm animate-fadeIn"
      onClick={() => setIsCartOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
    >
      <aside
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-logo-pink/25 flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="bg-gradient-to-r from-logo-cream to-white px-5 py-4 border-b border-logo-pink/20 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg text-logo-brown flex items-center gap-2">
              <span>🛒</span>
              <span>Carrito de Compras</span>
              {cartCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-logo-pink text-white text-xs font-bold">
                  {cartCount}
                </span>
              )}
            </h2>
            <p className="text-[11px] text-logo-brownLight">
              Tus productos y servicios seleccionados permanecen guardados mientras navegas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="w-8 h-8 rounded-full bg-white hover:bg-logo-pink/20 text-gray-500 flex items-center justify-center cursor-pointer"
            aria-label="Cerrar carrito"
          >
            ✕
          </button>
        </div>

        {/* Lista de items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {availabilityError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {availabilityError}
            </div>
          )}

          {stockIssues.length > 0 && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              ⚠️ Ajusta las cantidades de los productos marcados antes de finalizar tu compra.
            </div>
          )}

          {items.length === 0 ? (
            <div className="text-center py-14 space-y-3">
              <span className="text-5xl block">🧁</span>
              <p className="font-display text-base font-bold text-logo-brown">
                Tu carrito está vacío
              </p>
              <p className="text-xs text-logo-brownLight max-w-xs mx-auto">
                Explora nuestros postres artesanales o servicios para eventos y agrégalos aquí.
              </p>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false)
                    navigate('/productos')
                  }}
                  className="px-4 py-2 rounded-full bg-logo-brown text-white text-xs font-semibold hover:bg-logo-pinkHover transition-colors cursor-pointer"
                >
                  Ver Productos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false)
                    navigate('/servicios')
                  }}
                  className="px-4 py-2 rounded-full border border-logo-brown text-logo-brown text-xs font-semibold hover:bg-logo-cream transition-colors cursor-pointer"
                >
                  Ver Servicios
                </button>
              </div>
            </div>
          ) : (
            items.map((item) => {
              const hasIssue =
                item.tipo_item === 'producto' && (item.stock <= 0 || item.cantidad > item.stock)
              return (
                <div
                  key={item.key}
                  className={`flex gap-3 p-3 rounded-2xl border transition-all ${
                    hasIssue
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-logo-cream/50 border-logo-pink/20'
                  }`}
                >
                  <img
                    src={resolverImagen(item.imagen_url)}
                    alt={item.nombre}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-logo-pink/20"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-logo-pink/25 text-logo-brownLight mb-1">
                          {item.tipo_item === 'servicio' ? '🎉 Servicio' : item.categoriaNombre || 'Postre'}
                        </span>
                        <h4 className="text-xs font-bold text-logo-brown truncate">
                          {item.nombre}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="text-xs text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                        title="Eliminar del carrito"
                        aria-label={`Eliminar ${item.nombre}`}
                      >
                        🗑️
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(item.key, -1)}
                          className="w-7 h-7 rounded-full bg-white border border-logo-pink/30 text-xs font-bold hover:bg-logo-pinkLight cursor-pointer"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold w-6 text-center">{item.cantidad}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.key, 1)}
                          disabled={item.tipo_item === 'producto' && item.cantidad >= item.stock}
                          className="w-7 h-7 rounded-full bg-white border border-logo-pink/30 text-xs font-bold hover:bg-logo-pinkLight cursor-pointer disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-bold text-logo-pinkHover">
                          {formatPrecio(item.precio * item.cantidad)}
                        </p>
                        <p className="text-[10px] text-logo-brownLight">
                          {formatPrecio(item.precio)} c/u
                        </p>
                      </div>
                    </div>

                    {item.tipo_item === 'producto' && (
                      <p className="text-[10px] text-logo-brownLight mt-1">
                        Disponibles: {item.stock}
                      </p>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Resumen y botones */}
        {items.length > 0 && (
          <div className="p-5 border-t border-logo-pink/20 bg-logo-vanilla/70 space-y-3">
            {remainingForFreeShipping > 0 && shippingCost > 0 ? (
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                🚚 Te faltan <strong>{formatPrecio(remainingForFreeShipping)}</strong> para obtener envío gratis.
              </div>
            ) : (
              <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
                ✅ ¡Tu pedido aplica para envío sin costo adicional!
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-logo-brownLight">
                <span>Subtotal</span>
                <span className="font-semibold text-logo-brown">{formatPrecio(subtotal)}</span>
              </div>
              <div className="flex justify-between text-logo-brownLight">
                <span>Costo de envío</span>
                <span className="font-semibold text-logo-brown">
                  {shippingCost === 0 ? 'Gratis ($0)' : formatPrecio(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-logo-pink/20 text-sm font-bold text-logo-brown">
                <span>Total a pagar</span>
                <span className="text-logo-pinkHover">{formatPrecio(total)}</span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={checkingStock || stockIssues.length > 0}
                onClick={handleCheckout}
                className="w-full py-3 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-sm font-semibold shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                {checkingStock ? 'Verificando disponibilidad...' : 'Finalizar compra →'}
              </button>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="flex-1 py-2 rounded-full border border-logo-brown/30 text-logo-brown text-xs font-semibold hover:bg-white transition-colors cursor-pointer"
                >
                  Seguir navegando
                </button>
                <button
                  type="button"
                  onClick={clearCart}
                  className="px-4 py-2 rounded-full text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  Vaciar
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
