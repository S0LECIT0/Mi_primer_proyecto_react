import os
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

# Cargar variables desde el archivo backend/.env
env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
load_dotenv(dotenv_path=env_path)


class Settings(BaseSettings):
    # Por defecto busca la variable DATABASE_URL de Neon; si no está definida,
    # permite fallback a SQLite local para no detener la ejecución.
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./dulce_delicia.db",
    )
    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "dulce_delicia_reposteria_secreta_jwt_key_2026_super_segura",
    )
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))
    RESET_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("RESET_TOKEN_EXPIRE_MINUTES", "15"))
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )

    # Configuración de Pasarela de Pagos Electrónica (Wompi Sandbox / Simulada)
    PAYMENT_GATEWAY_PROVIDER: str = os.getenv("PAYMENT_GATEWAY_PROVIDER", "Wompi")
    WOMPI_PUBLIC_KEY: str = os.getenv("WOMPI_PUBLIC_KEY", "pub_test_dulce_delicia_sandbox")
    WOMPI_PRIVATE_KEY: str = os.getenv("WOMPI_PRIVATE_KEY", "prv_test_dulce_delicia_sandbox")
    WOMPI_INTEGRITY_SECRET: str = os.getenv("WOMPI_INTEGRITY_SECRET", "test_integrity_dulce_delicia_2026")
    WOMPI_EVENTS_SECRET: str = os.getenv("WOMPI_EVENTS_SECRET", "test_events_dulce_delicia_2026")
    WOMPI_SANDBOX_MODE: bool = os.getenv("WOMPI_SANDBOX_MODE", "true").lower() in ("true", "1", "yes")

    # Costos adicionales de envío (COP)
    DEFAULT_SHIPPING_COST: float = float(os.getenv("DEFAULT_SHIPPING_COST", "8000"))
    FREE_SHIPPING_THRESHOLD: float = float(os.getenv("FREE_SHIPPING_THRESHOLD", "100000"))

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()
