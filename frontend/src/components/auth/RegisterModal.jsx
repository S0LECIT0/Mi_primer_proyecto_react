import React, { useState } from 'react'
import { authService } from '../../services/api'
import FieldMessage from '../FieldMessage'
import {
  validatePersonName,
  validateDocument,
  validateAddress,
  validatePhone,
  validateEmail,
  validateStrongPassword,
  validateConfirmPassword,
  getPasswordChecks,
  inputBorderClass
} from '../../utils/validators'

const INITIAL_FORM_DATA = {
  nombre: '',
  apellido: '',
  tipoDocumento: 'CC',
  numeroDocumento: '',
  direccion: '',
  telefono: '',
  correo: '',
  password: '',
  confirmPassword: '',
  aceptaTratamiento: false
}

export default function RegisterModal({ isOpen, onClose, onSuccessRegister }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA)
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [registroExitoso, setRegistroExitoso] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  if (!isOpen) return null

  // Validaciones en tiempo real (visibles debajo de cada campo)
  const errors = {
    nombre: validatePersonName(formData.nombre, 'El nombre'),
    apellido: validatePersonName(formData.apellido, 'El apellido'),
    numeroDocumento: validateDocument(formData.numeroDocumento),
    direccion: validateAddress(formData.direccion, { required: true, minLen: 5 }),
    telefono: validatePhone(formData.telefono, { required: true }),
    correo: validateEmail(formData.correo),
    password: validateStrongPassword(formData.password, {
      required: true,
      checkName: true,
      nombre: formData.nombre,
      apellido: formData.apellido
    }),
    confirmPassword: validateConfirmPassword(formData.password, formData.confirmPassword, {
      required: true
    }),
    aceptaTratamiento: formData.aceptaTratamiento
      ? ''
      : 'Debes aceptar la política de tratamiento de datos.'
  }

  const pwChecks = getPasswordChecks(formData.password, {
    nombre: formData.nombre,
    apellido: formData.apellido
  })

  const showField = (field) => Boolean(touched[field] || String(formData[field] || '').length > 0)

  const isFormValid = Object.values(errors).every((err) => err === '')

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
    setTouched((prev) => ({ ...prev, [name]: true }))
    if (serverError) setServerError('')
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    setTouched({
      nombre: true,
      apellido: true,
      numeroDocumento: true,
      direccion: true,
      telefono: true,
      correo: true,
      password: true,
      confirmPassword: true,
      aceptaTratamiento: true
    })

    if (!isFormValid) return

    setLoading(true)
    const correoTrim = formData.correo.trim().toLowerCase()
    const payload = {
      nombre: formData.nombre.trim(),
      apellido: formData.apellido.trim(),
      tipoDocumento: formData.tipoDocumento,
      numeroDocumento: formData.numeroDocumento.trim(),
      direccion: formData.direccion.trim(),
      telefono: formData.telefono.trim(),
      correo: correoTrim,
      password: formData.password
    }

    const apiRes = await authService.register(payload)
    setLoading(false)

    if (!apiRes.ok) {
      setServerError(apiRes.error || 'No fue posible completar el registro en el servidor.')
      return
    }

    setRegistroExitoso(true)
    setTimeout(() => {
      setRegistroExitoso(false)
      setFormData(INITIAL_FORM_DATA)
      setTouched({})
      onSuccessRegister?.(correoTrim)
      onClose()
    }, 1500)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-logo-brown/60 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-logo-pink/30 overflow-hidden my-6 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-gradient-to-r from-logo-cream via-white to-logo-pinkLight/40 p-5 sm:p-6 border-b border-logo-pink/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🧁</span>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-logo-brown leading-tight">
                Crear Cuenta de Cliente
              </h2>
              <p className="text-xs text-logo-brownLight font-light">
                Únete a Dulce Delicia y disfruta de pedidos rápidos y descuentos.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white hover:bg-logo-pink/20 text-logo-brown hover:text-logo-pinkHover flex items-center justify-center text-lg shadow-sm border border-logo-pink/20 transition-all focus:outline-none"
            aria-label="Cerrar modal"
          >
            ✕
          </button>
        </div>

        {serverError && (
          <div className="mx-6 mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3 animate-fadeIn">
            <span className="text-xl">⚠️</span>
            <div>
              <h4 className="font-bold">No fue posible registrar la cuenta</h4>
              <p className="text-xs text-rose-700">{serverError}</p>
            </div>
          </div>
        )}

        {registroExitoso && (
          <div className="mx-6 mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3 animate-fadeIn">
            <span className="text-2xl">🎉</span>
            <div>
              <h4 className="font-bold">¡Cuenta creada con éxito!</h4>
              <p className="text-xs text-emerald-700">Redirigiendo al inicio de sesión para que ingreses con tus datos...</p>
            </div>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-logo-brown mb-1">Nombre *</label>
              <input
                type="text"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                onBlur={() => handleBlur('nombre')}
                placeholder="Ej. Valentina"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                  showField('nombre'),
                  errors.nombre
                )}`}
              />
              <FieldMessage show={showField('nombre')} error={errors.nombre} successText="Nombre válido" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-logo-brown mb-1">Apellido *</label>
              <input
                type="text"
                name="apellido"
                value={formData.apellido}
                onChange={handleChange}
                onBlur={() => handleBlur('apellido')}
                placeholder="Ej. Restrepo"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                  showField('apellido'),
                  errors.apellido
                )}`}
              />
              <FieldMessage show={showField('apellido')} error={errors.apellido} successText="Apellido válido" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-logo-brown mb-1">Tipo de Documento *</label>
              <select
                name="tipoDocumento"
                value={formData.tipoDocumento}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-logo-pink/30 bg-white text-xs sm:text-sm outline-none focus:border-logo-pink"
              >
                <option value="CC">Cédula de Ciudadanía (C.C.)</option>
                <option value="CE">Cédula de Extranjería (C.E.)</option>
                <option value="TI">Tarjeta de Identidad (T.I.)</option>
                <option value="PAS">Pasaporte</option>
              </select>
            </div>

            <div className="sm:col-span-7">
              <label className="block text-xs font-semibold text-logo-brown mb-1">Número de Documento *</label>
              <input
                type="text"
                inputMode="numeric"
                name="numeroDocumento"
                value={formData.numeroDocumento}
                onChange={handleChange}
                onBlur={() => handleBlur('numeroDocumento')}
                placeholder="Ej. 1020304050"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                  showField('numeroDocumento'),
                  errors.numeroDocumento
                )}`}
              />
              <FieldMessage
                show={showField('numeroDocumento')}
                error={errors.numeroDocumento}
                successText="Documento válido"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-logo-brown mb-1">Dirección de Domicilio *</label>
              <input
                type="text"
                name="direccion"
                value={formData.direccion}
                onChange={handleChange}
                onBlur={() => handleBlur('direccion')}
                placeholder="Calle 10 # 43 - 20, Apto 301"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                  showField('direccion'),
                  errors.direccion
                )}`}
              />
              <FieldMessage
                show={showField('direccion')}
                error={errors.direccion}
                successText="Dirección válida"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-logo-brown mb-1">Teléfono de Contacto *</label>
              <input
                type="tel"
                inputMode="numeric"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                onBlur={() => handleBlur('telefono')}
                placeholder="3001234567"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                  showField('telefono'),
                  errors.telefono
                )}`}
              />
              <FieldMessage show={showField('telefono')} error={errors.telefono} successText="Teléfono válido" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-logo-brown mb-1">
              Correo Electrónico (será tu usuario) *
            </label>
            <input
              type="email"
              name="correo"
              value={formData.correo}
              onChange={handleChange}
              onBlur={() => handleBlur('correo')}
              placeholder="tuemail@ejemplo.com"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                showField('correo'),
                errors.correo
              )}`}
            />
            <FieldMessage show={showField('correo')} error={errors.correo} successText="Correo válido" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-logo-brown">Contraseña *</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-logo-pinkHover hover:underline font-medium"
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                onBlur={() => handleBlur('password')}
                placeholder="Mínimo 8 caracteres"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                  showField('password'),
                  errors.password
                )}`}
              />
              <FieldMessage
                show={showField('password')}
                error={errors.password}
                successText="Contraseña segura"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-logo-brown mb-1">Confirmar Contraseña *</label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={() => handleBlur('confirmPassword')}
                placeholder="Repite la contraseña"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm outline-none transition-all ${inputBorderClass(
                  showField('confirmPassword'),
                  errors.confirmPassword
                )}`}
              />
              <FieldMessage
                show={showField('confirmPassword')}
                error={errors.confirmPassword}
                successText="Las contraseñas coinciden"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-logo-cream/70 border border-logo-pink/20 space-y-1.5 text-xs">
            <span className="font-semibold text-logo-brown block mb-1">
              Requisitos de seguridad de la contraseña:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              <span className={`flex items-center gap-1.5 ${pwChecks.hasMinLength ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                {pwChecks.hasMinLength ? '✓' : '○'} Mínimo 8 caracteres
              </span>
              <span className={`flex items-center gap-1.5 ${pwChecks.hasNoSpaces ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                {pwChecks.hasNoSpaces ? '✓' : '○'} Sin espacios en blanco
              </span>
              <span className={`flex items-center gap-1.5 ${pwChecks.hasUpperCase ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                {pwChecks.hasUpperCase ? '✓' : '○'} Al menos 1 mayúscula
              </span>
              <span className={`flex items-center gap-1.5 ${pwChecks.hasNumber ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                {pwChecks.hasNumber ? '✓' : '○'} Al menos 1 número
              </span>
              <span className={`flex items-center gap-1.5 ${pwChecks.hasSpecialChar ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                {pwChecks.hasSpecialChar ? '✓' : '○'} Al menos 1 carácter especial (* _ - . ,)
              </span>
              <span className={`flex items-center gap-1.5 sm:col-span-2 ${pwChecks.notContainsName && formData.password.length > 0 ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                {pwChecks.notContainsName && formData.password.length > 0 ? '✓' : '○'} No incluye tu nombre ni apellido
              </span>
              <span className={`flex items-center gap-1.5 sm:col-span-2 ${!errors.confirmPassword && formData.confirmPassword.length > 0 ? 'text-emerald-600 font-medium' : 'text-gray-500'}`}>
                {!errors.confirmPassword && formData.confirmPassword.length > 0 ? '✓' : '○'} Coincide con la confirmación
              </span>
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-logo-brownLight">
              <input
                type="checkbox"
                name="aceptaTratamiento"
                checked={formData.aceptaTratamiento}
                onChange={handleChange}
                className="mt-0.5 rounded text-logo-pink focus:ring-logo-pink"
              />
              <span>
                Acepto la política obligatoria de tratamiento de datos personales para la gestión de mis pedidos y cuenta de cliente en Dulce Delicia.
              </span>
            </label>
            <FieldMessage show={Boolean(touched.aceptaTratamiento)} error={errors.aceptaTratamiento} />
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-logo-pink/20">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs sm:text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={registroExitoso || loading}
              className={`w-full sm:w-auto px-7 py-2.5 rounded-full text-white text-xs sm:text-sm font-semibold shadow-md transition-all ${
                isFormValid && !loading
                  ? 'bg-logo-pink hover:bg-logo-pinkHover hover:shadow-lg transform hover:-translate-y-0.5 cursor-pointer'
                  : 'bg-logo-pink/70 hover:bg-logo-pink cursor-pointer'
              }`}
            >
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
