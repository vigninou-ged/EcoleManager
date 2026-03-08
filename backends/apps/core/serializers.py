"""
Serializers — ÉcoleManager API
Field names are aligned with frontend TypeScript interfaces.
"""
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import (
    School, UserRole, AcademicYear, Level, Class, Subject,
    Student, Teacher, TeacherAssignment, Evaluation, EvaluationDocument,
    Absence, Schedule, Deliberation, Announcement, LibraryResource,
    Notification, Payment, PaymentReceipt,
    Conversation, ConversationParticipant, Message,
)


# ─── Auth ────────────────────────────────────────────────────

class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'email', 'name', 'role', 'is_active']

    def get_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_role(self, obj):
        request = self.context.get('request')
        school_id = request.headers.get('X-School-ID') if request else None
        roles = obj.roles.all()
        if school_id:
            roles = roles.filter(school_id=school_id)
        role = roles.first()
        return role.role if role else None


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    name = serializers.CharField()
    role = serializers.ChoiceField(choices=UserRole.ROLE_CHOICES)


# ─── School ──────────────────────────────────────────────────

class SchoolSerializer(serializers.ModelSerializer):
    # Map backend snake_case to frontend camelCase
    directorName = serializers.CharField(source='director_name', required=False)
    directorTitle = serializers.CharField(source='director_title', required=False)
    contactEmail = serializers.EmailField(source='contact_email', required=False)
    contactPhone = serializers.CharField(source='contact_phone', required=False)
    logoUrl = serializers.URLField(source='logo_url', required=False, allow_blank=True)
    signatureUrl = serializers.URLField(source='signature_url', required=False, allow_blank=True)

    class Meta:
        model = School
        fields = ['id', 'name', 'code', 'city', 'type', 'academic_system', 'is_active',
                  'directorName', 'directorTitle', 'contactEmail', 'contactPhone',
                  'logoUrl', 'signatureUrl', 'created_at']
        read_only_fields = ['id', 'created_at']


class UserRoleSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    school_name = serializers.CharField(source='school.name', read_only=True)

    class Meta:
        model = UserRole
        fields = ['id', 'user', 'user_name', 'school', 'school_name', 'role']
        read_only_fields = ['id']


# ─── Academic ────────────────────────────────────────────────

class AcademicYearSerializer(serializers.ModelSerializer):
    # Frontend uses 'system' (trimestre/semestre) and 'school_type'
    system = serializers.CharField(source='system_type', read_only=True)
    school_type = serializers.SerializerMethodField()

    class Meta:
        model = AcademicYear
        fields = ['id', 'label', 'system', 'system_type', 'school_type', 'is_active', 'archived']
        read_only_fields = ['id']
        extra_kwargs = {'system_type': {'write_only': True}}

    def get_school_type(self, obj):
        # Derive from school's type field
        if obj.school:
            return 'privee' if obj.school.type == 'private' else 'publique'
        return 'privee'


class LevelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Level
        fields = ['id', 'name', 'order']
        read_only_fields = ['id']


class ClassSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(source='level.name', read_only=True)
    level_id = serializers.UUIDField(source='level.id', read_only=True)
    student_count = serializers.IntegerField(source='students.count', read_only=True)
    student_ids = serializers.SerializerMethodField()
    teacher_ids = serializers.SerializerMethodField()
    academic_year_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = Class
        fields = ['id', 'name', 'level', 'level_id', 'level_name', 'academic_year',
                  'academic_year_id', 'student_count', 'student_ids', 'teacher_ids']
        read_only_fields = ['id']

    def get_student_ids(self, obj):
        return list(obj.students.values_list('id', flat=True))

    def get_teacher_ids(self, obj):
        return list(
            TeacherAssignment.objects.filter(class_obj=obj)
            .values_list('teacher_id', flat=True)
            .distinct()
        )


class SubjectSerializer(serializers.ModelSerializer):
    # Frontend expects teacher_id and class_name — we provide them from assignments
    teacher_id = serializers.SerializerMethodField()
    class_name = serializers.SerializerMethodField()

    class Meta:
        model = Subject
        fields = ['id', 'name', 'coefficient', 'teacher_id', 'class_name']
        read_only_fields = ['id']

    def get_teacher_id(self, obj):
        assignment = TeacherAssignment.objects.filter(subject=obj).first()
        return str(assignment.teacher_id) if assignment else None

    def get_class_name(self, obj):
        assignment = TeacherAssignment.objects.filter(subject=obj).select_related('class_obj').first()
        return assignment.class_obj.name if assignment else None


