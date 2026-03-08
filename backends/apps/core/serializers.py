"""
Serializers — ÉcoleManager API
"""
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import (
    School, UserRole, AcademicYear, Level, Class, Subject,
    Student, Teacher, TeacherAssignment, Evaluation, EvaluationDocument,
    Absence, Schedule, Deliberation, Announcement, LibraryResource,
    Notification, Payment, PaymentReceipt,
)


# ─── Auth ────────────────────────────────────────────────────

class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'email', 'name', 'is_active']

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
    class Meta:
        model = School
        fields = '__all__'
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
    class Meta:
        model = AcademicYear
        fields = ['id', 'label', 'system_type', 'is_active', 'archived']
        read_only_fields = ['id']


class LevelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Level
        fields = ['id', 'name', 'order']
        read_only_fields = ['id']


class ClassSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(source='level.name', read_only=True)
    student_count = serializers.IntegerField(source='students.count', read_only=True)

    class Meta:
        model = Class
        fields = ['id', 'name', 'level', 'level_name', 'academic_year', 'student_count']
        read_only_fields = ['id']


class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ['id', 'name', 'coefficient']
        read_only_fields = ['id']


# ─── People ──────────────────────────────────────────────────

class StudentSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='current_class.name', read_only=True)

    class Meta:
        model = Student
        fields = ['id', 'name', 'email', 'current_class', 'class_name', 'parent', 'parent_name']
        read_only_fields = ['id']


class TeacherSerializer(serializers.ModelSerializer):
    class Meta:
        model = Teacher
        fields = ['id', 'name', 'email', 'user']
        read_only_fields = ['id']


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
    student_name = serializers.CharField(source='student.name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = Evaluation
        fields = ['id', 'student', 'student_name', 'subject', 'subject_name',
                  'grade', 'type', 'term', 'date', 'created_at']
        read_only_fields = ['id', 'created_at']


class EvaluationDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = EvaluationDocument
        fields = ['id', 'evaluation', 'file_name', 'file_url', 'doc_type', 'uploaded_by', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at']


# ─── Other Models ────────────────────────────────────────────

class AbsenceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)

    class Meta:
        model = Absence
        fields = ['id', 'student', 'student_name', 'date', 'reason']
        read_only_fields = ['id']


class ScheduleSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='class_obj.name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    teacher_name = serializers.CharField(source='teacher.name', read_only=True)

    class Meta:
        model = Schedule
        fields = ['id', 'class_obj', 'class_name', 'subject', 'subject_name',
                  'teacher', 'teacher_name', 'day', 'start_time', 'end_time', 'room']
        read_only_fields = ['id']


class DeliberationSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='class_obj.name', read_only=True)

    class Meta:
        model = Deliberation
        fields = ['id', 'class_obj', 'class_name', 'term', 'validated', 'validated_at']
        read_only_fields = ['id']


class AnnouncementSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.get_full_name', read_only=True)

    class Meta:
        model = Announcement
        fields = ['id', 'title', 'content', 'author', 'author_name',
                  'target_roles', 'category', 'created_at']
        read_only_fields = ['id', 'created_at']


class LibraryResourceSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = LibraryResource
        fields = ['id', 'title', 'description', 'file_url', 'subject', 'subject_name',
                  'uploaded_by', 'created_at']
        read_only_fields = ['id', 'created_at']


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'title', 'message', 'type', 'read', 'link', 'created_at']
        read_only_fields = ['id', 'created_at']


class PaymentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)

    class Meta:
        model = Payment
        fields = ['id', 'student', 'student_name', 'type', 'label',
                  'amount', 'amount_paid', 'status', 'due_date', 'paid_at', 'created_at']
        read_only_fields = ['id', 'created_at']


class PaymentReceiptSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentReceipt
        fields = ['id', 'payment', 'receipt_number', 'amount', 'generated_at']
        read_only_fields = ['id', 'generated_at']
