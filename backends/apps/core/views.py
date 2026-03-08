"""
Views — ÉcoleManager API
ViewSets pour toutes les ressources avec filtrage automatique par école (tenant).
"""
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db.models import Avg

from .middleware import get_current_school
from .models import (
    School, UserRole, AcademicYear, Level, Class, Subject,
    Student, Teacher, TeacherAssignment, Evaluation, EvaluationDocument,
    Absence, Schedule, Deliberation, Announcement, LibraryResource,
    Notification, Payment, PaymentReceipt,
)
from .serializers import (
    SchoolSerializer, UserRoleSerializer, UserSerializer, LoginSerializer,
    AcademicYearSerializer, LevelSerializer, ClassSerializer, SubjectSerializer,
    StudentSerializer, TeacherSerializer, TeacherAssignmentSerializer,
    EvaluationSerializer, EvaluationDocumentSerializer,
    AbsenceSerializer, ScheduleSerializer, DeliberationSerializer,
    AnnouncementSerializer, LibraryResourceSerializer,
    NotificationSerializer, PaymentSerializer, PaymentReceiptSerializer,
)


# ─── Mixin Tenant ────────────────────────────────────────────

class TenantViewSetMixin:
    """Injecte automatiquement school_id lors de la création."""

    def perform_create(self, serializer):
        school = get_current_school()
        if school:
            serializer.save(school=school)
        else:
            serializer.save()


# ─── Auth ────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def login_view(request):
    """POST /api/auth/token/ — Login JWT."""
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = authenticate(
        username=serializer.validated_data['email'],
        password=serializer.validated_data['password'],
    )
    if not user:
        return Response({'detail': 'Email ou mot de passe incorrect'}, status=status.HTTP_401_UNAUTHORIZED)

    refresh = RefreshToken.for_user(user)
    user_serializer = UserSerializer(user, context={'request': request})
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': user_serializer.data,
    })


@api_view(['GET'])
def me_view(request):
    """GET /api/auth/me/ — Utilisateur courant."""
    serializer = UserSerializer(request.user, context={'request': request})
    return Response(serializer.data)


