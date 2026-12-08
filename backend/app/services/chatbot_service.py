import unicodedata
from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from app.config import settings
from app.models import Producto, Servicio, Pedido, Usuario


EMPRESA_INFO = {
    "nombre": "Dulce Delicia Repostería Artesanal",
    "descripcion": (
        "Somos una pastelería artesanal especializada en tortas personalizadas, cheesecakes, "
        "postres tradicionales y creaciones de café y chocolate elaboradas con ingredientes 100% frescos."
    ),
    "horarios": "Lunes a Sábado: 8:00 AM - 7:30 PM | Domingos y Festivos: 9:00 AM - 5:00 PM",
    "ubicacion": "Avenida Primavera #124, Barrio El Rosedal, Medellín (Antioquia)",
    "contacto": "WhatsApp: +57 312 795 4956 / +57 317 360 8064 | Correo: pedidos@dulcedelicia.com",
    "metodos_pago": [
        "Pasarela Electrónica Wompi (Tarjeta de Crédito/Débito, PSE, Nequi, Bancolombia)",
        "Pago Contraentrega (Efectivo o transferencia al recibir)",
    ],
    "envio": (
        f"Domicilio estándar de ${int(settings.DEFAULT_SHIPPING_COST):,} COP. "
        f"¡Envío GRATIS en compras desde ${int(settings.FREE_SHIPPING_THRESHOLD):,} COP!"
    ),
    "proceso_compra": [
        "1. Explora el catálogo de Productos o Servicios y elige los que deseas.",
        "2. Agrégalos al Carrito de Compras y haz clic en 'Finalizar compra'.",
        "3. Completa tus datos de entrega en el Checkout (dirección, ciudad y departamento).",
        "4. Realiza el pago en la pasarela Wompi o selecciona Contraentrega.",
        "5. Haz seguimiento en tiempo real desde 'Mis Pedidos'.",
    ],
    "faqs": [
        {
            "pregunta": "¿Cuánto cuesta el envío?",
            "respuesta": f"El envío tiene un costo de ${int(settings.DEFAULT_SHIPPING_COST):,} COP y es GRATIS en compras iguales o superiores a ${int(settings.FREE_SHIPPING_THRESHOLD):,} COP.",
        },
        {
            "pregunta": "¿Con cuánta anticipación debo pedir una torta personalizada o mesa dulce?",
            "respuesta": "Las tortas personalizadas requieren mínimo 48 horas de anticipación y las mesas dulces 5 días.",
        },
        {
            "pregunta": "¿Cómo debo conservar los postres?",
            "respuesta": "Nuestros postres fríos y cheesecakes deben mantenerse refrigerados entre 2°C y 6°C y consumirse preferiblemente dentro de las primeras 48 horas.",
        },
    ],
    "opciones_rapidas": [
        "Ver productos disponibles",
        "Servicios para eventos",
        "Horarios y ubicación",
        "Métodos de pago",
        "¿Cómo comprar?",
        "Estado de mi pedido",
    ],
}


