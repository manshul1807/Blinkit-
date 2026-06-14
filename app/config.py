from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./data/grocery.db"

    # Signs the dashboard session cookie. Change before exposing publicly.
    dashboard_secret: str = "dev-secret-change-me"

    # Passphrase typed on the dashboard login page.
    dashboard_passphrase: str = "change-me"

    # How many days early an item can be flagged as "due" based on cadence.
    cadence_lookahead_days: float = 0.0

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
