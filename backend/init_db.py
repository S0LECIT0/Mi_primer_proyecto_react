"""
Script de inicialización y carga de datos semilla en Neon Tech / PostgreSQL o SQLite
Uso:
  python init_db.py
"""

from datetime import datetime
from app.database import ensure_schema_updates, SessionLocal
from app.models import (
    Rol,
    Permiso,
    Usuario,
    Direccion,
    Categoria,
    Producto,
    Servicio,
    Pedido,
    DetallePedido,
    Pago,
    Transaccion,
    Resena,
    Notificacion,
)
from app.security import get_password_hash


PRODUCTOS_SEMILLA = [
    {
        "id": 1,
        "nombre": "Torta Suprema de Arequipe",
        "descripcion": "Esponjoso bizcocho artesanal bañado con suave dulce de leche casero y delicada cubierta de crema chantilly.",
        "caracteristicas": "Peso aprox: 900g | Conservación: Refrigerado (2°C - 6°C) | Ingredientes: Harina artesanal, huevos de campo, arequipe casero y crema chantilly | Alérgenos: Gluten, lácteos, huevo.",
        "porciones": "8 - 10 porciones",
        "etiquetas": "Tradicional,Arequipe,Para Compartir,Artesanal",
        "precio": 45000.00,
        "stock": 15,
        "categoria_id": 3,
        "imagen_url": "/src/assets/images/arequipe.jpg",
    },
    {
        "id": 2,
        "nombre": "Tarta Helada de Café Moka",
        "descripcion": "Base crocante rellena de mousse aromatizada con granos de café de origen y virutas de chocolate semiamargo.",
        "caracteristicas": "Peso aprox: 850g | Conservación: Refrigerado/Frío | Ingredientes: Café especial colombiano, cacao semiamargo 55%, galleta mantequilla | Alérgenos: Gluten, lácteos.",
        "porciones": "8 porciones",
        "etiquetas": "Frío,Café,Chocolate,Gourmet",
        "precio": 48000.00,
        "stock": 12,
        "categoria_id": 4,
        "imagen_url": "/src/assets/images/cafe.jpg",
    },
    {
        "id": 3,
        "nombre": "Delicia de Chocolate Belga",
        "descripcion": "Intensa tarta horneada con el más fino chocolate al 70%, centro húmedo fundente y ganache brillante.",
        "caracteristicas": "Peso aprox: 950g | Conservación: Ambiente fresco o refrigerado | Ingredientes: Chocolate belga 70% cacao, mantequilla pura, cacao alcalino | Alérgenos: Gluten, lácteos, huevo.",
        "porciones": "8 - 10 porciones",
        "etiquetas": "Chocolate,Horneado,Para Compartir,Gourmet",
        "precio": 52000.00,
        "stock": 20,
        "categoria_id": 4,
        "imagen_url": "/src/assets/images/chocolate.jpg",
    },
    {
        "id": 4,
        "nombre": "Cheesecake Suave de Durazno",
        "descripcion": "Cremosa base de queso crema horneado sobre galleta crujiente, coronado con duraznos en almíbar.",
        "caracteristicas": "Peso aprox: 900g | Conservación: Refrigerado | Ingredientes: Queso crema premium, duraznos seleccionados en almíbar ligero, base de galleta | Alérgenos: Gluten, lácteos, huevo.",
        "porciones": "8 - 10 porciones",
        "etiquetas": "Frutal,Frío,Cheesecake,Para Compartir",
        "precio": 50000.00,
        "stock": 14,
        "categoria_id": 2,
        "imagen_url": "/src/assets/images/durazno.png",
    },
    {
        "id": 5,
        "nombre": "Flan Tradicional de la Casa",
        "descripcion": "Clásico flan casero preparado al baño de maría, textura sedosa, perfumado con vainilla y caramelo.",
        "caracteristicas": "Peso aprox: 750g | Conservación: Refrigerado | Ingredientes: Leche fresca, vainilla natural, huevos y caramelo artesanal | Sin harina de trigo | Alérgenos: Lácteos, huevo.",
        "porciones": "6 - 8 porciones",
        "etiquetas": "Sin Gluten,Tradicional,Frío,Clásico",
        "precio": 35000.00,
        "stock": 18,
        "categoria_id": 3,
        "imagen_url": "/src/assets/images/flan.jpg",
    },
    {
        "id": 6,
        "nombre": "Copa Tentación de Fresas",
        "descripcion": "Capas armoniosas de bizcochuelo tierno, crema batida dulce y fresas frescas seleccionadas.",
        "caracteristicas": "Peso aprox: 600g | Conservación: Refrigerado (consumir en 48h) | Ingredientes: Fresas frescas de temporada, crema chantilly y bizcocho de vainilla | Alérgenos: Gluten, lácteos, huevo.",
        "porciones": "4 - 6 porciones",
        "etiquetas": "Frutal,Frío,Fresas,Individual y Pareja",
        "precio": 38000.00,
        "stock": 22,
        "categoria_id": 2,
        "imagen_url": "/src/assets/images/fresa.jpg",
    },
    {
        "id": 7,
        "nombre": "Tarta Exótica de Maracuyá",
        "descripcion": "Equilibrio perfecto entre acidez y dulzura con mousse aireado de maracuyá y reducción de pulpa.",
        "caracteristicas": "Peso aprox: 850g | Conservación: Refrigerado | Ingredientes: Pulpa 100% natural de maracuyá, leche condensada, crema y galleta crocante | Alérgenos: Gluten, lácteos.",
        "porciones": "8 porciones",
        "etiquetas": "Frutal,Frío,Tropical,Para Compartir",
        "precio": 46000.00,
        "stock": 16,
        "categoria_id": 2,
        "imagen_url": "/src/assets/images/maracuya.jpg",
    },
    {
        "id": 8,
        "nombre": "Tarta Cremosa de Galletas Oreo",
        "descripcion": "Postre frío y cremoso elaborado con trozos abundantes de galleta negra y suave crema de vainilla.",
        "caracteristicas": "Peso aprox: 900g | Conservación: Refrigerado | Ingredientes: Galletas Oreo originales, queso crema suave, crema batida | Alérgenos: Gluten, lácteos, soya.",
        "porciones": "8 - 10 porciones",
        "etiquetas": "Frío,Chocolate,Favorito Juvenil,Para Compartir",
        "precio": 49000.00,
        "stock": 19,
        "categoria_id": 2,
        "imagen_url": "/src/assets/images/oreo.jpg",
    },
    {
        "id": 9,
        "nombre": "Tiramisú Clásico Italiano",
        "descripcion": "Capas tradicionales humedecidas en infusión de espresso, crema de mascarpone y fino cacao.",
        "caracteristicas": "Peso aprox: 850g | Conservación: Refrigerado | Ingredientes: Queso mascarpone, bizcochos savoiardi, espresso recién molido y cacao puro | Alérgenos: Gluten, lácteos, huevo.",
        "porciones": "8 porciones",
        "etiquetas": "Café,Frío,Gourmet,Italiano",
        "precio": 54000.00,
        "stock": 10,
        "categoria_id": 4,
        "imagen_url": "/src/assets/images/tiramisu.png",
    },
    {
        "id": 10,
        "nombre": "Pastel Tres Leches Tradicional",
        "descripcion": "Bizcochuelo artesanal esponjoso embebido en nuestra mezcla de tres leches y merengue italiano.",
        "caracteristicas": "Peso aprox: 950g | Conservación: Refrigerado | Ingredientes: Tres leches casero, bizcochuelo aireado y merengue flameado | Alérgenos: Gluten, lácteos, huevo.",
        "porciones": "8 - 10 porciones",
        "etiquetas": "Tradicional,Clásico,Para Compartir,Frío",
        "precio": 42000.00,
        "stock": 17,
        "categoria_id": 3,
        "imagen_url": "/src/assets/images/tres_leches.jpg",
    },
]

