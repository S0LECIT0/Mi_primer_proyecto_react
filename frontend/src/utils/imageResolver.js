import arequipe from '../assets/images/arequipe.jpg'
import cafe from '../assets/images/cafe.jpg'
import chocolate from '../assets/images/chocolate.jpg'
import durazno from '../assets/images/durazno.png'
import flan from '../assets/images/flan.jpg'
import fresa from '../assets/images/fresa.jpg'
import maracuya from '../assets/images/maracuya.jpg'
import oreo from '../assets/images/oreo.jpg'
import tiramisu from '../assets/images/tiramisu.png'
import treLeches from '../assets/images/tres_leches.jpg'

export const imagenesLocales = {
  arequipe,
  cafe,
  chocolate,
  durazno,
  flan,
  fresa,
  maracuya,
  oreo,
  tiramisu,
  tres_leches: treLeches
}

export function resolverImagen(url) {
  if (!url) return chocolate
  for (const key of Object.keys(imagenesLocales)) {
    if (url.includes(key)) return imagenesLocales[key]
  }
  if (url.startsWith('http')) return url
  return chocolate
}

export function formatPrecio(n) {
  return '$' + Number(n || 0).toLocaleString('es-CO') + ' COP'
}
