from fastapi import Request
from fastapi.responses import RedirectResponse


class RedirectException(Exception):
    """Raised by `require_auth` to send unauthenticated users to /login.

    Registered as an exception handler in app.main so it can be raised from
    a FastAPI dependency (dependencies can't return a Response directly).
    """

    def __init__(self, url: str):
        self.url = url


async def redirect_exception_handler(request: Request, exc: RedirectException) -> RedirectResponse:
    return RedirectResponse(exc.url, status_code=303)


def require_auth(request: Request) -> bool:
    if not request.session.get("authenticated"):
        raise RedirectException("/login")
    return True
