# Dulce Delicia | E-commerce de Repostería Artesanal & Postres Gourmet

Plataforma web integral de comercio electrónico para la pastelería artesanal **Dulce Delicia**, desarrollada con **React + Vite + Tailwind CSS** en el Frontend, **FastAPI + SQLAlchemy** en el Backend, y base de datos relacional compatible con **PostgreSQL (Neon Tech)** y **SQLite**.

---

## 🚀 Funcionalidades Principales (Tercer Entregable)

- **Catálogo de Productos y Vista de Detalle (`/productos`, `/productos/:id`)**:
  - Búsqueda en tiempo real, filtros por categorías y por características/etiquetas.
  - Vista individual con descripción completa, características técnicas/comerciales, porciones, disponibilidad en stock y selector de cantidad.
- **Catálogo de Servicios (`/servicios`)**:
  - Presentación de servicios para eventos y tortas personalizadas, condiciones de prestación, modal de detalle y contratación en línea.
- **Carrito de Compras Persistente (`ShoppingCart`)**:
  - Componente independiente accesible desde toda la aplicación, persistido en `localStorage`, cálculo automático de subtotal, costo de domicilio (envío gratis desde \$100.000 COP), validación de stock y botón **Finalizar compra**.
- **Proceso de Compra (`Checkout`) y Pasarela de Pagos (`Wompi Sandbox`)**:
  - Formulario validado con datos de contacto, dirección, ciudad y departamento, más selección de direcciones guardadas.
  - Integración con pasarela de pagos en ambiente de pruebas (**Wompi Sandbox**), generación de firma SHA-256 desde el servidor, endpoint Webhook (`/api/payments/webhook`) y manejo de los estados: `Pendiente`, `Aprobada`, `Rechazada` y `Cancelada`.
- **Gestión de Pedidos y Reportes (`/mis-pedidos`, `/admin/pedidos`)**:
  - **Perfil del cliente**: historial de compras propias, libreta de direcciones, estado del pedido y estado de la transacción de pago.
  - **Panel administrativo**: flujo operativo para Administrador, Reposteros y Repartidores; búsqueda por número de pedido o cliente; filtro por fecha y estado; consulta de estado de pagos; y **reporte básico de ventas** exportable a CSV.
- **Asistente Virtual (`ChatBot`)**:
  - Botón flotante global con ventana de chat responsiva, opciones rápidas, indicador de escritura, reinicio de conversación y consultas conectadas a la base de datos (productos, precios, servicios, horarios, ubicación, métodos de pago, proceso de compra, FAQ y estado de pedidos autenticado).

---

## 🛠️ Tecnologías Utilizadas

- **Frontend**: React 18, Vite 5, React Router DOM 6, Tailwind CSS 3.
- **Backend**: Python, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2, Passlib (Bcrypt), Python-JOSE (JWT).
- **Base de Datos**: PostgreSQL (Neon Tech) / SQLite.
- **Despliegue**: GitHub + Render (`render.yaml`).

---

## 📁 Estructura del Proyecto

```text
mi_primer_proyecto/
├── frontend/                   # Aplicación React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── assets/             # Imágenes de productos y logotipo oficial
│   │   ├── components/         # Header, Footer, ShoppingCart, ChatBot, Modales
│   │   ├── context/            # CartContext (persistencia global del carrito)
│   │   ├── pages/              # Inicio, Productos, ProductoDetalle, Servicios, Checkout, PagoPasarela, MisPedidos, Admin
│   │   ├── services/           # api.js (cliente HTTP con JWT)
│   │   └── utils/              # Validadores y resolución de imágenes
│   ├── .env.example            # Plantilla de variables del Frontend
│   └── package.json
│
├── backend/                    # API RESTful FastAPI + SQLAlchemy
│   ├── app/
│   │   ├── main.py             # Configuración FastAPI, CORS y routers
│   │   ├── config.py           # Variables de entorno (.env)
│   │   ├── database.py         # Conexión PostgreSQL / SQLite y auto-migración segura
│   │   ├── models.py           # Modelos ORM (14 entidades)
│   │   ├── schemas.py          # Esquemas de validación Pydantic v2
│   │   ├── security.py         # JWT y hashing Bcrypt
│   │   ├── routers/            # auth, users, categories, products, services, addresses, orders, payments, chatbot, reviews, notifications
│   │   └── services/           # Lógica de negocio modular por dominio
│   ├── .env.example            # Plantilla de variables del Backend
│   ├── init_db.py              # Script de creación de tablas y datos semilla
│   └── requirements.txt
│
├── database/                   # Diseño y scripts SQL
│   ├── MODELO_ER.md            # Diagrama Entidad-Relación actualizado
│   ├── schema.sql              # Script DDL completo
│   └── seed_data.sql           # Datos iniciales de prueba
│
├── .gitignore
└── render.yaml                 # Blueprint de despliegue en Render
```

---

## ⚙️ Variables de Entorno

### Backend (`backend/.env`, basado en `backend/.env.example`)
- `DATABASE_URL`: Cadena de conexión a PostgreSQL (Neon) o `sqlite:///./dulce_delicia.db`.
- `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `RESET_TOKEN_EXPIRE_MINUTES`: Configuración JWT.
- `CORS_ORIGINS`: Orígenes permitidos del Frontend (separados por coma).
- `PAYMENT_GATEWAY_PROVIDER`, `WOMPI_PUBLIC_KEY`, `WOMPI_PRIVATE_KEY`, `WOMPI_INTEGRITY_SECRET`, `WOMPI_EVENTS_SECRET`, `WOMPI_SANDBOX_MODE`: Credenciales de prueba para la pasarela Wompi Sandbox.
- `DEFAULT_SHIPPING_COST`, `FREE_SHIPPING_THRESHOLD`: Reglas de costo de domicilio.

### Frontend (`frontend/.env`, basado en `frontend/.env.example`)
- `VITE_API_URL`: URL base del Backend (ej. `http://localhost:8000/api` en local o la URL pública de Render en producción).

---

## 🚀 Instalación y Ejecución Local

### 1. Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
python init_db.py
uvicorn app.main:app --reload --port 8000
```
- Swagger UI: [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Frontend (React + Vite)
En otra terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
- Aplicación Web: [http://localhost:5173](http://localhost:5173)

---

## 🔐 Credenciales de Prueba (`init_db.py`)
- **Administrador**: `admin@dulcedelicia.com` / `Dulce2026*!`
- **Empleado (Repostero)**: `empleado@dulcedelicia.com` / `Dulce2026*!`
- **Empleado (Repartidor)**: `repartidor@dulcedelicia.com` / `Dulce2026*!`
- **Cliente**: `cliente@dulcedelicia.com` / `Dulce2026*!`
