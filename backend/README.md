# Backend FastAPI - Dulce Delicia Repostería

API RESTful desarrollada con **FastAPI**, **SQLAlchemy** y **PostgreSQL (Neon Tech)** para la gestión de usuarios, roles, catálogo de postres y pedidos de la pastelería artesanal **Dulce Delicia**.

---

## 1. Dónde colocar el Link de Neon Tech

Tu enlace de conexión a Neon debe colocarse en el archivo `backend/.env`.

1. Abre tu proyecto en la consola de **[Neon Tech](https://console.neon.tech/)**.
2. En la sección **Dashboard**, ubica la tarjeta **Connection Details**.
3. Selecciona la opción **Connection string** (y asegúrate de tener seleccionado `PostgreSQL`).
4. Copia la URL completa, que tiene una estructura similar a:
   ```env
   postgresql://neondb_owner:tu_password_aqui@ep-cool-cloud-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
5. Abre el archivo:
   `backend/.env`
6. Pega la URL en la variable `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://neondb_owner:tu_password_aqui@ep-cool-cloud-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```

*(Nota: Si no configuras la URL de Neon de inmediato, el backend funcionará en modo local con SQLite `sqlite:///./dulce_delicia.db` sin bloquearse).*

---

## 2. Instalación y Ejecución

### Paso 1: Instalar dependencias de Python
En una terminal situada en la carpeta `backend`:
```bash
cd backend
pip install -r requirements.txt
```

### Paso 2: Crear las tablas y cargar datos iniciales en Neon
Ejecuta el script de inicialización para crear automáticamente todas las tablas relacionales y sembrar los 10 postres, roles y usuarios en tu base de datos de Neon:
```bash
python init_db.py
```

### Paso 3: Iniciar el servidor FastAPI
Inicia el servidor en modo desarrollo con recarga automática:
```bash
uvicorn app.main:app --reload --port 8000
```

---

## 3. Documentación Interactiva de la API

Una vez iniciado el servidor, puedes probar todos los endpoints desde tu navegador:
- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc:** [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **Health Check:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

---

## 4. Endpoints Principales

### Autenticación (`/api/auth`)
- `POST /api/auth/register`: Registro de nuevos usuarios con validación de documento y correo único.
- `POST /api/auth/login`: Inicio de sesión y generación de token JWT.
- `POST /api/auth/token`: Flujo OAuth2 Password para pruebas en Swagger UI (`/docs`).
- `POST /api/auth/recover-password`: Generación de token temporal JWT para recuperación de contraseña.
- `POST /api/auth/reset-password`: Restablecimiento de contraseña encriptada con bcrypt.
- `GET /api/auth/me`: Datos del usuario autenticado actual.

### Usuarios (`/api/users`)
- `GET /api/users`: Lista y búsqueda de usuarios (requiere Administrador).
- `GET /api/users/roles`: Lista de roles del sistema.
- `POST /api/users`: Creación de usuarios desde el panel administrativo (requiere Administrador).
- `PUT /api/users/{id}`: Actualización de datos y roles.
- `DELETE /api/users/{id}`: Eliminación o desactivación segura.

### Catálogo de Postres (`/api/products`)
- `GET /api/products`: Catálogo público con filtros por categoría y búsqueda en tiempo real.
- `POST /api/products`: Creación de nuevos postres (requiere Personal).
- `PUT /api/products/{id}`: Edición de precios, stock e imágenes.
- `DELETE /api/products/{id}`: Retiro de postres de la vitrina.

### Pedidos (`/api/orders`)
- `POST /api/orders`: Generación de pedido (productos y/o servicios) con validación de stock y cálculo de subtotal/envío/total.
- `GET /api/orders`: Historial de pedidos con filtros por estado, búsqueda (# o cliente) y fechas.
- `GET /api/orders/reports/summary`: Reporte básico de ventas para administración.
- `PUT / PATCH /api/orders/{id}/status`: Actualización de estado en cocina o despacho.

### Servicios (`/api/services`) y Direcciones (`/api/addresses`)
- `GET / POST / PUT / PATCH / DELETE /api/services`: Gestión del catálogo de servicios.
- `GET / POST / PUT / PATCH / DELETE /api/addresses`: Libreta de direcciones del usuario autenticado.

### Pasarela de Pagos (`/api/payments`)
- `POST /api/payments/initiate`: Inicia una orden de pago con firma SHA-256 desde el servidor.
- `POST /api/payments/sandbox/process`: Simula estados `Pendiente`, `Aprobada`, `Rechazada` y `Cancelada`.
- `GET /api/payments/status/{referencia}`: Consulta el estado de una transacción.
- `POST /api/payments/webhook`: Receptor de notificaciones Webhook de la pasarela.

### Asistente Virtual (`/api/chatbot`)
- `GET /api/chatbot/info`: Información pública de la tienda y preguntas frecuentes.
- `POST /api/chatbot/query`: Procesamiento de preguntas del asistente virtual conectado a la BD.

## 5. Validaciones y autenticación por tokens

El registro valida los campos también en el backend. El documento admite de 6 a 15 caracteres alfanuméricos; el teléfono admite entre 7 y 15 dígitos (con `+`, espacios o guiones opcionales). Las contraseñas nuevas deben tener al menos 8 caracteres, una mayúscula, un número y uno de estos caracteres especiales: `* _ - . ,`; no se permiten espacios.

El sistema ya utiliza JWT:

- `POST /api/auth/login` y `POST /api/auth/register` devuelven `access_token` y `token_type: "bearer"`.
- El token de acceso se crea en `backend/app/services/auth_service.py` mediante `create_access_token`, definido en `backend/app/security.py`. Su duración predeterminada es de 480 minutos y se configura con `ACCESS_TOKEN_EXPIRE_MINUTES`.
- El frontend guarda el token al iniciar sesión en `localStorage` si se marca “recordarme”, o en `sessionStorage` en caso contrario. `frontend/src/services/api.js` lo adjunta como `Authorization: Bearer <token>` en las solicitudes; `get_current_user` lo valida y obtiene el usuario actual.
- El registro también devuelve un token, pero el formulario actual no lo guarda automáticamente; tras registrarse, el usuario inicia sesión y ahí se almacena.
- Recuperación usa un JWT distinto y temporal (15 minutos por defecto), marcado con `purpose: "password_reset"`. Se valida exclusivamente para restablecer la contraseña y no sirve como token de acceso. La configuración está en `backend/app/config.py`.
