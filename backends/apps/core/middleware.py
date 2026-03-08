"""
Tenant middleware — Injecte l'école courante dans le thread local
à partir du header X-School-ID ou du premier rôle de l'utilisateur.
"""
import threading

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
