"""
URL routes — ÉcoleManager API
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'schools', views.SchoolViewSet, basename='schools')
router.register(r'roles', views.UserRoleViewSet, basename='roles')
router.register(r'academic-years', views.AcademicYearViewSet, basename='academic-years')
router.register(r'levels', views.LevelViewSet, basename='levels')
router.register(r'classes', views.ClassViewSet, basename='classes')
router.register(r'subjects', views.SubjectViewSet, basename='subjects')
router.register(r'students', views.StudentViewSet, basename='students')
router.register(r'teachers', views.TeacherViewSet, basename='teachers')
router.register(r'teacher-assignments', views.TeacherAssignmentViewSet, basename='teacher-assignments')
router.register(r'evaluations', views.EvaluationViewSet, basename='evaluations')
router.register(r'evaluation-docs', views.EvaluationDocumentViewSet, basename='evaluation-docs')
router.register(r'absences', views.AbsenceViewSet, basename='absences')
router.register(r'schedules', views.ScheduleViewSet, basename='schedules')
router.register(r'deliberations', views.DeliberationViewSet, basename='deliberations')
router.register(r'announcements', views.AnnouncementViewSet, basename='announcements')
router.register(r'library', views.LibraryResourceViewSet, basename='library')
router.register(r'notifications', views.NotificationViewSet, basename='notifications')
router.register(r'payments', views.PaymentViewSet, basename='payments')
router.register(r'payment-receipts', views.PaymentReceiptViewSet, basename='payment-receipts')
router.register(r'messaging/conversations', views.ConversationViewSet, basename='messaging-conversations')

urlpatterns = [
    # Auth endpoints
    path('auth/token/', views.login_view, name='auth-login'),
    path('auth/token/blacklist/', views.logout_view, name='auth-logout'),
    path('auth/me/', views.me_view, name='auth-me'),
    path('auth/register/', views.register_view, name='auth-register'),
    path('auth/password-reset/', views.password_reset_view, name='auth-password-reset'),
    path('auth/password-reset/confirm/', views.password_reset_confirm_view, name='auth-password-reset-confirm'),

    # Token refresh (Simple JWT built-in)
    path('auth/token/refresh/', 
         __import__('rest_framework_simplejwt.views', fromlist=['TokenRefreshView']).TokenRefreshView.as_view(),
         name='auth-refresh'),

    # Statistics
    path('statistics/dashboard/', views.dashboard_stats, name='stats-dashboard'),

    # Rankings
    path('rankings/', views.rankings_view, name='rankings'),

    # Bulletin PDF generation
    path('bulletins/generate/', views.generate_bulletin_view, name='bulletin-generate'),

    # Messaging contacts
    path('messaging/contacts/', views.messaging_contacts, name='messaging-contacts'),

    # Router URLs
    path('', include(router.urls)),
]