@api_view(['POST'])
def logout_view(request):
    """POST /api/auth/token/blacklist/ — Blacklist refresh token."""
    try:
        token = RefreshToken(request.data.get('refresh'))
        token.blacklist()
    except Exception:
        pass
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def register_view(request):
    """POST /api/auth/register/ — Inscription."""
    email = request.data.get('email')
    password = request.data.get('password')
    name = request.data.get('name', '')

    if User.objects.filter(email=email).exists():
        return Response({'detail': 'Cet email est déjà utilisé'}, status=status.HTTP_400_BAD_REQUEST)

    parts = name.split(' ', 1)
    user = User.objects.create_user(
        username=email,
        email=email,
        password=password,
        first_name=parts[0],
        last_name=parts[1] if len(parts) > 1 else '',
    )
    serializer = UserSerializer(user, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


# ─── Schools ─────────────────────────────────────────────────

class SchoolViewSet(viewsets.ModelViewSet):
    serializer_class = SchoolSerializer
    queryset = School.objects.all()

    def get_queryset(self):
        """Retourne les écoles de l'utilisateur connecté."""
        user = self.request.user
        school_ids = UserRole.objects.filter(user=user).values_list('school_id', flat=True)
        return School.objects.filter(id__in=school_ids, is_active=True)


class UserRoleViewSet(viewsets.ModelViewSet):
    serializer_class = UserRoleSerializer
    queryset = UserRole.objects.all()
    filterset_fields = ['user', 'role']


# ─── Academic ────────────────────────────────────────────────

class AcademicYearViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = AcademicYearSerializer
    queryset = AcademicYear.objects.all()
    filterset_fields = ['is_active', 'archived']


class LevelViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = LevelSerializer
    queryset = Level.objects.all()


class ClassViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = ClassSerializer
    queryset = Class.objects.all()
    filterset_fields = ['level', 'academic_year']


class SubjectViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = SubjectSerializer
    queryset = Subject.objects.all()


# ─── People ──────────────────────────────────────────────────

class StudentViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = StudentSerializer
    queryset = Student.objects.all()
    filterset_fields = ['current_class', 'parent']
    search_fields = ['name', 'email']

    @action(detail=True, methods=['get'])
    def average(self, request, pk=None):
        """GET /api/students/{id}/average/?term=1"""
        student = self.get_object()
        term = request.query_params.get('term')
        evals = Evaluation.objects.filter(student=student)
        if term:
            evals = evals.filter(term=int(term))
        avg = evals.aggregate(avg=Avg('grade'))['avg']
        return Response({'student_id': str(student.id), 'average': avg or 0, 'term': term})


class TeacherViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = TeacherSerializer
    queryset = Teacher.objects.all()
    search_fields = ['name', 'email']


class TeacherAssignmentViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = TeacherAssignmentSerializer
    queryset = TeacherAssignment.objects.all()
    filterset_fields = ['teacher', 'class_obj', 'subject']


# ─── Evaluations ─────────────────────────────────────────────

class EvaluationViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = EvaluationSerializer
    queryset = Evaluation.objects.all()
    filterset_fields = ['student', 'subject', 'term', 'type']


class EvaluationDocumentViewSet(viewsets.ModelViewSet):
    serializer_class = EvaluationDocumentSerializer
    queryset = EvaluationDocument.objects.all()
    filterset_fields = ['evaluation']

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


# ─── Other Resources ─────────────────────────────────────────

class AbsenceViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = AbsenceSerializer
    queryset = Absence.objects.all()
    filterset_fields = ['student', 'date']


class ScheduleViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = ScheduleSerializer
    queryset = Schedule.objects.all()
    filterset_fields = ['class_obj', 'teacher', 'day']


class DeliberationViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = DeliberationSerializer
    queryset = Deliberation.objects.all()
    filterset_fields = ['class_obj', 'term']


class AnnouncementViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer
    queryset = Announcement.objects.all()

    def perform_create(self, serializer):
        school = get_current_school()
        serializer.save(author=self.request.user, school=school)


class LibraryResourceViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = LibraryResourceSerializer
    queryset = LibraryResource.objects.all()
    filterset_fields = ['subject']

    def perform_create(self, serializer):
        school = get_current_school()
        serializer.save(uploaded_by=self.request.user, school=school)


class NotificationViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    queryset = Notification.objects.all()
    filterset_fields = ['read', 'type']

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        """POST /api/notifications/mark_all_read/"""
        Notification.objects.filter(user=request.user, read=False).update(read=True)
        return Response({'status': 'ok'})


class PaymentViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    queryset = Payment.objects.all()
    filterset_fields = ['student', 'status', 'type']

    @action(detail=True, methods=['post'])
    def record_payment(self, request, pk=None):
        """POST /api/payments/{id}/record_payment/ — Enregistrer un paiement partiel/total."""
        payment = self.get_object()
        amount = request.data.get('amount', 0)
        payment.amount_paid += float(amount)
        if payment.amount_paid >= payment.amount:
            payment.status = 'paid'
            from django.utils import timezone
            payment.paid_at = timezone.now()
        elif payment.amount_paid > 0:
            payment.status = 'partial'
        payment.save()
        return Response(PaymentSerializer(payment).data)


class PaymentReceiptViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentReceiptSerializer
    queryset = PaymentReceipt.objects.all()
    filterset_fields = ['payment']


# ─── Statistics ──────────────────────────────────────────────

@api_view(['GET'])
def dashboard_stats(request):
    """GET /api/statistics/dashboard/ — Stats globales de l'école."""
    return Response({
        'total_students': Student.objects.count(),
        'total_teachers': Teacher.objects.count(),
        'total_classes': Class.objects.count(),
        'total_absences': Absence.objects.count(),
    })
