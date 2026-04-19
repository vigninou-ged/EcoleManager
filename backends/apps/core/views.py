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
from django.db.models import Avg, Sum, Count, Q, F
from django.utils import timezone

from .middleware import get_current_school
from .permissions import (
    IsDirecteur, IsCenseur, IsSecretaire, IsComptable,
    IsEnseignant, IsStaff, IsTeachingStaff, ReadOnlyOrStaff, IsPaymentStaff,
)
from .services import (
    compute_subject_averages, compute_general_average,
    get_deliberation_status, compute_class_rankings, is_grade_locked,
)
from .models import (
    School, UserRole, AcademicYear, Level, Class, Subject,
    Student, Teacher, TeacherAssignment, Evaluation, EvaluationDocument,
    Absence, Schedule, Deliberation, Announcement,
    Notification, Payment, PaymentReceipt,
    Conversation, ConversationParticipant, Message,
)
from .serializers import (
    SchoolSerializer, UserRoleSerializer, UserSerializer, LoginSerializer,
    AcademicYearSerializer, LevelSerializer, ClassSerializer, SubjectSerializer,
    StudentSerializer, TeacherSerializer, TeacherAssignmentSerializer,
    EvaluationSerializer, EvaluationDocumentSerializer,
    AbsenceSerializer, ScheduleSerializer, DeliberationSerializer,
    AnnouncementSerializer,
    NotificationSerializer, PaymentSerializer, PaymentReceiptSerializer,
    ConversationSerializer, MessageSerializer, CreateConversationSerializer, ContactSerializer,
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


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def password_reset_view(request):
    """POST /api/auth/password-reset/ — Initiate password reset."""
    email = request.data.get('email')
    # In production, send email. For now, just acknowledge.
    return Response({'detail': 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.'})


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def password_reset_confirm_view(request):
    """POST /api/auth/password-reset/confirm/ — Confirm password reset."""
    # Placeholder for production implementation
    return Response({'detail': 'Mot de passe réinitialisé avec succès.'})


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
    permission_classes = [permissions.IsAuthenticated, IsDirecteur]

    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        """POST /api/academic-years/{id}/activate/ — Activate this year, deactivate others."""
        year = self.get_object()
        school = get_current_school()
        if school:
            AcademicYear.objects.filter(school=school, is_active=True).update(is_active=False)
        else:
            AcademicYear.all_objects.filter(is_active=True).update(is_active=False)
        year.is_active = True
        year.save()
        return Response(AcademicYearSerializer(year).data)

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        """POST /api/academic-years/{id}/archive/ — Archive this year."""
        year = self.get_object()
        year.archived = True
        year.is_active = False
        year.save()
        return Response(AcademicYearSerializer(year).data)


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
    permission_classes = [permissions.IsAuthenticated, ReadOnlyOrStaff]

    def get_queryset(self):
        qs = super().get_queryset()
        # Support parent_id filter from frontend
        parent_id = self.request.query_params.get('parent_id')
        if parent_id:
            qs = qs.filter(parent_id=parent_id)
        return qs

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        """GET /api/students/me/ — Return the student profile of the current user."""
        try:
            student = Student.objects.get(user=request.user)
            serializer = self.get_serializer(student)
            return Response(serializer.data)
        except Student.DoesNotExist:
            return Response({'detail': 'Profil élève non trouvé'}, status=status.HTTP_404_NOT_FOUND)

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
    permission_classes = [permissions.IsAuthenticated, IsTeachingStaff]

    def update(self, request, *args, **kwargs):
        """Vérifie le verrouillage 72h avant modification."""
        instance = self.get_object()
        if is_grade_locked(instance):
            return Response(
                {'detail': 'Cette note ne peut plus être modifiée car le délai de 72h est dépassé.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        """Vérifie le verrouillage 72h avant modification partielle."""
        instance = self.get_object()
        if is_grade_locked(instance):
            return Response(
                {'detail': 'Cette note ne peut plus être modifiée car le délai de 72h est dépassé.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        """Vérifie le verrouillage 72h avant suppression."""
        instance = self.get_object()
        if is_grade_locked(instance):
            return Response(
                {'detail': 'Cette note ne peut plus être supprimée car le délai de 72h est dépassé.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)

    def get_queryset(self):
        qs = super().get_queryset()
        # Support frontend param names: student_id, subject_id
        student_id = self.request.query_params.get('student_id')
        subject_id = self.request.query_params.get('subject_id')
        if student_id:
            qs = qs.filter(student_id=student_id)
        if subject_id:
            qs = qs.filter(subject_id=subject_id)
        return qs


class EvaluationDocumentViewSet(viewsets.ModelViewSet):
    serializer_class = EvaluationDocumentSerializer
    queryset = EvaluationDocument.objects.all()
    filterset_fields = ['evaluation']

    def get_queryset(self):
        qs = super().get_queryset()
        evaluation_id = self.request.query_params.get('evaluation_id')
        if evaluation_id:
            qs = qs.filter(evaluation_id=evaluation_id)
        # Tenant filter: only docs for evaluations in the current school
        school = get_current_school()
        if school:
            qs = qs.filter(evaluation__school=school)
        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


# ─── Other Resources ─────────────────────────────────────────

class AbsenceViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = AbsenceSerializer
    queryset = Absence.objects.all()
    filterset_fields = ['student', 'date']

    def get_queryset(self):
        qs = super().get_queryset()
        student_id = self.request.query_params.get('student_id')
        if student_id:
            qs = qs.filter(student_id=student_id)
        return qs


class ScheduleViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = ScheduleSerializer
    queryset = Schedule.objects.all()
    filterset_fields = ['class_obj', 'teacher', 'day']

    def get_queryset(self):
        qs = super().get_queryset()
        # Support frontend param names
        class_id = self.request.query_params.get('class_id')
        teacher_id = self.request.query_params.get('teacher_id')
        if class_id:
            qs = qs.filter(class_obj_id=class_id)
        if teacher_id:
            qs = qs.filter(teacher_id=teacher_id)
        return qs


class DeliberationViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = DeliberationSerializer
    queryset = Deliberation.objects.all()
    filterset_fields = ['class_obj', 'term']

    @action(detail=False, methods=['post'])
    def validate(self, request):
        """POST /api/deliberations/validate/ — Validate a deliberation."""
        class_name = request.data.get('class_name')
        term = request.data.get('term')
        school = get_current_school()
        try:
            class_obj = Class.objects.get(name=class_name)
        except Class.DoesNotExist:
            return Response({'detail': 'Classe non trouvée'}, status=status.HTTP_404_NOT_FOUND)

        delib, created = Deliberation.objects.get_or_create(
            class_obj=class_obj, term=term,
            defaults={'school': school, 'validated': True, 'validated_at': timezone.now()}
        )
        if not created:
            delib.validated = True
            delib.validated_at = timezone.now()
            delib.save()
        return Response(DeliberationSerializer(delib).data)


class AnnouncementViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer
    queryset = Announcement.objects.all()

    def perform_create(self, serializer):
        school = get_current_school()
        serializer.save(author=self.request.user, school=school)





class NotificationViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    queryset = Notification.objects.all()
    filterset_fields = ['read', 'type']

    def get_queryset(self):
        # Start from tenant-filtered queryset
        qs = super().get_queryset().filter(user=self.request.user)
        # Support user_id filter for admin views
        user_id = self.request.query_params.get('user_id')
        if user_id:
            qs = super().get_queryset().filter(user_id=user_id)
        user_role = self.request.query_params.get('user_role')
        if user_role:
            school = get_current_school()
            role_qs = UserRole.objects.filter(role=user_role)
            if school:
                role_qs = role_qs.filter(school=school)
            role_user_ids = role_qs.values_list('user_id', flat=True)
            qs = qs.filter(user_id__in=role_user_ids)
        return qs

    @action(detail=False, methods=['post'], url_path='mark_all_read')
    def mark_all_read(self, request):
        """POST /api/notifications/mark_all_read/"""
        user_id = request.data.get('user_id', request.user.id)
        Notification.objects.filter(user_id=user_id, read=False).update(read=True)
        return Response({'status': 'ok'})

    @action(detail=False, methods=['get'], url_path='unread-count')
    def unread_count(self, request):
        """GET /api/notifications/unread-count/?user_id=xxx"""
        user_id = request.query_params.get('user_id', request.user.id)
        count = Notification.objects.filter(user_id=user_id, read=False).count()
        return Response({'count': count})


class PaymentViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    queryset = Payment.objects.all()
    filterset_fields = ['student', 'status', 'type']
    permission_classes = [permissions.IsAuthenticated, IsPaymentStaff]

    def get_queryset(self):
        qs = super().get_queryset()
        student_id = self.request.query_params.get('student_id')
        if student_id:
            qs = qs.filter(student_id=student_id)
        class_name = self.request.query_params.get('class_name')
        if class_name:
            qs = qs.filter(student__current_class__name=class_name)
        return qs

    @action(detail=True, methods=['post'], url_path='record_payment')
    def record_payment(self, request, pk=None):
        """POST /api/payments/{id}/record_payment/ — Enregistrer un paiement partiel/total."""
        from decimal import Decimal, InvalidOperation
        payment = self.get_object()
        try:
            amount = Decimal(str(request.data.get('amount', 0)))
        except (InvalidOperation, TypeError, ValueError):
            return Response({'detail': 'Montant invalide'}, status=status.HTTP_400_BAD_REQUEST)
        payment.amount_paid += amount
        if payment.amount_paid >= payment.amount:
            payment.status = 'paid'
            payment.paid_at = timezone.now()
        elif payment.amount_paid > 0:
            payment.status = 'partial'
        payment.save()
        return Response(PaymentSerializer(payment).data)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """GET /api/payments/stats/ — Payment statistics (aligned with frontend)."""
        qs = self.get_queryset()
        total_expected = float(qs.aggregate(total=Sum('amount'))['total'] or 0)
        total_collected = float(qs.aggregate(total=Sum('amount_paid'))['total'] or 0)
        total_pending = total_expected - total_collected
        overdue_count = qs.filter(status='overdue').count()
        paid_count = qs.filter(status='paid').count()
        partial_count = qs.filter(status='partial').count()
        pending_count = qs.filter(status='pending').count()
        collection_rate = round((total_collected / total_expected * 100), 1) if total_expected > 0 else 0

        # By type
        by_type_qs = qs.values('type').annotate(
            amount=Sum('amount'), collected=Sum('amount_paid')
        )
        type_labels = {'tuition': 'Scolarité', 'registration': 'Inscription',
                       'transport': 'Transport', 'canteen': 'Cantine', 'other': 'Autre'}
        by_type = [
            {'type': row['type'], 'label': type_labels.get(row['type'], row['type']),
             'amount': float(row['amount']), 'collected': float(row['collected'])}
            for row in by_type_qs
        ]

        # By class
        by_class_qs = qs.values(class_name=F('student__current_class__name')).annotate(
            expected=Sum('amount'), collected=Sum('amount_paid'),
            defaulters=Count('student', filter=Q(status='overdue'), distinct=True),
        )
        by_class = [
            {'class_name': row['class_name'] or '', 'expected': float(row['expected']),
             'collected': float(row['collected']), 'defaulters': row['defaulters']}
            for row in by_class_qs
        ]

        # Monthly (current year)
        from django.db.models.functions import TruncMonth, ExtractMonth
        monthly_qs = qs.annotate(month=TruncMonth('due_date')).values('month').annotate(
            expected=Sum('amount'), collected=Sum('amount_paid'),
        ).order_by('month')
        month_names = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun',
                       'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
        monthly = [
            {'month': month_names[row['month'].month - 1] if row['month'] else '',
             'expected': float(row['expected']), 'collected': float(row['collected'])}
            for row in monthly_qs
        ]

        return Response({
            'total_expected': total_expected,
            'total_collected': total_collected,
            'total_pending': total_pending,
            'overdue_count': overdue_count,
            'collection_rate': collection_rate,
            'paid_count': paid_count,
            'partial_count': partial_count,
            'pending_count': pending_count,
            'by_type': by_type,
            'by_class': by_class,
            'monthly': monthly,
        })

    @action(detail=False, methods=['get'])
    def defaulters(self, request):
        """GET /api/payments/defaulters/ — Students with overdue payments."""
        qs = self.get_queryset().filter(
            Q(status='overdue') | Q(status='partial', due_date__lt=timezone.now().date())
        )
        student_map = {}
        for p in qs.select_related('student', 'student__current_class'):
            sid = str(p.student_id)
            if sid not in student_map:
                student_map[sid] = {
                    'student_id': sid,
                    'student_name': p.student.name,
                    'class_name': p.student.current_class.name if p.student.current_class else '',
                    'total_due': 0, 'total_paid': 0, 'total_remaining': 0,
                    'overdue_items': [],
                }
            entry = student_map[sid]
            entry['total_due'] += float(p.amount)
            entry['total_paid'] += float(p.amount_paid)
            entry['total_remaining'] += float(p.amount - p.amount_paid)
            entry['overdue_items'].append(PaymentSerializer(p).data)
        result = sorted(student_map.values(), key=lambda x: x['total_remaining'], reverse=True)
        return Response(result)

    @action(detail=False, methods=['get'], url_path='student-summary/(?P<student_id>[^/.]+)')
    def student_summary(self, request, student_id=None):
        """GET /api/payments/student-summary/{student_id}/ — Fee summary for a student."""
        payments = self.get_queryset().filter(student_id=student_id)
        total_due = float(payments.aggregate(t=Sum('amount'))['t'] or 0)
        total_paid = float(payments.aggregate(t=Sum('amount_paid'))['t'] or 0)
        receipts = PaymentReceipt.objects.filter(payment__in=payments)
        return Response({
            'total_due': total_due,
            'total_paid': total_paid,
            'total_remaining': total_due - total_paid,
            'payments': PaymentSerializer(payments, many=True).data,
            'receipts': PaymentReceiptSerializer(receipts, many=True).data,
        })


class PaymentReceiptViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentReceiptSerializer
    queryset = PaymentReceipt.objects.all()
    filterset_fields = ['payment']

    def get_queryset(self):
        qs = super().get_queryset()
        payment_id = self.request.query_params.get('payment_id')
        if payment_id:
            qs = qs.filter(payment_id=payment_id)
        # Tenant filter: only receipts for payments in the current school
        school = get_current_school()
        if school:
            qs = qs.filter(payment__school=school)
        return qs


# ─── Messagerie interne ──────────────────────────────────────

class ConversationViewSet(TenantViewSetMixin, viewsets.ModelViewSet):
    serializer_class = ConversationSerializer
    queryset = Conversation.objects.all()

    def get_queryset(self):
        """Retourne uniquement les conversations dont l'utilisateur est participant."""
        return Conversation.objects.filter(
            conversation_participants__user=self.request.user
        ).distinct()

    def create(self, request, *args, **kwargs):
        """POST /api/messaging/conversations/ — Créer une conversation."""
        serializer = CreateConversationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        school = get_current_school()
        conv = Conversation.objects.create(subject=data['subject'], school=school)

        # Add creator as participant
        ConversationParticipant.objects.create(conversation=conv, user=request.user)
        # Add other participants (support both int PK and string/UUID lookups)
        for uid in data['participant_ids']:
            try:
                # Try integer PK first, then by username/email
                try:
                    user = User.objects.get(id=int(uid))
                except (ValueError, User.DoesNotExist):
                    user = User.objects.get(Q(username=uid) | Q(email=uid))
                ConversationParticipant.objects.get_or_create(conversation=conv, user=user)
            except User.DoesNotExist:
                pass

        # Create initial message
        Message.objects.create(
            conversation=conv, sender=request.user,
            content=data['initial_message'], school=school, read=True,
        )
        conv.refresh_from_db()
        return Response(
            ConversationSerializer(conv, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['get', 'post'], url_path='messages')
    def messages(self, request, pk=None):
        """GET/POST /api/messaging/conversations/{id}/messages/"""
        conv = self.get_object()
        if request.method == 'GET':
            msgs = conv.messages.all()
            return Response(MessageSerializer(msgs, many=True, context={'request': request}).data)
        # POST
        content = request.data.get('content', '')
        school = get_current_school()
        msg = Message.objects.create(
            conversation=conv, sender=request.user,
            content=content, school=school, read=True,
        )
        conv.save()  # bump updated_at
        msg_data = MessageSerializer(msg, context={'request': request}).data

        # ─── WebSocket broadcast to all participants ─────────
        self._broadcast_new_message(conv, msg_data)

        return Response(msg_data, status=status.HTTP_201_CREATED)

    def _broadcast_new_message(self, conv, msg_data):
        """Send real-time notification to all conversation participants via Channels."""
        try:
            from channels.layers import get_channel_layer
            from asgiref.sync import async_to_sync
            channel_layer = get_channel_layer()
            if channel_layer is None:
                return
            participants = conv.conversation_participants.select_related('user').all()
            for participant in participants:
                group_name = f"user_{participant.user_id}"
                async_to_sync(channel_layer.group_send)(group_name, {
                    "type": "new_message",
                    "message": msg_data,
                })
        except Exception:
            pass  # Graceful degradation if Channels not available

    @action(detail=True, methods=['post'], url_path='read')
    def mark_read(self, request, pk=None):
        """POST /api/messaging/conversations/{id}/read/"""
        conv = self.get_object()
        conv.messages.filter(read=False).exclude(sender=request.user).update(read=True)
        return Response({'status': 'ok'})


@api_view(['GET'])
def messaging_contacts(request):
    """GET /api/messaging/contacts/ — Tous les utilisateurs contactables de l'école."""
    school = get_current_school()
    if school:
        roles = UserRole.objects.filter(school=school).select_related('user')
    else:
        roles = UserRole.objects.all().select_related('user')
    serializer = ContactSerializer(roles, many=True, context={'request': request})
    return Response(serializer.data)


# ─── Statistics ──────────────────────────────────────────────

@api_view(['GET'])
def dashboard_stats(request):
    """GET /api/statistics/dashboard/ — Stats globales de l'école."""
    school = get_current_school()

    total_students = Student.objects.count()
    total_teachers = Teacher.objects.count()
    total_classes = Class.objects.count()
    total_absences = Absence.objects.count()

    # Moyennes par classe
    class_averages = []
    for cls in Class.objects.all():
        avg = Evaluation.objects.filter(student__current_class=cls).aggregate(avg=Avg('grade'))['avg']
        if avg:
            class_averages.append({'class_name': cls.name, 'average': round(float(avg), 2)})

    # Répartition par statut de paiement
    payment_stats = Payment.objects.values('status').annotate(count=Count('id'))

    # Taux de présence (approximatif)
    total_possible = total_students * 180  # ~180 jours scolaires
    absence_rate = round((total_absences / total_possible * 100), 1) if total_possible > 0 else 0

    return Response({
        'total_students': total_students,
        'total_teachers': total_teachers,
        'total_classes': total_classes,
        'total_absences': total_absences,
        'absence_rate': absence_rate,
        'class_averages': class_averages,
        'payment_stats': list(payment_stats),
    })


# ─── Rankings ────────────────────────────────────────────────

@api_view(['GET'])
def rankings_view(request):
    """
    GET /api/rankings/?class_name=6eA&term=1
    Retourne le classement d'une classe pour un trimestre.
    """
    class_name = request.query_params.get('class_name')
    term = request.query_params.get('term')

    if not class_name or not term:
        return Response({'detail': 'class_name et term sont requis'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        class_obj = Class.objects.get(name=class_name)
    except Class.DoesNotExist:
        return Response({'detail': 'Classe non trouvée'}, status=status.HTTP_404_NOT_FOUND)

    school = get_current_school()
    rankings = compute_class_rankings(class_obj, int(term), school=school)
    return Response(rankings)


# ─── Bulletin PDF ────────────────────────────────────────────

@api_view(['POST'])
def generate_bulletin_view(request):
    """
    POST /api/bulletins/generate/ — Génère le bulletin PDF d'un élève.
    Body: { student_id, term }
    """
    student_id = request.data.get('student_id')
    term = request.data.get('term')

    if not student_id or not term:
        return Response({'detail': 'student_id et term sont requis'}, status=status.HTTP_400_BAD_REQUEST)

    from .tasks import generate_bulletin_pdf
    result = generate_bulletin_pdf.delay(student_id, int(term))

    return Response({
        'detail': 'Génération du bulletin lancée',
        'task_id': result.id,
        'student_id': student_id,
        'term': term,
    }, status=status.HTTP_202_ACCEPTED)