def _normalize(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    stripped = "".join(c for c in nfkd if not unicodedata.combining(c))
    return stripped.lower().strip()


def _format_cop(amount: float) -> str:
    return f"${int(round(float(amount))):,} COP".replace(",", ".")


def get_public_info() -> dict:
    return EMPRESA_INFO


def process_chat_query(
    message: str,
    db: Session,
    current_user: Optional[Usuario] = None,
) -> dict:
    norm = _normalize(message)
    if not norm:
        return {
            "reply": "Por favor escribe una pregunta o selecciona una de las opciones rápidas para ayudarte.",
            "understood": False,
            "suggestions": EMPRESA_INFO["opciones_rapidas"],
        }

    # 1. Saludos
    if any(w in norm for w in ("hola", "buenos dias", "buenas tardes", "buenas noches", "saludos", "hey")):
        saludo_nombre = f" {current_user.nombre}" if current_user else ""
        return {
            "reply": (
                f"¡Hola{saludo_nombre}! 👋 Soy el asistente virtual de Dulce Delicia. "
                "Puedo informarte sobre nuestros postres, precios, servicios para eventos, horarios, "
                "métodos de pago o el estado de tu pedido. ¿Qué deseas consultar?"
            ),
            "understood": True,
            "suggestions": EMPRESA_INFO["opciones_rapidas"],
        }

    # 2. Agradecimientos / Despedida
    if any(w in norm for w in ("gracias", "muchas gracias", "adios", "chao", "hasta luego")):
        return {
            "reply": "¡Con mucho gusto! 🧁 Si necesitas algo más para endulzar tu día, aquí estaré.",
            "understood": True,
            "suggestions": ["Ver productos disponibles", "Servicios para eventos"],
        }

    # 3. Estado de pedidos (consulta autenticada)
    if any(w in norm for w in ("pedido", "pedidos", "orden", "compra", "envio mio", "seguimiento", "estado de mi")):
        if not current_user:
            return {
                "reply": (
                    "Para consultar el estado de tus pedidos debes iniciar sesión en tu cuenta. 🔐 "
                    "Una vez autenticado, vuelve a preguntarme por tu pedido o visita la sección 'Mis Pedidos'."
                ),
                "understood": True,
                "suggestions": ["¿Cómo comprar?", "Métodos de pago", "Horarios y ubicación"],
            }

        pedidos = (
            db.query(Pedido)
            .options(joinedload(Pedido.pagos))
            .filter(Pedido.usuario_id == current_user.id)
            .order_by(Pedido.fecha_pedido.desc())
            .limit(3)
            .all()
        )
        if not pedidos:
            return {
                "reply": (
                    f"{current_user.nombre}, aún no tienes pedidos registrados en tu cuenta. "
                    "Puedes explorar nuestro catálogo de productos y realizar tu primera compra cuando gustes."
                ),
                "understood": True,
                "suggestions": ["Ver productos disponibles", "¿Cómo comprar?"],
            }

        lineas = []
        for p in pedidos:
            pago_est = "Sin registro en pasarela"
            if p.pagos:
                ultimo_pago = sorted(p.pagos, key=lambda x: x.id, reverse=True)[0]
                pago_est = f"Pago {ultimo_pago.estado}"
            else:
                pago_est = p.metodo_pago
            lineas.append(f"• Pedido #{p.id}: Estado '{p.estado}' | Total {_format_cop(p.total)} | {pago_est}")

        return {
            "reply": (
                f"Estos son tus pedidos más recientes, {current_user.nombre}:\n"
                + "\n".join(lineas)
                + "\nPuedes ver el detalle completo en 'Mis Pedidos'."
            ),
            "understood": True,
            "suggestions": ["Ver productos disponibles", "Horarios y ubicación"],
        }

    # 4. Coincidencia específica con algún producto del catálogo
    productos = db.query(Producto).filter(Producto.activo == True).order_by(Producto.id.asc()).all()
    matched_products: List[Producto] = []
    for prod in productos:
        prod_norm = _normalize(prod.nombre)
        palabras_clave = [w for w in prod_norm.split() if len(w) > 3]
        if prod_norm in norm or any(k in norm for k in palabras_clave):
            matched_products.append(prod)

    if matched_products:
        detalles = []
        for p in matched_products[:3]:
            disp = f"{p.stock} unidades disponibles" if p.stock > 0 else "Agotado"
            porc = f" | {p.porciones}" if p.porciones else ""
            detalles.append(
                f"🍰 {p.nombre}: {_format_cop(p.precio)} ({disp}{porc}). {p.descripcion}"
            )
        return {
            "reply": "Esto es lo que encontré en nuestro menú:\n" + "\n".join(detalles),
            "understood": True,
            "suggestions": ["Ver productos disponibles", "¿Cómo comprar?", "Métodos de pago"],
        }

    # 5. Catálogo general / precios / productos disponibles
    if any(w in norm for w in ("producto", "postre", "torta", "tarta", "cheesecake", "menu", "catalogo", "precio", "cuesta", "disponible")):
        disponibles = [p for p in productos if p.stock > 0]
        resumen = [f"• {p.nombre} — {_format_cop(p.precio)} ({p.stock} disp.)" for p in disponibles[:6]]
        extra = f"\n(...y {len(disponibles) - 6} postres más en la sección Productos)." if len(disponibles) > 6 else ""
        return {
            "reply": (
                f"Actualmente tenemos {len(disponibles)} postres artesanales disponibles:\n"
                + "\n".join(resumen)
                + extra
            ),
            "understood": True,
            "suggestions": ["Servicios para eventos", "¿Cómo comprar?", "Métodos de pago"],
        }

    # 6. Servicios ofrecidos
    if any(w in norm for w in ("servicio", "evento", "personalizada", "mesa dulce", "catering", "ancheta", "cotizacion", "contratar")):
        servicios = db.query(Servicio).filter(Servicio.activo == True).order_by(Servicio.id.asc()).all()
        resumen_s = [
            f"• {s.nombre} — {_format_cop(s.precio)} ({s.duracion_estimada or 'Programado'}). {s.condiciones}"
            for s in servicios[:4]
        ]
        return {
            "reply": (
                "Ofrecemos los siguientes servicios especiales (puedes contratarlos desde la página Servicios):\n"
                + "\n".join(resumen_s)
            ),
            "understood": True,
            "suggestions": ["¿Cómo comprar?", "Horarios y ubicación", "Contacto"],
        }

    # 7. Horarios, ubicación y contacto
    if any(w in norm for w in ("horario", "hora", "abierto", "abren", "cierran", "ubicacion", "direccion", "donde", "medellin", "contacto", "telefono", "whatsapp", "correo", "email")):
        return {
            "reply": (
                f"📍 Ubicación: {EMPRESA_INFO['ubicacion']}\n"
                f"⏰ Horarios: {EMPRESA_INFO['horarios']}\n"
                f"📞 Contacto: {EMPRESA_INFO['contacto']}"
            ),
            "understood": True,
            "suggestions": ["Ver productos disponibles", "Métodos de pago", "¿Cómo comprar?"],
        }

    # 8. Métodos de pago y envíos
    if any(w in norm for w in ("pago", "pagar", "wompi", "tarjeta", "nequi", "pse", "bancolombia", "contraentrega", "efectivo", "envio", "domicilio")):
        return {
            "reply": (
                "💳 Métodos de pago disponibles:\n"
                + "\n".join(f"• {m}" for m in EMPRESA_INFO["metodos_pago"])
                + f"\n\n🚚 Envío: {EMPRESA_INFO['envio']}"
            ),
            "understood": True,
            "suggestions": ["¿Cómo comprar?", "Ver productos disponibles"],
        }

    # 9. Proceso de compra
    if any(w in norm for w in ("comprar", "como compro", "proceso", "carrito", "checkout", "pasos")):
        return {
            "reply": "Comprar en Dulce Delicia es muy sencillo:\n" + "\n".join(EMPRESA_INFO["proceso_compra"]),
            "understood": True,
            "suggestions": ["Ver productos disponibles", "Métodos de pago", "Estado de mi pedido"],
        }

    # 10. Información general de la empresa / Quiénes somos
    if any(w in norm for w in ("empresa", "dulce delicia", "quienes son", "nosotros", "historia", "pasteleria")):
        return {
            "reply": f"🎂 {EMPRESA_INFO['nombre']}: {EMPRESA_INFO['descripcion']} Estamos en {EMPRESA_INFO['ubicacion']}.",
            "understood": True,
            "suggestions": ["Ver productos disponibles", "Servicios para eventos", "Horarios y ubicación"],
        }

    # 11. Preguntas frecuentes (conservación, anticipación, gluten)
    if any(w in norm for w in ("frecuente", "faq", "duda", "conservar", "nevera", "gluten", "anticipacion")):
        faqs_txt = "\n".join(f"• {f['pregunta']} → {f['respuesta']}" for f in EMPRESA_INFO["faqs"])
        return {
            "reply": "Aquí tienes nuestras preguntas frecuentes:\n" + faqs_txt,
            "understood": True,
            "suggestions": ["Ver productos disponibles", "Servicios para eventos"],
        }

    # Fallback cuando no se comprende la consulta
    return {
        "reply": (
            "Lo siento, no logré comprender exactamente tu consulta. 😅 "
            "Puedes preguntarme sobre nuestros postres, precios, servicios para eventos, "
            "horarios, ubicación, métodos de pago, proceso de compra o el estado de tus pedidos."
        ),
        "understood": False,
        "suggestions": EMPRESA_INFO["opciones_rapidas"],
    }
