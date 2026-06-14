from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./data/grocery.db"

    # Signs the dashboard session cookie. Change before exposing publicly.
    dashboard_secret: str = "dev-secret-change-me"

    # Passphrase typed on the dashboard login page.
    dashboard_passphrase: str = "change-me"

    # How many days early an item can be flagged as "due" based on cadence.
    cadence_lookahead_days: float = 0.0

    # Twilio WhatsApp sandbox/number used to send replies. Leave blank to
    # run the webhook loop without sending any real WhatsApp messages
    # (replies are logged instead) - handy for local dev/tests.
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_whatsapp_number: str = ""

    # Friendly names for known senders, e.g. "+919876543210:mom,+919812345678:dad".
    # Used to label entries in the incoming-message log.
    whatsapp_sender_labels: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    def sender_label_map(self) -> dict[str, str]:
        mapping: dict[str, str] = {}
        for pair in self.whatsapp_sender_labels.split(","):
            pair = pair.strip()
            if not pair or ":" not in pair:
                continue
            number, label = pair.split(":", 1)
            mapping[number.strip()] = label.strip()
        return mapping


settings = Settings()
