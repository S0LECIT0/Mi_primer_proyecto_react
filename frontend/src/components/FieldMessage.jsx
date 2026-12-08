import React from 'react'

export default function FieldMessage({ show, error, successText = '' }) {
  if (!show) return null
  if (error) {
    return (
      <p className="text-[11px] text-rose-600 mt-1 font-medium leading-snug">
        ⚠️ {error}
      </p>
    )
  }
  if (successText) {
    return (
      <p className="text-[11px] text-emerald-600 mt-1 font-medium leading-snug">
        ✓ {successText}
      </p>
    )
  }
  return null
}
