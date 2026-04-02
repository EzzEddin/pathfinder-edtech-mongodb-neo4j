from pydantic import SecretStr
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database credentials — MUST be set via .env or environment variables.
    # No defaults for secrets to prevent accidental exposure.
    MONGODB_URL: SecretStr
    MONGODB_DB_NAME: str = "pathfinder"
    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: SecretStr
    OPENAI_API_KEY: SecretStr = SecretStr("")

    # CORS origins (comma-separated in env, e.g. "http://localhost:5173,http://localhost:3000")
    ALLOWED_ORIGINS: str = "http://localhost:5173"

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = 60

    class Config:
        env_file = ".env"


settings = Settings()
