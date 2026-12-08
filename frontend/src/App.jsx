import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { CartProvider } from './context/CartContext'
import ShoppingCart from './components/ShoppingCart'
import ChatBot from './components/ChatBot'
import Index from './pages/Index'
import Nosotros from './pages/Nosotros'
import Contacto from './pages/Contacto'
import Login from './pages/Login'
import Productos from './pages/Productos'
import ProductoDetalle from './pages/ProductoDetalle'
import Servicios from './pages/Servicios'
import Checkout from './pages/Checkout'
import PagoPasarela from './pages/PagoPasarela'
import MisPedidos from './pages/MisPedidos'
import Experiencias from './pages/Experiencias'
import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminProducts from './pages/admin/AdminProducts'
import AdminReviews from './pages/admin/AdminReviews'
import AdminOrders from './pages/admin/AdminOrders'

function ScrollToTop() {
  const { pathname } = useLocation()

  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function App() {
  return (
    <CartProvider>
      <Router>
        <ScrollToTop />
        <ShoppingCart />
        <ChatBot />
        <Routes>
          {/* Rutas Públicas de la Tienda */}
          <Route path="/" element={<Index />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/login" element={<Login />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/productos/:id" element={<ProductoDetalle />} />
          <Route path="/servicios" element={<Servicios />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pago-pasarela" element={<PagoPasarela />} />
          <Route path="/mis-pedidos" element={<MisPedidos />} />
          <Route path="/experiencias" element={<Experiencias />} />

          {/* Panel Administrativo (Módulos CRUD, Roles y Permisos) */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="usuarios" element={<AdminUsers />} />
            <Route path="productos" element={<AdminProducts />} />
            <Route path="pedidos" element={<AdminOrders />} />
            <Route path="resenas" element={<AdminReviews />} />
          </Route>

          {/* Ruta comodín para redirigir al inicio */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </CartProvider>
  )
}

export default App
