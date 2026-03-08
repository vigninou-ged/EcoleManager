# Guide Backend Django REST — ÉcoleManager

## Architecture Multi-Tenant pour 100K+ écoles

### Prérequis

```
Python 3.12+
Django 5.x
Django REST Framework 3.15+
PostgreSQL 16+
Redis 7+
Celery 5+
```

### Variables d'environnement

```env
# Frontend
VITE_API_BASE_URL=http://localhost:8000/api

# Backend
DATABASE_URL=postgres://user:pass@localhost:5432/ecolemanager
REDIS_URL=redis://localhost:6379/0
SECRET_KEY=...
AWS_S3_BUCKET=ecolemanager-files
```

---

## 1️⃣ Modèles Django

### École (Tenant)

```python
class School(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=20, unique=True, db_index=True)
    type = models.CharField(choices=[('public', 'Public'), ('private', 'Privé')])
    academic_system = models.CharField(choices=[('trimester', 'Trimestre'), ('semester', 'Semestre')])
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=['code']), models.Index(fields=['is_active'])]
```

### Utilisateurs & Rôles

```python
class UserRole(models.Model):
    ROLE_CHOICES = [
        ('admin', 'Admin'), ('teacher', 'Enseignant'), ('parent', 'Parent'),
        ('student', 'Élève'), ('accountant', 'Comptable'), ('director', 'Directeur'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='roles')
    school = models.ForeignKey(School, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)

    class Meta:
        unique_together = ('user', 'school', 'role')
        indexes = [models.Index(fields=['school', 'role'])]
```

### Année scolaire

```python
class AcademicYear(TenantModel):
    label = models.CharField(max_length=20)  # "2025-2026"
    system_type = models.CharField(choices=[('trimester', 'Trimestre'), ('semester', 'Semestre')])
    is_active = models.BooleanField(default=False)
    archived = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['school', 'is_active'],
                condition=models.Q(is_active=True),
                name='unique_active_year_per_school'
            )
        ]
```

### Niveaux & Classes

```python
class Level(TenantModel):
    name = models.CharField(max_length=50)  # "6e", "Terminale"
    order = models.IntegerField()

    class Meta:
        ordering = ['order']
        unique_together = ('school', 'name')

class Class(TenantModel):
    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name='classes')
    name = models.CharField(max_length=50)  # "6e A"
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('school', 'name', 'academic_year')
```

### Élèves & Enseignants

```python
class Student(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True)
    name = models.CharField(max_length=200)
    email = models.EmailField()
    current_class = models.ForeignKey(Class, on_delete=models.SET_NULL, null=True, related_name='students')
    parent = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='children')
    parent_name = models.CharField(max_length=200)

    class Meta:
        indexes = [models.Index(fields=['school', 'current_class'])]

class Teacher(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    name = models.CharField(max_length=200)
    email = models.EmailField()

class TeacherAssignment(TenantModel):
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE, related_name='assignments')
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE)
    subject = models.ForeignKey('Subject', on_delete=models.CASCADE)

    class Meta:
        unique_together = ('teacher', 'class_obj', 'subject')
```

### Matières

```python
class Subject(TenantModel):
    name = models.CharField(max_length=100)
    coefficient = models.DecimalField(max_digits=3, decimal_places=1, default=1)

    class Meta:
        unique_together = ('school', 'name')
```

### Évaluations & Documents

```python
class Evaluation(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='evaluations')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    grade = models.DecimalField(max_digits=4, decimal_places=2)
    type = models.CharField(choices=[('interrogation', 'Interrogation'), ('devoir', 'Devoir')])
    term = models.IntegerField()  # 1, 2, 3 (trimestre) ou 1, 2 (semestre)
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['school', 'student', 'term']),
            models.Index(fields=['school', 'subject', 'type']),
        ]

class EvaluationDocument(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.CASCADE, related_name='documents')
    file_url = models.URLField()
    doc_type = models.CharField(choices=[('epreuve', 'Épreuve'), ('correction', 'Correction')])
    uploaded_at = models.DateTimeField(auto_now_add=True)
```

### Absences

