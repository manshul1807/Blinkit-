"""Outbound WhatsApp messages via the Twilio REST API.

If Twilio isn't configured (no `.env` credentials), `send_message` logs the
message and returns - so the webhook loop is fully runnable/testable
without any external account.
"""
import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

TWILIO_MESSAGES_URL = "https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"


def send_message(to: str, body: str) -> None:
    if not (settings.twilio_account_sid and settings.twilio_auth_token and settings.twilio_whatsapp_number):
        logger.info("Twilio not configured; not sending WhatsApp reply to %s:\n%s", to, body)
        return

    url = TWILIO_MESSAGES_URL.format(sid=settings.twilio_account_sid)
    data = {
        "From": f"whatsapp:{settings.twilio_whatsapp_number}",
        "To": f"whatsapp:{to}",
        "Body": body,
    }
    try:
        response = httpx.post(
            url,
            data=data,
            auth=(settings.twilio_account_sid, settings.twilio_auth_token),
            timeout=10,
        )
        response.raise_for_status()
    except httpx.HTTPError:
        logger.exception("Failed to send WhatsApp message to %s", to)
