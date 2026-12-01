import React, { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import ConfirmModal from '../../components/admin/ConfirmModal'
import ToastAlert from '../../components/admin/ToastAlert'
import { reviewService } from '../../services/api'

export default function AdminReviews() {
  const { currentUser } = useOutletContext() || {}
  const isAdmin = currentUser?.rol === 'Administrador' || currentUser?.rol_id === 1

  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [starFilter, setStarFilter] = useState('Todas')
  const [reviewToDelete, setReviewToDelete] = useState(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [toast, setToast] = useState({ message: '', type: 'success' })

  const loadReviews = useCallback(async () => {
    setLoading(true)
    setApiError('')
    const res = await reviewService.getAll()
    if (res.ok && Array.isArray(res.data)) {
      setReviews(res.data)
    } else {
      setApiError(res.error || 'No fue posible cargar las reseñas del miniblog.')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadReviews()
  }, [loadReviews])

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto mt-10 p-6 bg-white rounded-3xl border border-rose-200 text-center space-y-2">
        <span className="text-3xl block">🔒</span>
        <h2 className="font-display text-xl font-bold text-logo-brown">Acceso Restringido</h2>
        <p className="text-xs sm:text-sm text-logo-brownLight">
          Solo el Administrador puede moderar y eliminar comentarios del miniblog.
        </p>
      </div>
    )
  }

  const filtered = reviews.filter((r) => {
    const author = r.usuario ? `${r.usuario.nombre} ${r.usuario.apellido}`.toLowerCase() : ''
    const comment = (r.comentario || '').toLowerCase()
    const q = searchTerm.toLowerCase().trim()
    const matchesSearch = !q || author.includes(q) || comment.includes(q)
    const matchesStars = starFilter === 'Todas' || String(r.calificacion) === starFilter
    return matchesSearch && matchesStars
  })

  const handleRequestDelete = (review) => {
    setReviewToDelete(review)
    setIsConfirmOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!reviewToDelete) return
    const res = await reviewService.delete(reviewToDelete.id)
    setIsConfirmOpen(false)

    if (!res.ok) {
      setToast({ message: res.error || 'No fue posible eliminar el comentario.', type: 'error' })
      setReviewToDelete(null)
      return
    }

    setReviews((prev) => prev.filter((r) => r.id !== reviewToDelete.id))
    setToast({ message: 'Comentario eliminado del miniblog.', type: 'success' })
    setReviewToDelete(null)
  }

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      <ToastAlert
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-logo-brown">
            Moderación del Miniblog
          </h2>
          <p className="text-xs sm:text-sm text-logo-brownLight font-light mt-1">
            Revisa las experiencias publicadas por los clientes y elimina comentarios inapropiados o soeces.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReviews}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-logo-pink/40 text-logo-brown hover:bg-logo-pinkLight/40 text-xs font-semibold transition-all cursor-pointer self-start sm:self-auto"
        >
          <span>🔄</span>
          <span>Actualizar</span>
        </button>
      </div>

      {apiError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center justify-between gap-3">
          <span>{apiError}</span>
          <button
            type="button"
            onClick={loadReviews}
            className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-semibold"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-logo-pink/20 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            🔍
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por autor o comentario..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-logo-pink/30 text-xs sm:text-sm outline-none focus:border-logo-pink bg-logo-vanilla/30"
          />
        </div>

        <select
          value={starFilter}
          onChange={(e) => setStarFilter(e.target.value)}
          className="w-full md:w-auto px-3 py-2 rounded-xl border border-logo-pink/30 text-xs text-logo-brown bg-white outline-none focus:border-logo-pink"
        >
          <option value="Todas">Todas las Calificaciones</option>
          <option value="5">5 estrellas</option>
          <option value="4">4 estrellas</option>
          <option value="3">3 estrellas</option>
          <option value="2">2 estrellas</option>
          <option value="1">1 estrella</option>
        </select>
      </div>

      {/* Tabla de Comentarios */}
      <div className="bg-white rounded-3xl border border-logo-pink/20 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-gradient-to-r from-logo-cream via-white to-logo-pinkLight/30 border-b border-logo-pink/20 text-logo-brown font-semibold">
                <th className="py-3.5 px-4 sm:px-6">Autor</th>
                <th className="py-3.5 px-4">Calificación</th>
                <th className="py-3.5 px-4">Comentario</th>
                <th className="py-3.5 px-4">Fecha</th>
                <th className="py-3.5 px-4 sm:px-6 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-logo-pink/10">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    Cargando comentarios del miniblog...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((r) => {
                  const autor = r.usuario
                    ? `${r.usuario.nombre} ${r.usuario.apellido}`
                    : `Usuario #${r.usuario_id}`
                  const fecha = r.fecha_creacion
                    ? new Date(r.fecha_creacion).toLocaleDateString('es-CO', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })
                    : ''

                  return (
                    <tr key={r.id} className="hover:bg-logo-vanilla/40 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6 font-semibold text-logo-brown whitespace-nowrap">
                        {autor}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="text-yellow-400">{'★'.repeat(r.calificacion)}</span>
                        <span className="text-gray-200">{'★'.repeat(5 - r.calificacion)}</span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-700 max-w-md break-words">
                        "{r.comentario}"
                      </td>
                      <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap text-xs">
                        {fecha}
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-center">
                        <button
                          type="button"
                          onClick={() => handleRequestDelete(r)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                          title="Eliminar comentario"
                        >
                          <span>🗑️</span>
                          <span>Eliminar</span>
                        </button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    No hay comentarios para mostrar con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        isOpen={isConfirmOpen}
        title="¿Eliminar este comentario del miniblog?"
        itemDetails={
          reviewToDelete && (
            <div className="space-y-2 text-xs bg-white p-3 rounded-xl border border-logo-pink/20">
              <div>
                <strong className="text-logo-brown">Autor:</strong>{' '}
                {reviewToDelete.usuario
                  ? `${reviewToDelete.usuario.nombre} ${reviewToDelete.usuario.apellido}`
                  : `Usuario #${reviewToDelete.usuario_id}`}
              </div>
              <div>
                <strong className="text-logo-brown">Calificación:</strong>{' '}
                {'★'.repeat(reviewToDelete.calificacion)}
              </div>
              <div className="italic text-gray-700">"{reviewToDelete.comentario}"</div>
            </div>
          )
        }
        confirmText="Sí, Eliminar Comentario"
        cancelText="Cancelar"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setIsConfirmOpen(false)
          setReviewToDelete(null)
        }}
      />
    </div>
  )
}
