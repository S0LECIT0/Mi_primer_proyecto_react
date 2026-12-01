from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

# Adaptar URL en caso de que Neon entregue 'postgres://' en lugar de 'postgresql://'
db_url = settings.DATABASE_URL
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql://", 1)

# Argumentos de conexión según el motor (SQLite o PostgreSQL / Neon)
connect_args = {}
if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

# Crear motor de base de datos SQLAlchemy
engine = create_engine(
    db_url,
    connect_args=connect_args,
    pool_pre_ping=True  # Recomendado para conexiones serverless de Neon (mantiene viva la conexión)
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def ensure_schema_updates():
    """Crea tablas faltantes y agrega columnas nuevas en tablas existentes (SQLite / PostgreSQL)."""
    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)
    dialect = engine.dialect.name
    existing_tables = set(inspector.get_table_names())

    alter_statements = []

    if "usuarios" in existing_tables:
        user_cols = {col["name"] for col in inspector.get_columns("usuarios")}
        if "subrol" not in user_cols:
            alter_statements.append("ALTER TABLE usuarios ADD COLUMN subrol VARCHAR(30)")

    if "pedidos" in existing_tables:
        order_cols = {col["name"] for col in inspector.get_columns("pedidos")}
        if "repostero_id" not in order_cols:
            if dialect == "postgresql":
                alter_statements.append(
                    "ALTER TABLE pedidos ADD COLUMN repostero_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL"
                )
            else:
                alter_statements.append("ALTER TABLE pedidos ADD COLUMN repostero_id INTEGER")
        if "repartidor_id" not in order_cols:
            if dialect == "postgresql":
                alter_statements.append(
                    "ALTER TABLE pedidos ADD COLUMN repartidor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL"
                )
            else:
                alter_statements.append("ALTER TABLE pedidos ADD COLUMN repartidor_id INTEGER")

    if alter_statements:
        with engine.begin() as conn:
            for stmt in alter_statements:
                conn.execute(text(stmt))


# Dependencia para inyección de sesión en rutas FastAPI
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
