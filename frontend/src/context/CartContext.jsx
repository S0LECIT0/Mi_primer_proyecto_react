import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

const CART_STORAGE_KEY = 'dulce_delicia_cart_v1'
export const SHIPPING_COST = 8000
export const FREE_SHIPPING_THRESHOLD = 100000

const CartContext = createContext(null)

function readInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readInitialCart)
  const [isCartOpen, setIsCartOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
  }, [items])

  const addItem = useCallback((entity, tipo = 'producto', cantidad = 1) => {
    const qtyToAdd = Math.max(1, Number(cantidad) || 1)
    const key = `${tipo}-${entity.id}`
    const maxStock = tipo === 'producto' ? Math.max(0, Number(entity.stock ?? 99)) : 99

    if (tipo === 'producto' && maxStock <= 0) {
      return { ok: false, reason: 'Producto agotado.' }
    }

    setItems((prev) => {
      const existing = prev.find((i) => i.key === key)
      if (existing) {
        const nextQty = Math.min(existing.cantidad + qtyToAdd, maxStock)
        return prev.map((i) =>
          i.key === key
            ? {
                ...i,
                cantidad: nextQty,
                precio: Number(entity.precio),
                stock: maxStock,
                imagen_url: entity.imagen_url || i.imagen_url
              }
            : i
        )
      }
      return [
        ...prev,
        {
          key,
          tipo_item: tipo,
          id: entity.id,
          nombre: entity.nombre,
          precio: Number(entity.precio),
          imagen_url: entity.imagen_url || null,
          stock: maxStock,
          categoriaNombre: entity.categoria?.nombre || (tipo === 'servicio' ? 'Servicio' : ''),
          cantidad: Math.min(qtyToAdd, maxStock)
        }
      ]
    })

    return { ok: true }
  }, [])

  const updateQty = useCallback((key, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item
          const next = item.cantidad + delta
          if (next <= 0) return null
          const cap = item.tipo_item === 'producto' ? Math.max(1, Number(item.stock ?? 99)) : 99
          return { ...item, cantidad: Math.min(next, cap) }
        })
        .filter(Boolean)
    )
  }, [])

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((item) => item.key !== key))
  }, [])

  const syncCatalogStock = useCallback((productos = []) => {
    if (!Array.isArray(productos) || productos.length === 0) return
    setItems((prev) =>
      prev.map((item) => {
        if (item.tipo_item !== 'producto') return item
        const fresh = productos.find((p) => p.id === item.id)
        if (!fresh) return item
        return {
          ...item,
          precio: Number(fresh.precio),
          stock: Number(fresh.stock),
          activo: fresh.activo
        }
      })
    )
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const cartCount = items.reduce((sum, item) => sum + item.cantidad, 0)
  const subtotal = items.reduce((sum, item) => sum + Number(item.precio) * item.cantidad, 0)
  const hasPhysicalProducts = items.some((item) => item.tipo_item === 'producto')
  const shippingCost =
    items.length === 0 || !hasPhysicalProducts || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : SHIPPING_COST
  const total = subtotal + shippingCost

  const stockIssues = items.filter(
    (item) => item.tipo_item === 'producto' && (item.stock <= 0 || item.cantidad > item.stock)
  )

  return (
    <CartContext.Provider
      value={{
        items,
        isCartOpen,
        setIsCartOpen,
        addItem,
        updateQty,
        removeItem,
        syncCatalogStock,
        clearCart,
        cartCount,
        subtotal,
        shippingCost,
        total,
        stockIssues
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart debe usarse dentro de un CartProvider')
  }
  return ctx
}