SERVICIOS_SEMILLA = [
    {
        "nombre": "Diseño de Torta Personalizada",
        "descripcion": "Creamos tortas temáticas a medida para cumpleaños, aniversarios, bodas o celebraciones especiales, eligiendo sabor de bizcocho, relleno y decoración artesanal.",
        "caracteristicas": "Incluye asesoría de diseño y sabor | Opciones de 15 a 60 porciones | Decoración en buttercream, ganache o fondant artesanal | Tarjeta dedicatoria incluida.",
        "condiciones": "Solicitar con mínimo 48 horas de anticipación. Se requiere confirmación del diseño y sabor antes de iniciar la preparación. Cobertura de entrega en Área Metropolitana de Medellín.",
        "precio": 95000.00,
        "precio_referencial": "Desde $95.000 COP (15 porciones)",
        "duracion_estimada": "48 - 72 horas de elaboración",
        "imagen_url": "/src/assets/images/arequipe.jpg",
    },
    {
        "nombre": "Mesa Dulce para Eventos (25 Personas)",
        "descripcion": "Montaje completo de estación dulce artesanal con variedad de mini tartaletas, shots de tres leches, flanes, trufas de chocolate y topper decorativo.",
        "caracteristicas": "50 bocados dulces variados (2 por invitado) | Presentación en bases elegantes | Etiquetas personalizadas del evento | Montaje en el lugar del evento.",
        "condiciones": "Reserva con mínimo 5 días de anticipación. El montaje se realiza 1 hora antes del evento en Medellín y Valle de Aburrá. Vajilla decorativa en préstamo por 24 horas.",
        "precio": 240000.00,
        "precio_referencial": "$240.000 COP paquete base",
        "duracion_estimada": "Evento de hasta 4 horas",
        "imagen_url": "/src/assets/images/fresa.jpg",
    },
    {
        "nombre": "Catering Corporativo de Café & Postres",
        "descripcion": "Servicio ideal para reuniones ejecutivas, capacitaciones y eventos empresariales con porciones individuales listas para servir y empaque higiénico.",
        "caracteristicas": "20 porciones gourmet surtidas (tiramisú, chocolate belga y maracuyá) | Empaque individual biodegradable | Facturación electrónica disponible | Puntualidad garantizada.",
        "condiciones": "Solicitudes con mínimo 24 horas hábiles de anticipación. Aplica para pedidos desde 20 porciones en adelante dentro de zona urbana.",
        "precio": 180000.00,
        "precio_referencial": "$180.000 COP (20 porciones)",
        "duracion_estimada": "Entrega programada en franja horaria",
        "imagen_url": "/src/assets/images/cafe.jpg",
    },
    {
        "nombre": "Ancheta y Caja Regalo Dulce Delicia",
        "descripcion": "Caja de regalo de lujo con selección de 4 mini postres de la casa, mensaje impreso personalizado, cinta de tela y empaque térmico de conservación.",
        "caracteristicas": "4 mini tartas o postres a elección | Caja rígida de regalo con lazo rosa | Tarjeta personalizada con dedicatoria | Entrega sorpresa el mismo día (sujeto a disponibilidad).",
        "condiciones": "Pedidos para entrega el mismo día válidos hasta las 2:00 PM. Indicar dirección exacta y teléfono de quien recibe para coordinar la entrega sorpresa.",
        "precio": 68000.00,
        "precio_referencial": "$68.000 COP caja x4",
        "duracion_estimada": "Entrega el mismo día o programada",
        "imagen_url": "/src/assets/images/chocolate.jpg",
    },
]


