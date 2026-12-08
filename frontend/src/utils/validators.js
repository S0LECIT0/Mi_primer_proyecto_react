// Validadores compartidos en tiempo real (alineados con backend/app/schemas.py)

const REGEX_SOLO_LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/
const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const REGEX_SOLO_NUMEROS = /^[0-9]+$/

export function validatePersonName(value, label = 'Este campo') {
  const raw = value || ''
  const trimmed = raw.trim()
  if (!trimmed) return `${label} es obligatorio y no puede contener solo espacios.`
  if (/[0-9]/.test(raw)) return `${label} no puede contener números.`
  if (!REGEX_SOLO_LETRAS.test(raw)) return `${label} solo puede contener letras.`
  if (trimmed.length < 2) return `${label} debe tener al menos 2 caracteres.`
  return ''
}

export function validateEmail(value) {
  const trimmed = (value || '').trim()
  if (!trimmed) return 'El correo electrónico es obligatorio.'
  if (/\s/.test(trimmed)) return 'El correo electrónico no puede contener espacios.'
  if (!REGEX_EMAIL.test(trimmed)) {
    return 'Ingresa un correo válido (ej. usuario@dominio.com).'
  }
  return ''
}

export function validateDocument(value) {
  const raw = value || ''
  const trimmed = raw.trim()
  if (!trimmed) return 'El número de documento es obligatorio.'
  if (/\s/.test(raw)) return 'El número de documento no puede contener espacios.'
  if (!REGEX_SOLO_NUMEROS.test(trimmed)) {
    return 'El número de documento solo puede contener números (sin letras ni símbolos).'
  }
  if (trimmed.length < 6 || trimmed.length > 15) {
    return `El número de documento debe tener entre 6 y 15 números (llevas ${trimmed.length}).`
  }
  return ''
}

export function validatePhone(value, { required = false } = {}) {
  const raw = value || ''
  const trimmed = raw.trim()
  if (!trimmed) {
    return required ? 'El teléfono es obligatorio.' : ''
  }
  if (/\s/.test(raw)) return 'El teléfono no puede contener espacios.'
  if (!REGEX_SOLO_NUMEROS.test(trimmed)) {
    return 'El teléfono solo puede contener números (sin letras, espacios ni símbolos).'
  }
  if (trimmed.length !== 10) {
    return `El teléfono debe tener exactamente 10 números (llevas ${trimmed.length}).`
  }
  return ''
}

export function validateAddress(value, { required = false, minLen = 5 } = {}) {
  const trimmed = (value || '').trim()
  if (!trimmed) {
    return required ? 'La dirección es obligatoria.' : ''
  }
  if (trimmed.length < minLen || !/[a-zA-Z0-9]/.test(trimmed)) {
    return `Ingresa una dirección válida (mínimo ${minLen} caracteres).`
  }
  return ''
}

export function getPasswordChecks(password = '', { nombre = '', apellido = '' } = {}) {
  const hasMinLength = password.length >= 8
  const hasNoSpaces = password.length > 0 && !/\s/.test(password)
  const hasUpperCase = /[A-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const hasSpecialChar = /[*_\-.,]/.test(password)

  const pwLower = password.toLowerCase()
  const nombreTrim = nombre.trim().toLowerCase()
  const apellidoTrim = apellido.trim().toLowerCase()
  const notContainsName =
    (!nombreTrim || !pwLower.includes(nombreTrim)) &&
    (!apellidoTrim || !pwLower.includes(apellidoTrim))

  return {
    hasMinLength,
    hasNoSpaces,
    hasUpperCase,
    hasNumber,
    hasSpecialChar,
    notContainsName
  }
}

export function validateStrongPassword(
  password = '',
  { required = true, checkName = false, nombre = '', apellido = '' } = {}
) {
  if (!password) {
    return required ? 'La contraseña es obligatoria.' : ''
  }
  if (/\s/.test(password)) return 'La contraseña no puede contener espacios.'
  if (password.length < 8) return 'Debe tener al menos 8 caracteres.'
  if (!/[A-Z]/.test(password)) return 'Debe incluir al menos una letra mayúscula.'
  if (!/[0-9]/.test(password)) return 'Debe incluir al menos un número.'
  if (!/[*_\-.,]/.test(password)) {
    return 'Debe incluir al menos un carácter especial (* _ - . ,).'
  }
  if (checkName) {
    const { notContainsName } = getPasswordChecks(password, { nombre, apellido })
    if (!notContainsName) return 'No debe contener tu nombre ni tu apellido.'
  }
  return ''
}

export function validateConfirmPassword(password, confirmPassword, { required = true } = {}) {
  if (!confirmPassword) {
    return required ? 'Debes confirmar la contraseña.' : ''
  }
  if (password !== confirmPassword) {
    return 'Las contraseñas no coinciden.'
  }
  return ''
}

export function validateLoginPassword(password = '') {
  if (!password) return 'La contraseña es obligatoria.'
  if (/\s/.test(password)) return 'La contraseña no puede contener espacios.'
  if (password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.'
  return ''
}

export function inputBorderClass(showValidation, errorMsg) {
  if (!showValidation) return 'border-logo-pink/30 focus:border-logo-pink'
  return errorMsg
    ? 'border-rose-400 bg-rose-50/25 focus:border-rose-500'
    : 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
}
