"""
Models — ÉcoleManager Multi-Tenant
Tous les modèles métier héritent de TenantModel pour l'isolation par école.
"""
import uuid
from django.db import models
from django.contrib.auth.models import User


# ─── Base Multi-Tenant ──────────────────────────────────────

class TenantManager(models.Manager):
    """Manager qui filtre automatiquement par école courante."""

    def get_queryset(self):
        from .middleware import get_current_school
        qs = super().get_queryset()
        school = get_current_school()
        if school:
            return qs.filter(school=school)
        return qs


class TenantModel(models.Model):
    """Classe abstraite pour tous les modèles liés à une école."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    school = models.ForeignKey('School', on_delete=models.CASCADE, db_index=True)

    objects = TenantManager()
    all_objects = models.Manager()  # Manager sans filtre tenant

    class Meta:
        abstract = True


# ─── École (Tenant) ─────────────────────────────────────────

class School(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=20, unique=True, db_index=True)
    city = models.CharField(max_length=100, blank=True, default='')
    type = models.CharField(
        max_length=20,
        choices=[('public', 'Public'), ('private', 'Privé')],
        default='private',
    )
    academic_system = models.CharField(
        max_length=20,
        choices=[('trimester', 'Trimestre'), ('semester', 'Semestre')],
        default='trimester',
    )
    is_active = models.BooleanField(default=True)
    # School settings
    director_name = models.CharField(max_length=200, blank=True, default='')
    director_title = models.CharField(max_length=200, blank=True, default="Directeur d'Établissement")
    contact_email = models.EmailField(blank=True, default='')
    contact_phone = models.CharField(max_length=30, blank=True, default='')
    logo_url = models.URLField(blank=True, default='')
    signature_url = models.URLField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['is_active']),
        ]

    def __str__(self):
        return f"{self.name} ({self.code})"


# ─── Utilisateurs & Rôles ───────────────────────────────────

class UserRole(models.Model):
    ROLE_CHOICES = [
        ('directeur', 'Directeur'),
        ('censeur', 'Censeur'),
        ('secretaire', 'Secrétaire'),
        ('comptable', 'Comptable'),
        ('enseignant', 'Enseignant'),
        ('parent', 'Parent'),
        ('eleve', 'Élève'),
        ('superadmin', 'Super Admin'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='roles')
    school = models.ForeignKey(School, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)

    class Meta:
        unique_together = ('user', 'school', 'role')
        indexes = [models.Index(fields=['school', 'role'])]

    def __str__(self):
        return f"{self.user.get_full_name()} — {self.role} @ {self.school.code}"


# ─── Année scolaire ─────────────────────────────────────────

class AcademicYear(TenantModel):
    label = models.CharField(max_length=20)  # "2025-2026"
    system_type = models.CharField(
        max_length=20,
        choices=[('trimester', 'Trimestre'), ('semester', 'Semestre')],
        default='trimester',
    )
    is_active = models.BooleanField(default=False)
    archived = models.BooleanField(default=False)

    class Meta:
        ordering = ['-label']
        constraints = [
            models.UniqueConstraint(
                fields=['school', 'is_active'],
                condition=models.Q(is_active=True),
                name='unique_active_year_per_school',
            )
        ]

    def __str__(self):
        return self.label


# ─── Niveaux & Classes ──────────────────────────────────────

class Level(TenantModel):
    name = models.CharField(max_length=50)
    order = models.IntegerField(default=0)

    class Meta:
        ordering = ['order']
        unique_together = ('school', 'name')

    def __str__(self):
        return self.name


class Class(TenantModel):
    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name='classes')
    name = models.CharField(max_length=50)
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE, related_name='classes')

    class Meta:
        verbose_name_plural = 'Classes'
        unique_together = ('school', 'name', 'academic_year')
        ordering = ['level__order', 'name']

    def __str__(self):
        return self.name


# ─── Matières ────────────────────────────────────────────────

class Subject(TenantModel):
    name = models.CharField(max_length=100)
    coefficient = models.DecimalField(max_digits=3, decimal_places=1, default=1)

    class Meta:
        unique_together = ('school', 'name')
        ordering = ['name']

    def __str__(self):
        return self.name


# ─── Élèves & Enseignants ───────────────────────────────────

class Student(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    name = models.CharField(max_length=200)
    email = models.EmailField(blank=True)
    current_class = models.ForeignKey(Class, on_delete=models.SET_NULL, null=True, blank=True, related_name='students')
    parent = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='children')
    parent_name = models.CharField(max_length=200, blank=True, default='')

    class Meta:
        indexes = [models.Index(fields=['school', 'current_class'])]
        ordering = ['name']

    def __str__(self):
        return self.name


class Teacher(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    name = models.CharField(max_length=200)
    email = models.EmailField()

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class TeacherAssignment(TenantModel):
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE, related_name='assignments')
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('teacher', 'class_obj', 'subject')

    def __str__(self):
        return f"{self.teacher.name} → {self.subject.name} ({self.class_obj.name})"


# ─── Évaluations & Documents ────────────────────────────────

class Evaluation(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='evaluations')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    grade = models.DecimalField(max_digits=4, decimal_places=2)
    type = models.CharField(
        max_length=20,
        choices=[('interrogation', 'Interrogation'), ('devoir', 'Devoir')],
    )
    term = models.IntegerField()
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['school', 'student', 'term']),
            models.Index(fields=['school', 'subject', 'type']),
        ]

    def __str__(self):
        return f"{self.student.name} — {self.subject.name}: {self.grade}/20"


class EvaluationDocument(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    evaluation = models.ForeignKey(Evaluation, on_delete=models.CASCADE, related_name='documents')
    file_name = models.CharField(max_length=200)
    file_url = models.URLField()
    doc_type = models.CharField(
        max_length=20,
        choices=[('epreuve', 'Épreuve'), ('correction', 'Correction')],
    )
    uploaded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.doc_type} — {self.file_name}"


# ─── Absences ────────────────────────────────────────────────

class Absence(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='absences')
    date = models.DateField()
    reason = models.CharField(max_length=200, blank=True, default='')

    class Meta:
        indexes = [models.Index(fields=['school', 'student', 'date'])]

    def __str__(self):
        return f"{self.student.name} — {self.date}"


# ─── Emploi du temps ────────────────────────────────────────

class Schedule(TenantModel):
    DAY_CHOICES = [
        ('monday', 'Lundi'), ('tuesday', 'Mardi'), ('wednesday', 'Mercredi'),
        ('thursday', 'Jeudi'), ('friday', 'Vendredi'),
    ]
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE, related_name='schedules')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE)
    day = models.CharField(max_length=10, choices=DAY_CHOICES)
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=50, blank=True, default='')

    class Meta:
        indexes = [models.Index(fields=['school', 'class_obj', 'day'])]

    def __str__(self):
        return f"{self.class_obj.name} — {self.subject.name} ({self.day})"


# ─── Délibérations ──────────────────────────────────────────

class Deliberation(TenantModel):
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE)
    term = models.IntegerField()
    validated = models.BooleanField(default=False)
    validated_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Délib. {self.class_obj.name} T{self.term}"


# ─── Annonces ────────────────────────────────────────────────

class Announcement(TenantModel):
    title = models.CharField(max_length=200)
    content = models.TextField()
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    target_roles = models.JSONField(default=list)
    category = models.CharField(
        max_length=20,
        choices=[
            ('general', 'Général'), ('reunion', 'Réunion'),
            ('vacances', 'Vacances'), ('examen', 'Examen'),
            ('evenement', 'Événement'),
        ],
        default='general',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


# ─── Bibliothèque ───────────────────────────────────────────

class LibraryResource(TenantModel):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    file_url = models.URLField()
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


# ─── Notifications ──────────────────────────────────────────

class Notification(TenantModel):
    TYPE_CHOICES = [
        ('grade', 'Note'), ('absence', 'Absence'),
        ('bulletin', 'Bulletin'), ('announcement', 'Annonce'),
        ('devoir', 'Devoir'), ('payment', 'Paiement'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=200, blank=True, default='')
    message = models.CharField(max_length=500)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    read = models.BooleanField(default=False)
    link = models.CharField(max_length=200, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['school', 'user', 'read'])]

    def __str__(self):
        return f"{self.type}: {self.message[:50]}"


# ─── Paiements ──────────────────────────────────────────────

class Payment(TenantModel):
    TYPE_CHOICES = [
        ('tuition', 'Scolarité'), ('registration', 'Inscription'),
        ('transport', 'Transport'), ('canteen', 'Cantine'), ('other', 'Autre'),
    ]
    STATUS_CHOICES = [
        ('pending', 'En attente'), ('paid', 'Payé'),
        ('partial', 'Partiel'), ('overdue', 'En retard'),
    ]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='payments')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    label = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    due_date = models.DateField()
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.student.name} — {self.label}: {self.amount}"


class PaymentReceipt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    payment = models.OneToOneField(Payment, on_delete=models.CASCADE, related_name='receipt')
    receipt_number = models.CharField(max_length=50, unique=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    generated_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.receipt_number


# ─── Messagerie interne ─────────────────────────────────────

class Conversation(TenantModel):
    subject = models.CharField(max_length=200)
    participants = models.ManyToManyField(User, through='ConversationParticipant', related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return self.subject


class ConversationParticipant(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='conversation_participants')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='conversation_memberships')
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('conversation', 'user')
        indexes = [models.Index(fields=['conversation', 'user'])]

    def __str__(self):
        return f"{self.user.get_full_name()} in {self.conversation.subject}"


class Message(TenantModel):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    content = models.TextField()
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['conversation', 'created_at'])]

    def __str__(self):
        return f"{self.sender.get_full_name()}: {self.content[:50]}"