def seed_database():
    print("=" * 65)
    print("Inicializando Base de Datos - Dulce Delicia Repostería")
    print("=" * 65)

    # 1. Crear todas las tablas y aplicar actualizaciones de esquema
    print("1. Creando tablas en la base de datos...")
    ensure_schema_updates()
    print("   ✓ Tablas creadas / verificadas exitosamente.")

    db = SessionLocal()
    try:
        # 2. Sembrar Roles
        if db.query(Rol).count() == 0:
            print("2. Insertando roles del sistema...")
            roles = [
                Rol(id=1, nombre="Administrador", descripcion="Control total de la plataforma, usuarios y reportes.", activo=True),
                Rol(id=2, nombre="Empleado", descripcion="Gestión operativa de pedidos en cocina e inventario.", activo=True),
                Rol(id=3, nombre="Cliente", descripcion="Navegación del catálogo, órdenes y seguimiento.", activo=True),
            ]
            db.add_all(roles)
            db.commit()
            print("   ✓ 3 Roles creados.")
        else:
            print("   - Roles ya existentes.")

        # 3. Sembrar Permisos
        if db.query(Permiso).count() == 0:
            print("3. Insertando catálogo de permisos...")
            permisos = [
                Permiso(id=1, nombre="usuarios:listar", descripcion="Consultar usuarios", modulo="usuarios"),
                Permiso(id=2, nombre="usuarios:crear", descripcion="Registrar usuarios", modulo="usuarios"),
                Permiso(id=3, nombre="usuarios:editar", descripcion="Actualizar usuarios", modulo="usuarios"),
                Permiso(id=4, nombre="usuarios:eliminar", descripcion="Eliminar usuarios", modulo="usuarios"),
                Permiso(id=5, nombre="productos:listar", descripcion="Consultar postres", modulo="productos"),
                Permiso(id=6, nombre="productos:crear", descripcion="Crear postre", modulo="productos"),
                Permiso(id=7, nombre="productos:editar", descripcion="Modificar postre", modulo="productos"),
                Permiso(id=8, nombre="productos:eliminar", descripcion="Eliminar postre", modulo="productos"),
                Permiso(id=9, nombre="pedidos:listar", descripcion="Consultar pedidos", modulo="pedidos"),
                Permiso(id=10, nombre="pedidos:crear", descripcion="Generar pedido", modulo="pedidos"),
                Permiso(id=11, nombre="pedidos:actualizar_estado", descripcion="Cambiar estado", modulo="pedidos"),
                Permiso(id=12, nombre="pedidos:cancelar", descripcion="Cancelar pedido", modulo="pedidos"),
                Permiso(id=13, nombre="roles:gestionar", descripcion="Gestionar roles", modulo="roles"),
                Permiso(id=14, nombre="reportes:ver", descripcion="Visualizar balance y KPIs", modulo="reportes"),
            ]
            db.add_all(permisos)
            db.commit()

            admin_rol = db.query(Rol).filter(Rol.id == 1).first()
            if admin_rol:
                admin_rol.permisos = permisos
                db.commit()
            print("   ✓ 14 Permisos creados y asociados.")

        # 4. Sembrar Usuarios Iniciales
        if db.query(Usuario).count() == 0:
            print("4. Creando usuarios iniciales...")
            hashed_pwd = get_password_hash("Dulce2026*!")
            usuarios = [
                Usuario(
                    nombre="Valentina", apellido="Torres", tipo_documento="CC",
                    numero_documento="1098765432", telefono="3128904521",
                    direccion="Calle 45 # 24-10", email="admin@dulcedelicia.com",
                    password_hash=hashed_pwd, rol_id=1, activo=True,
                ),
                Usuario(
                    nombre="Carlos", apellido="Mendoza", tipo_documento="CC",
                    numero_documento="1012345678", telefono="3157891234",
                    direccion="Carrera 15 # 32-45", email="empleado@dulcedelicia.com",
                    password_hash=hashed_pwd, rol_id=2, subrol="Repostero", activo=True,
                ),
                Usuario(
                    nombre="Mateo", apellido="Ríos", tipo_documento="CC",
                    numero_documento="1023456789", telefono="3164567890",
                    direccion="Calle 12 # 18-30", email="repartidor@dulcedelicia.com",
                    password_hash=hashed_pwd, rol_id=2, subrol="Repartidor", activo=True,
                ),
                Usuario(
                    nombre="Sofía", apellido="Gómez", tipo_documento="CC",
                    numero_documento="1045678912", telefono="3182345678",
                    direccion="Avenida Las Palmas # 12-80", email="cliente@dulcedelicia.com",
                    password_hash=hashed_pwd, rol_id=3, activo=True,
                ),
            ]
            db.add_all(usuarios)
            db.commit()
            print("   ✓ Usuarios iniciales creados (Contraseña de prueba: Dulce2026*!).")

        # 4.1 Sembrar Dirección de ejemplo para el cliente si no tiene
        cliente_demo = db.query(Usuario).filter(Usuario.email == "cliente@dulcedelicia.com").first()
        if cliente_demo and db.query(Direccion).filter(Direccion.usuario_id == cliente_demo.id).count() == 0:
            db.add(
                Direccion(
                    usuario_id=cliente_demo.id,
                    alias="Casa",
                    direccion="Avenida Las Palmas # 12-80, Apto 402",
                    ciudad="Medellín",
                    departamento="Antioquia",
                    referencia="Portería principal frente al parque",
                    es_principal=True,
                    fecha_creacion=datetime.utcnow(),
                )
            )
            db.commit()
            print("   ✓ Dirección inicial del cliente creada.")

        # 5. Sembrar Categorías
        if db.query(Categoria).count() == 0:
            print("5. Creando categorías de postres...")
            categorias = [
                Categoria(id=1, nombre="Tortas Artesanales", descripcion="Bizcochos decorados a mano con frutas e ingredientes frescos.", activo=True),
                Categoria(id=2, nombre="Tartas & Cheesecakes", descripcion="Bases crocantes y rellenos cremosos horneados o fríos.", activo=True),
                Categoria(id=3, nombre="Postres Tradicionales", descripcion="Recetas caseras como tres leches, flanes y dulce de leche.", activo=True),
                Categoria(id=4, nombre="Postres de Café & Chocolate", descripcion="Creaciones intensas con café especial y chocolate puro.", activo=True),
            ]
            db.add_all(categorias)
            db.commit()
            print("   ✓ 4 Categorías creadas.")

        # 6. Sembrar / enriquecer los 10 Postres de Dulce Delicia
        if db.query(Producto).count() == 0:
            print("6. Insertando los 10 postres de la marca Dulce Delicia...")
            for item in PRODUCTOS_SEMILLA:
                db.add(Producto(**item, activo=True))
            db.commit()
            print("   ✓ 10 Postres cargados exitosamente.")
        else:
            # Completar características, porciones y etiquetas si ya existían de la versión anterior
            updated = 0
            for item in PRODUCTOS_SEMILLA:
                existing = db.query(Producto).filter(Producto.nombre == item["nombre"]).first()
                if existing and not existing.caracteristicas:
                    existing.caracteristicas = item["caracteristicas"]
                    existing.porciones = item["porciones"]
                    existing.etiquetas = item["etiquetas"]
                    updated += 1
            if updated:
                db.commit()
                print(f"   ✓ Características actualizadas en {updated} productos existentes.")

        # 7. Sembrar Servicios de Dulce Delicia
        if db.query(Servicio).count() == 0:
            print("7. Insertando servicios de repostería y eventos...")
            for s in SERVICIOS_SEMILLA:
                db.add(Servicio(**s, activo=True))
            db.commit()
            print(f"   ✓ {len(SERVICIOS_SEMILLA)} Servicios cargados exitosamente.")
        else:
            print("   - Servicios ya existentes.")

        print("=" * 65)
        print("¡Inicialización completada con éxito!")
        print("=" * 65)

    except Exception as e:
        db.rollback()
        print(f"Error durante la inicialización: {e}")
        raise e
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