# ─── People ──────────────────────────────────────────────────

class StudentSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='current_class.name', read_only=True, default='')
    parent_id = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = ['id', 'name', 'email', 'current_class', 'class_name', 'parent', 'parent_id', 'parent_name']
        read_only_fields = ['id']

    def get_parent_id(self, obj):
        return str(obj.parent_id) if obj.parent_id else None


class TeacherSerializer(serializers.ModelSerializer):
    # Frontend expects subject and classes[] — derive from assignments
    subject = serializers.SerializerMethodField()
    classes = serializers.SerializerMethodField()

    class Meta:
        model = Teacher
        fields = ['id', 'name', 'email', 'user', 'subject', 'classes']
        read_only_fields = ['id']

    def get_subject(self, obj):
        assignment = obj.assignments.select_related('subject').first()
        return assignment.subject.name if assignment else ''

    def get_classes(self, obj):
        return list(
            obj.assignments.select_related('class_obj')
            .values_list('class_obj__name', flat=True)
            .distinct()
        )


class TeacherAssignmentSerializer(serializers.ModelSerializer):
    teacher_name = serializers.CharField(source='teacher.name', read_only=True)
    class_name = serializers.CharField(source='class_obj.name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = TeacherAssignment
        fields = ['id', 'teacher', 'teacher_name', 'class_obj', 'class_name', 'subject', 'subject_name']
        read_only_fields = ['id']


# ─── Evaluations ─────────────────────────────────────────────

class EvaluationSerializer(serializers.ModelSerializer):
    # Frontend expects student_id, subject_id (not student, subject)
    student_id = serializers.UUIDField(source='student_id')
    subject_id = serializers.UUIDField(source='subject_id')
    student_name = serializers.CharField(source='student.name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = Evaluation
        fields = ['id', 'student_id', 'student_name', 'subject_id', 'subject_name',
                  'grade', 'type', 'term', 'date', 'created_at']
        read_only_fields = ['id', 'created_at']


class EvaluationDocumentSerializer(serializers.ModelSerializer):
    # Frontend uses evaluation_id, file_type — backend has evaluation, doc_type
    evaluation_id = serializers.UUIDField(source='evaluation_id')
    file_type = serializers.CharField(source='doc_type')
    uploaded_by = serializers.SerializerMethodField()

    class Meta:
        model = EvaluationDocument
        fields = ['id', 'evaluation_id', 'file_name', 'file_url', 'file_type',
                  'uploaded_by', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at']

    def get_uploaded_by(self, obj):
        return obj.uploaded_by.get_full_name() if obj.uploaded_by else ''


# ─── Other Models ────────────────────────────────────────────

class AbsenceSerializer(serializers.ModelSerializer):
    student_id = serializers.UUIDField(source='student_id')
    student_name = serializers.CharField(source='student.name', read_only=True)

    class Meta:
        model = Absence
        fields = ['id', 'student_id', 'student_name', 'date', 'reason']
        read_only_fields = ['id']


class ScheduleSerializer(serializers.ModelSerializer):
    # Frontend uses class_id, subject_id, teacher_id
    class_id = serializers.UUIDField(source='class_obj_id')
    class_name = serializers.CharField(source='class_obj.name', read_only=True)
    subject_id = serializers.UUIDField(source='subject_id')
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    teacher_id = serializers.UUIDField(source='teacher_id')
    teacher_name = serializers.CharField(source='teacher.name', read_only=True)

    class Meta:
        model = Schedule
        fields = ['id', 'class_id', 'class_name', 'subject_id', 'subject_name',
                  'teacher_id', 'teacher_name', 'day', 'start_time', 'end_time', 'room']
        read_only_fields = ['id']


class DeliberationSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='class_obj.name', read_only=True)

    class Meta:
        model = Deliberation
        fields = ['id', 'class_obj', 'class_name', 'term', 'validated', 'validated_at']
        read_only_fields = ['id']


class AnnouncementSerializer(serializers.ModelSerializer):
    author_id = serializers.IntegerField(source='author_id', read_only=True)
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = ['id', 'title', 'content', 'author_id', 'author_name',
                  'target_roles', 'category', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_author_name(self, obj):
        return obj.author.get_full_name() or obj.author.username


class LibraryResourceSerializer(serializers.ModelSerializer):
    subject_id = serializers.UUIDField(source='subject_id')
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    uploaded_by = serializers.SerializerMethodField()

    class Meta:
        model = LibraryResource
        fields = ['id', 'title', 'description', 'file_url', 'subject_id', 'subject_name',
                  'uploaded_by', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_uploaded_by(self, obj):
        return obj.uploaded_by.get_full_name() if obj.uploaded_by else ''


class NotificationSerializer(serializers.ModelSerializer):
    # Frontend GlobalNotification uses user_id, user_role
    user_id = serializers.IntegerField(source='user_id', read_only=True)
    user_role = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = ['id', 'user_id', 'user_role', 'title', 'message', 'type', 'read', 'link', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_user_role(self, obj):
        role = UserRole.objects.filter(user=obj.user).first()
        return role.role if role else 'admin'


class PaymentSerializer(serializers.ModelSerializer):
    student_id = serializers.UUIDField(source='student_id')
    student_name = serializers.CharField(source='student.name', read_only=True)
    class_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = ['id', 'student_id', 'student_name', 'class_name', 'type', 'label',
                  'amount', 'amount_paid', 'status', 'due_date', 'paid_at', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_class_name(self, obj):
        if obj.student and obj.student.current_class:
            return obj.student.current_class.name
        return ''


class PaymentReceiptSerializer(serializers.ModelSerializer):
    payment_id = serializers.UUIDField(source='payment_id', read_only=True)

    class Meta:
        model = PaymentReceipt
        fields = ['id', 'payment_id', 'receipt_number', 'amount', 'generated_at']
        read_only_fields = ['id', 'generated_at']


# ─── Messagerie ──────────────────────────────────────────────

class ConversationParticipantSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    user_name = serializers.SerializerMethodField()
    user_role = serializers.SerializerMethodField()

    class Meta:
        model = ConversationParticipant
        fields = ['user_id', 'user_name', 'user_role']

    def get_user_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_user_role(self, obj):
        request = self.context.get('request')
        school_id = None
        if request and hasattr(request, 'headers'):
            school_id = request.headers.get('X-School-ID')
        if school_id:
            role = UserRole.objects.filter(user=obj.user, school_id=school_id).first()
        else:
            role = UserRole.objects.filter(user=obj.user).first()
        return role.role if role else 'teacher'


class MessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.IntegerField(source='sender.id', read_only=True)
    sender_name = serializers.SerializerMethodField()
    sender_role = serializers.SerializerMethodField()
    conversation_id = serializers.CharField(source='conversation.id', read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'conversation_id', 'sender_id', 'sender_name', 'sender_role', 'content', 'read', 'created_at']
        read_only_fields = ['id', 'sender_id', 'sender_name', 'sender_role', 'created_at']

    def get_sender_name(self, obj):
        return obj.sender.get_full_name() or obj.sender.username

    def get_sender_role(self, obj):
        role = UserRole.objects.filter(user=obj.sender).first()
        return role.role if role else 'teacher'


class ConversationSerializer(serializers.ModelSerializer):
    participants = ConversationParticipantSerializer(source='conversation_participants', many=True, read_only=True)
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ['id', 'subject', 'participants', 'last_message', 'unread_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_last_message(self, obj):
        msg = obj.messages.order_by('-created_at').first()
        if msg:
            return MessageSerializer(msg, context=self.context).data
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and request.user:
            return obj.messages.filter(read=False).exclude(sender=request.user).count()
        return 0


class CreateConversationSerializer(serializers.Serializer):
    participant_ids = serializers.ListField(child=serializers.IntegerField())
    subject = serializers.CharField(max_length=200)
    initial_message = serializers.CharField()


class ContactSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id')
    user_name = serializers.SerializerMethodField()
    user_role = serializers.CharField(source='role')

    class Meta:
        model = UserRole
        fields = ['user_id', 'user_name', 'user_role']

    def get_user_name(self, obj):
        return obj.user.get_full_name() or obj.user.username
