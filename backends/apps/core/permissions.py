"""
Permissions — ÉcoleManager API
Role-based access control pour chaque ViewSet.
"""
from rest_framework.permissions import BasePermission, IsAuthenticated

from .middleware import get_current_school
from .models import UserRole


def _user_has_role(user, roles):
    """Vérifie si l'utilisateur possède l'un des rôles dans l'école courante."""
    if not user or not user.is_authenticated:
        return False
    school = get_current_school()
    qs = UserRole.objects.filter(user=user, role__in=roles)
    if school:
        qs = qs.filter(school=school)
    return qs.exists()


class IsDirecteur(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['directeur', 'superadmin'])


class IsCenseur(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['censeur', 'directeur', 'superadmin'])


class IsSecretaire(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['secretaire', 'directeur', 'superadmin'])


class IsComptable(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['comptable', 'directeur', 'superadmin'])


class IsEnseignant(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['enseignant', 'censeur', 'directeur', 'superadmin'])


class IsParent(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['parent'])


class IsEleve(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['eleve'])


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['superadmin'])


class IsStaff(BasePermission):
    """Directeur, censeur, secrétaire, superadmin."""
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['directeur', 'censeur', 'secretaire', 'superadmin'])


class IsTeachingStaff(BasePermission):
    """Enseignant, censeur, directeur, superadmin."""
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['enseignant', 'censeur', 'directeur', 'superadmin'])


class ReadOnlyOrStaff(BasePermission):
    """Lecture pour tous les authentifiés, écriture pour le staff."""
    def has_permission(self, request, view):
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return request.user and request.user.is_authenticated
        return _user_has_role(request.user, ['directeur', 'censeur', 'secretaire', 'superadmin'])


class IsPaymentStaff(BasePermission):
    """Comptable, directeur, superadmin."""
    def has_permission(self, request, view):
        return _user_has_role(request.user, ['comptable', 'directeur', 'superadmin'])
