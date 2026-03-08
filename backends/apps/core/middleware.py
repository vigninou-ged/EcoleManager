"""
Tenant middleware — Injecte l'école courante dans le thread local
à partir du header X-School-ID ou du premier rôle de l'utilisateur.

Also includes JWT auth middleware for WebSocket (Django Channels).
"""
import threading
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from django.contrib.auth.models import AnonymousUser

_thread_local = threading.local()


def get_current_school():
    """Retourne l'école courante du thread."""
    return getattr(_thread_local, 'school', None)


def set_current_school(school):
    """Définit l'école courante du thread."""
    _thread_local.school = school


class TenantMiddleware:
    """
    Middleware multi-tenant qui isole les données par école.
    Lit le header HTTP X-School-ID pour déterminer l'école active.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        _thread_local.school = None

        if request.user and request.user.is_authenticated:
            school_id = request.headers.get('X-School-ID')

            if school_id:
                from .models import School
                try:
                    _thread_local.school = School.objects.get(id=school_id, is_active=True)
                except School.DoesNotExist:
                    pass

            if not _thread_local.school:
                # Fallback: première école de l'utilisateur
                from .models import UserRole
                role = UserRole.objects.filter(user=request.user).select_related('school').first()
                if role:
                    _thread_local.school = role.school

        response = self.get_response(request)
        _thread_local.school = None
        return response


# ─── WebSocket JWT Authentication Middleware ─────────────────

@database_sync_to_async
def get_user_from_token(token_str):
    """Validate a JWT access token and return the associated user."""
    try:
        from rest_framework_simplejwt.tokens import AccessToken
        from django.contrib.auth.models import User
        token = AccessToken(token_str)
        user_id = token['user_id']
        return User.objects.get(id=user_id)
    except Exception:
        return AnonymousUser()


class JWTAuthMiddleware(BaseMiddleware):
    """
    Channels middleware that authenticates WebSocket connections via JWT.
    
    The token is passed as a query parameter:
        ws://host/ws/messaging/?token=<access_token>
    """

    async def __call__(self, scope, receive, send):
        query_string = scope.get("query_string", b"").decode("utf-8")
        params = parse_qs(query_string)
        token = params.get("token", [None])[0]

        if token:
            scope["user"] = await get_user_from_token(token)
        else:
            scope["user"] = AnonymousUser()

        return await super().__call__(scope, receive, send)