```python
class Absence(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='absences')
    date = models.DateField()
    reason = models.CharField(max_length=200)

    class Meta:
        indexes = [models.Index(fields=['school', 'student', 'date'])]
```

### Emploi du temps

```python
class Schedule(TenantModel):
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE, related_name='schedules')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE)
    day = models.CharField(choices=[
        ('monday','Lundi'), ('tuesday','Mardi'), ('wednesday','Mercredi'),
        ('thursday','Jeudi'), ('friday','Vendredi'),
    ])
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=50)

    class Meta:
        indexes = [models.Index(fields=['school', 'class_obj', 'day'])]
```

### Délibérations

```python
class Deliberation(TenantModel):
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE)
    term = models.IntegerField()
    validated = models.BooleanField(default=False)
    validated_at = models.DateTimeField(null=True)
```

### Annonces

```python
class Announcement(TenantModel):
    title = models.CharField(max_length=200)
    content = models.TextField()
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    target_roles = models.JSONField(default=list)  # ["student", "parent"]
    created_at = models.DateTimeField(auto_now_add=True)
```

### Bibliothèque

```python
class LibraryResource(TenantModel):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    file_url = models.URLField()
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
```

### Notifications

```python
class Notification(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    message = models.CharField(max_length=500)
    type = models.CharField(choices=[
        ('grade', 'Note'), ('absence', 'Absence'),
        ('bulletin', 'Bulletin'), ('announcement', 'Annonce'),
    ])
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=['school', 'user', 'read'])]
```

### Paiements

```python
class Payment(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    type = models.CharField(choices=[('tuition', 'Scolarité'), ('fee', 'Frais'), ('other', 'Autre')])
    status = models.CharField(choices=[('pending', 'En attente'), ('paid', 'Payé'), ('overdue', 'En retard')])
    paid_at = models.DateTimeField(null=True)

class PaymentReceipt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    payment = models.OneToOneField(Payment, on_delete=models.CASCADE, related_name='receipt')
    receipt_number = models.CharField(max_length=50, unique=True)
    generated_at = models.DateTimeField(auto_now_add=True)
```

---

## 2️⃣ TenantModel (Base class)

```python
class TenantModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    school = models.ForeignKey(School, on_delete=models.CASCADE, db_index=True)

    class Meta:
        abstract = True

class TenantManager(models.Manager):
    def get_queryset(self):
        from .middleware import get_current_school
        school = get_current_school()
        if school:
            return super().get_queryset().filter(school=school)
        return super().get_queryset()
```

---

## 3️⃣ Middleware Tenant

```python
import threading

_thread_local = threading.local()

def get_current_school():
    return getattr(_thread_local, 'school', None)

class TenantMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.user.is_authenticated:
            # Récupérer l'école depuis le header ou le rôle actif
            school_id = request.headers.get('X-School-ID')
            if school_id:
                _thread_local.school = School.objects.get(id=school_id)
            else:
                # Fallback : première école de l'utilisateur
                role = request.user.roles.first()
                _thread_local.school = role.school if role else None
        
        response = self.get_response(request)
        _thread_local.school = None
        return response
```

---

## 4️⃣ Endpoints API

### Authentification (JWT)

| Méthode | Endpoint                              | Description              |
|---------|---------------------------------------|--------------------------|
| POST    | `/api/auth/token/`                    | Login → `{ access, refresh, user }` |
| POST    | `/api/auth/token/refresh/`            | Refresh token            |
| POST    | `/api/auth/token/blacklist/`          | Logout                   |
| GET     | `/api/auth/me/`                       | Utilisateur courant      |
| POST    | `/api/auth/register/`                 | Inscription              |
| POST    | `/api/auth/password-reset/`           | Reset password           |
| POST    | `/api/auth/password-reset/confirm/`   | Confirmer reset          |

### Écoles (Multi-tenant)

| Méthode | Endpoint             | Description              |
|---------|----------------------|--------------------------|
| GET     | `/api/schools/`      | Écoles de l'utilisateur  |
| POST    | `/api/schools/`      | Créer une école          |
| GET     | `/api/schools/{id}/` | Détail                   |
| PUT     | `/api/schools/{id}/` | Modifier                 |

### CRUD standard (filtrés par school_id automatiquement)

