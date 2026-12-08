import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import ConfirmModal from './admin/ConfirmModal'
import FieldMessage from './FieldMessage'
import { authService, reviewService } from '../services/api'
import { inputBorderClass } from '../utils/validators'

const MAX_CHARS = 250

const STAR_LABELS = {
  1: 'Malo',
  2: 'Regular',
  3: 'Bueno',
  4: 'Muy bueno',
  5: 'Excelente'
}

export default function MiniBlog({ maxItems = null, showViewAllLink = false }) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [calificacion, setCalificacion] = useState(5)
  const [hoverStar, setHoverStar] = useState(0)
  const [comentario, setComentario] = useState('')
  const [commentTouched, setCommentTouched] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [starFilter, setStarFilter] = useState(0) // 0 = todas
  const [reviewToDelete, setReviewToDelete] = useState(null)
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false)

  const session = authService.getCurrentSession()
  const isLoggedIn = Boolean(session && (session.access_token || session.token))

  const loadReviews = useCallback(async () => {
    setLoading(true)
    const res = await reviewService.getAll()
    if (res.ok && Array.isArray(res.data)) {
      setReviews(res.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadReviews()
  }, [loadReviews])

  const commentTrim = comentario.trim()
  const commentError = !commentTrim
    ? 'Escribe tu experiencia (no puede estar vacío ni ser solo espacios).'
    : commentTrim.length < 3
    ? 'Escribe al menos 3 caracteres para compartir tu experiencia.'
    : commentTrim.length > MAX_CHARS
    ? `El comentario no puede superar los ${MAX_CHARS} caracteres.`
    : ''
  const showCommentState = Boolean(commentTouched || comentario.length > 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setCommentTouched(true)

    if (commentError) {
      setErrorMsg(commentError)
      return
    }

    setSubmitting(true)
    const res = await reviewService.create({
      calificacion,
      comentario: commentTrim
    })
    setSubmitting(false)

    if (!res.ok) {
      setErrorMsg(res.error || 'No se pudo publicar tu comentario. Inicia sesión e inténtalo de nuevo.')
      return
    }

    setReviews((prev) => [res.data, ...prev])
    setComentario('')
    setCommentTouched(false)
    setCalificacion(5)
    setSuccessMsg('¡Gracias por compartir tu experiencia con Dulce Delicia!')
  }

  const handleRequestDelete = (review) => {
    setReviewToDelete(review)
    setIsConfirmDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!reviewToDelete) return
    setErrorMsg('')
    setSuccessMsg('')
    const targetId = reviewToDelete.id
    setIsConfirmDeleteOpen(false)

    const res = await reviewService.delete(targetId)
    setReviewToDelete(null)
    if (!res.ok) {
      setErrorMsg(res.error || 'No fue posible eliminar el comentario.')
      return
    }
    setReviews((prev) => prev.filter((r) => r.id !== targetId))
    setSuccessMsg('Comentario eliminado correctamente.')
  }

  const filteredReviews = starFilter > 0
    ? reviews.filter((r) => r.calificacion === starFilter)
    : reviews

  const displayedReviews = maxItems ? filteredReviews.slice(0, maxItems) : filteredReviews

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.calificacion, 0) / reviews.length).toFixed(1)
    : null

  return (
    <div className="space-y-8">
      {/* Cabecera con resumen de calificación */}
      <div className="text-center space-y-2">
        <span className="inline-block px-3.5 py-1 rounded-full bg-logo-pink/20 text-logo-brown text-[11px] font-bold tracking-widest uppercase">
          Miniblog de Experiencias
        </span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-logo-brown">
          Lo que Dicen Nuestros Clientes
        </h2>
        <div className="w-12 h-1 bg-logo-pink mx-auto my-2 rounded-full" />
        {avgRating ? (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-logo-pink/25 shadow-xs text-xs text-logo-brown">
            <span className="text-yellow-400 text-sm">★</span>
            <span className="font-bold">{avgRating} / 5.0</span>
            <span className="text-logo-brownLight">
              ({reviews.length} {reviews.length === 1 ? 'experiencia real' : 'experiencias reales'})
            </span>
          </div>
        ) : (
          <p className="text-sm text-logo-brownLight">
            Comparte tu experiencia probando nuestros postres artesanales.
          </p>
        )}
      </div>

      {/* Formulario para usuarios reales autenticados */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-logo-pink/25 shadow-sm max-w-2xl mx-auto">
        {isLoggedIn ? (
          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-logo-pink/25 text-logo-brown font-bold flex items-center justify-center text-xs shrink-0">
                  {session?.nombre?.[0] || 'U'}
                </div>
                <div>
                  <p className="text-xs font-bold text-logo-brown">
                    {session?.nombre} {session?.apellido}
                  </p>
                  <p className="text-[11px] text-logo-brownLight">Cuéntanos cómo fue tu experiencia</p>
                </div>
              </div>

              {/* Selector de estrellas */}
              <div className="flex items-center gap-1" aria-label="Calificación con estrellas">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoverStar || calificacion)
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setCalificacion(star)}
                      onMouseEnter={() => setHoverStar(star)}
                      onMouseLeave={() => setHoverStar(0)}
                      aria-label={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
                      className={`text-2xl leading-none transition-transform hover:scale-110 cursor-pointer ${
                        active ? 'text-yellow-400' : 'text-gray-300'
                      }`}
                    >
                      ★
                    </button>
                  )
                })}
                <span className="ml-2 text-xs font-semibold text-logo-brownLight min-w-[68px]">
                  {STAR_LABELS[hoverStar || calificacion]}
                </span>
              </div>
            </div>

            <div>
              <textarea
                rows={3}
                maxLength={MAX_CHARS}
                value={comentario}
                onChange={(e) => {
                  setComentario(e.target.value.slice(0, MAX_CHARS))
                  setCommentTouched(true)
                  if (errorMsg) setErrorMsg('')
                  if (successMsg) setSuccessMsg('')
                }}
                onBlur={() => setCommentTouched(true)}
                placeholder="¿Qué postre probaste? ¿Qué te pareció el sabor y la atención? (máximo 250 caracteres)"
                className={`w-full px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm outline-none bg-logo-vanilla/30 resize-none transition-all ${inputBorderClass(
                  showCommentState,
                  commentError
                )}`}
              />
              <FieldMessage show={showCommentState} error={commentError} successText="Listo para publicar" />
              <div className="flex items-center justify-between mt-1.5 px-1">
                <span className="text-[11px] text-logo-brownLight">
                  Máximo {MAX_CHARS} caracteres
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    comentario.length >= MAX_CHARS
                      ? 'text-rose-600'
                      : comentario.length >= 210
                      ? 'text-amber-600'
                      : 'text-logo-brownLight'
                  }`}
                >
                  {comentario.length} / {MAX_CHARS}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                <span>✅</span>
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 rounded-full bg-logo-brown hover:bg-logo-pinkHover text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Publicando...' : 'Publicar Experiencia ✨'}
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center space-y-3 py-2">
            <p className="text-xs sm:text-sm text-logo-brownLight">
              Solo los clientes registrados pueden dejar una reseña con estrellas en nuestro miniblog.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-logo-pink hover:bg-logo-pinkHover text-white text-xs sm:text-sm font-semibold shadow-sm transition-all"
            >
              <span>👤</span>
              <span>Inicia sesión o regístrate para comentar</span>
            </Link>
          </div>
        )}
      </div>

      {/* Filtro por estrellas (solo en vista completa cuando hay reseñas) */}
      {!maxItems && reviews.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setStarFilter(0)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              starFilter === 0
                ? 'bg-logo-brown text-white border-logo-brown'
                : 'bg-white text-logo-brownLight border-logo-pink/30 hover:border-logo-brown'
            }`}
          >
            Todas ({reviews.length})
          </button>
          {[5, 4, 3, 2, 1].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStarFilter(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                starFilter === s
                  ? 'bg-logo-brown text-white border-logo-brown'
                  : 'bg-white text-logo-brownLight border-logo-pink/30 hover:border-logo-brown'
              }`}
            >
              {s} ★
            </button>
          ))}
        </div>
      )}

      {/* Lista de experiencias reales */}
      {loading ? (
        <div className="text-center py-8 text-xs sm:text-sm text-logo-brownLight">
          Cargando experiencias de clientes...
        </div>
      ) : displayedReviews.length === 0 ? (
        <div className="text-center py-10 bg-white/70 rounded-3xl border border-logo-pink/20 max-w-xl mx-auto px-4">
          <span className="text-3xl block mb-2">💬</span>
          <p className="text-sm font-semibold text-logo-brown">
            {starFilter > 0
              ? `Aún no hay experiencias con ${starFilter} ${starFilter === 1 ? 'estrella' : 'estrellas'}.`
              : 'Sé el primero en compartir tu experiencia con Dulce Delicia.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {displayedReviews.map((r) => {
            const autorNombre = r.usuario
              ? `${r.usuario.nombre} ${r.usuario.apellido}`
              : 'Cliente Dulce Delicia'
            const inicial = r.usuario?.nombre?.[0]?.toUpperCase() || 'C'
            const fecha = r.fecha_creacion
              ? new Date(r.fecha_creacion).toLocaleDateString('es-CO', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })
              : ''
            const isAdmin = session?.rol === 'Administrador' || session?.rol_id === 1
            const canDelete = isLoggedIn && (session?.id === r.usuario_id || isAdmin)

            return (
              <article
                key={r.id}
                className="bg-white rounded-2xl p-5 border border-logo-pink/20 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex gap-0.5" aria-label={`${r.calificacion} de 5 estrellas`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <span
                          key={s}
                          className={`text-sm ${s <= r.calificacion ? 'text-yellow-400' : 'text-gray-200'}`}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleRequestDelete(r)}
                        title="Eliminar comentario"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 px-2 py-0.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                      >
                        <span>🗑️</span>
                        <span>Eliminar</span>
                      </button>
                    )}
                  </div>

                  <p className="text-sm text-logo-brownLight leading-relaxed italic break-words">
                    "{r.comentario}"
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-logo-pink/15">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-logo-pink/20 text-logo-brown font-bold flex items-center justify-center text-[11px]">
                      {inicial}
                    </div>
                    <span className="text-xs font-bold text-logo-brown">{autorNombre}</span>
                  </div>
                  {fecha && <span className="text-[11px] text-logo-brownLight/75">{fecha}</span>}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {showViewAllLink && reviews.length > (maxItems || 0) && (
        <div className="text-center">
          <Link
            to="/experiencias"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border-2 border-logo-brown text-logo-brown text-xs sm:text-sm font-semibold hover:bg-logo-brown hover:text-white transition-all"
          >
            Ver todas las experiencias ({reviews.length}) →
          </Link>
        </div>
      )}

      <ConfirmModal
        isOpen={isConfirmDeleteOpen}
        title="¿Eliminar este comentario del miniblog?"
        itemDetails={
          reviewToDelete && (
            <div className="space-y-1.5 text-xs bg-white p-3 rounded-xl border border-logo-pink/20">
              <div>
                <strong className="text-logo-brown">Autor:</strong>{' '}
                {reviewToDelete.usuario
                  ? `${reviewToDelete.usuario.nombre} ${reviewToDelete.usuario.apellido}`
                  : 'Cliente Dulce Delicia'}
              </div>
              <div>
                <strong className="text-logo-brown">Calificación:</strong>{' '}
                {'★'.repeat(reviewToDelete.calificacion)}
              </div>
              <div className="italic text-gray-700 break-words">"{reviewToDelete.comentario}"</div>
            </div>
          )
        }
        confirmText="Sí, Eliminar Comentario"
        cancelText="Cancelar y Mantener"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setIsConfirmDeleteOpen(false)
          setReviewToDelete(null)
        }}
      />
    </div>
  )
}
