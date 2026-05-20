from functools import lru_cache
from typing import Annotated
from urllib.parse import quote_plus

from pydantic import AnyHttpUrl, BeforeValidator, Field, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict


def parse_cors_origins(value: str | list[str]) -> list[str]:
    if isinstance(value, str):
        return [origin.strip() for origin in value.split(",") if origin.strip()]
    return value


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "AI CV Analysis and Recruitment System"
    environment: str = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    backend_cors_origins: Annotated[
        list[AnyHttpUrl] | list[str],
        BeforeValidator(parse_cors_origins),
    ] = Field(default_factory=list)

    mysql_host: str = "localhost"
    mysql_port: int = 3306
    mysql_user: str = "root"
    mysql_password: str = "123456"
    mysql_database: str = "cv_recruitment1"

    jwt_secret_key: str = "change-this-secret-key"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24

    

    ai_provider: str = "openai"  # Chạy luồng OpenAI tương thích cấu trúc Groq
    openai_api_key: str | None = None  # Key Groq xịn của bạn
    openai_model: str = "llama-3.1-8b-instant"  # Model xử lý siêu tốc, miễn phí của Groq
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.5-flash"


    @computed_field  # type: ignore[prop-decorator]
    @property
    def database_url(self) -> str:
        user = quote_plus(self.mysql_user)
        password = quote_plus(self.mysql_password)
        return (
            "mysql+pymysql://"
            f"{user}:{password}"
            f"@{self.mysql_host}:{self.mysql_port}/{self.mysql_database}"
            "?charset=utf8mb4"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()