"""
Admin — ÉcoleManager
"""
from django.contrib import admin
from .models import (
    School, UserRole, AcademicYear, Level, Class, Subject,
    Student, Teacher, TeacherAssignment, Evaluation, EvaluationDocument,
    Absence, Schedule, Deliberation, Announcement, LibraryResource,
    Notification, Payment, PaymentReceipt,
    Conversation, ConversationParticipant, Message,
)


@admin.register(School)
class SchoolAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'city', 'type', 'director_name', 'is_active', 'created_at']
    list_filter = ['type', 'is_active']
    search_fields = ['name', 'code']


@admin.register(UserRole)
class UserRoleAdmin(admin.ModelAdmin):
    list_display = ['user', 'school', 'role']
    list_filter = ['role', 'school']


@admin.register(AcademicYear)
class AcademicYearAdmin(admin.ModelAdmin):
    list_display = ['label', 'school', 'system_type', 'is_active', 'archived']
    list_filter = ['is_active', 'archived', 'school']


@admin.register(Level)
class LevelAdmin(admin.ModelAdmin):
    list_display = ['name', 'order', 'school']
    list_filter = ['school']


@admin.register(Class)
class ClassAdmin(admin.ModelAdmin):
    list_display = ['name', 'level', 'academic_year', 'school']
    list_filter = ['level', 'school']


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ['name', 'coefficient', 'school']
    list_filter = ['school']


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'current_class', 'school']
    list_filter = ['current_class', 'school']
    search_fields = ['name', 'email']


@admin.register(Teacher)
class TeacherAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'school']
    search_fields = ['name', 'email']


@admin.register(Evaluation)
class EvaluationAdmin(admin.ModelAdmin):
    list_display = ['student', 'subject', 'grade', 'type', 'term', 'date']
    list_filter = ['type', 'term', 'school']


@admin.register(Absence)
class AbsenceAdmin(admin.ModelAdmin):
    list_display = ['student', 'date', 'reason', 'school']
    list_filter = ['date', 'school']


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['student', 'label', 'amount', 'status', 'due_date']
    list_filter = ['status', 'type', 'school']


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ['subject', 'school', 'created_at', 'updated_at']
    list_filter = ['school']


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ['sender', 'conversation', 'content_preview', 'read', 'created_at']
    list_filter = ['read']

    def content_preview(self, obj):
        return obj.content[:80]
    content_preview.short_description = 'Contenu'


admin.site.register(TeacherAssignment)
admin.site.register(EvaluationDocument)
admin.site.register(Schedule)
admin.site.register(Deliberation)
admin.site.register(Announcement)
admin.site.register(LibraryResource)
admin.site.register(Notification)
admin.site.register(PaymentReceipt)
admin.site.register(ConversationParticipant)