| Ressource        | Endpoint                 | Filtres principaux                    |
|-------------------|--------------------------|----------------------------------------|
| Années scolaires  | `/api/academic-years/`   | `is_active`, `archived`               |
| Niveaux           | `/api/levels/`           | —                                      |
| Classes           | `/api/classes/`          | `level_id`, `academic_year_id`        |
| Élèves            | `/api/students/`         | `class_id`, `parent_id`, `search`     |
| Enseignants       | `/api/teachers/`         | `class_id`, `subject_id`             |
| Matières          | `/api/subjects/`         | —                                      |
| Évaluations       | `/api/evaluations/`      | `student_id`, `subject_id`, `term`, `type` |
| Documents épreuves| `/api/evaluation-docs/`  | `evaluation_id`                       |
| Absences          | `/api/absences/`         | `student_id`, `class_id`, `date`     |
| Emplois du temps  | `/api/schedules/`        | `class_id`, `teacher_id`, `day`      |
| Délibérations     | `/api/deliberations/`    | `class_id`, `term`                   |
| Annonces          | `/api/announcements/`    | `target_roles`                        |
| Bibliothèque      | `/api/library/`          | `subject_id`                          |
| Notifications     | `/api/notifications/`    | `read`, `type`                        |
| Paiements         | `/api/payments/`         | `student_id`, `status`               |
| Reçus             | `/api/payment-receipts/` | `payment_id`                          |
| Rôles             | `/api/roles/`            | `user_id`, `role`                    |

### Endpoints spéciaux

| Méthode | Endpoint                            | Description                      |
|---------|-------------------------------------|----------------------------------|
| GET     | `/api/students/{id}/average/`       | Moyenne (filtre: `term`)         |
| GET     | `/api/statistics/dashboard/`        | Stats globales école             |
| GET     | `/api/statistics/performance/`      | Performance par classe/matière   |
| GET     | `/api/statistics/attendance/`       | Taux d'absentéisme               |
| POST    | `/api/evaluation-docs/presign/`     | URL présignée pour upload S3     |

---

## 5️⃣ Configuration Django

### settings.py

```python
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.ScopedRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'school_api': '1000/hour',
        'auth': '20/minute',
    },
}

MIDDLEWARE = [
    ...
    'apps.core.middleware.TenantMiddleware',
]

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'CONN_MAX_AGE': 600,
        'CONN_HEALTH_CHECKS': True,
        'OPTIONS': {'sslmode': 'require'},
    }
}

CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': os.environ.get('REDIS_URL'),
        'TIMEOUT': 300,
    }
}

CELERY_BROKER_URL = os.environ.get('REDIS_URL')
```

### CORS

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:8080",
    "https://ecolemanager.com",
]
```

---

## 6️⃣ Tâches asynchrones (Celery)

```python
@shared_task
def send_grade_notification(evaluation_id):
    """Notifier le parent quand une note est saisie."""
    ...

@shared_task
def send_absence_notification(absence_id):
    """Notifier le parent d'une absence."""
    ...

@shared_task
def generate_bulletin_pdf(student_id, term):
    """Générer le PDF du bulletin et le stocker sur S3."""
    ...

@shared_task
def send_email_notification(user_id, subject, body):
    """Envoyer un email via SMTP."""
    ...
```

---

## 7️⃣ Scalabilité — Checklist

| ✅ | Technique                                           |
|----|------------------------------------------------------|
| ☐  | Partitionnement PostgreSQL par `school_id` (hash)   |
| ☐  | PgBouncer en mode transaction                        |
| ☐  | Read replicas pour les requêtes de lecture           |
| ☐  | Redis cache pour dashboards et classements           |
| ☐  | Celery workers pour notifications et exports         |
| ☐  | Rate limiting par école                              |
| ☐  | CDN pour fichiers statiques et uploads               |
| ☐  | Monitoring Prometheus + Grafana                      |
| ☐  | Sentry pour le tracking d'erreurs                    |
| ☐  | CI/CD avec migrations automatiques                   |
| ☐  | Health checks et auto-scaling                        |

---

*Mis à jour le 08/03/2026 — Architecture multi-tenant scalable pour 100 000+ établissements.*
