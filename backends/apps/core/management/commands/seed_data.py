"""
Management command — seed database with demo data matching frontend mocks.
Usage: python manage.py seed_data
"""
import uuid
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from apps.core.models import (
    School, UserRole, AcademicYear, Level, Class, Subject,
    Student, Teacher, TeacherAssignment,
)


class Command(BaseCommand):
    help = 'Seed la base de données avec des données de démonstration'

    def handle(self, *args, **options):
        self.stdout.write('Création des données de démonstration...')

        # ─── École ──────────────────────────────────────────
        school, _ = School.objects.get_or_create(
            code='LYC-EXC',
            defaults={
                'name': 'Lycée Excellence',
                'city': 'Dakar',
                'type': 'private',
                'academic_system': 'trimester',
                'director_name': 'M. Abdoulaye Ndiaye',
                'director_title': "Directeur d'Établissement",
                'contact_email': 'direction@lycee-excellence.sn',
                'contact_phone': '+221 33 800 00 00',
            },
        )
        self.stdout.write(f'  École: {school.name}')

        # ─── Utilisateurs ──────────────────────────────────
        users_data = [
            ('directeur@ecole.fr', 'directeur123', 'M.', 'Diop', 'directeur'),
            ('censeur@ecole.fr', 'censeur123', 'M.', 'Ndiaye', 'censeur'),
            ('secretaire@ecole.fr', 'secretaire123', 'Mme', 'Sow', 'secretaire'),
            ('comptable@ecole.fr', 'comptable123', 'Mme', 'Niang', 'comptable'),
            ('leclerc@ecole.fr', 'teacher123', 'M.', 'Leclerc', 'enseignant'),
            ('fatou@parent.fr', 'parent123', 'Fatou', 'Diallo', 'parent'),
            ('aminata@ecole.fr', 'student123', 'Aminata', 'Diallo', 'eleve'),
            ('superadmin@ecole.fr', 'super123', 'Super', 'Admin', 'superadmin'),
        ]

        created_users = {}
        for email, password, first, last, role in users_data:
            user, created = User.objects.get_or_create(
                username=email,
                defaults={
                    'email': email,
                    'first_name': first,
                    'last_name': last,
                },
            )
            if created:
                user.set_password(password)
                user.save()
            UserRole.objects.get_or_create(user=user, school=school, role=role)
            created_users[role] = user
            self.stdout.write(f'  User: {email} ({role})')

        # ─── Année scolaire ─────────────────────────────────
        year, _ = AcademicYear.objects.get_or_create(
            school=school, label='2025-2026',
            defaults={'system_type': 'trimester', 'is_active': True},
        )

        # ─── Niveaux & Classes ──────────────────────────────
        levels_data = [
            ('6ème', 1, ['6eA', '6eB']),
            ('5ème', 2, ['5eA', '5eB']),
            ('4ème', 3, ['4eA']),
            ('3ème', 4, ['3eA']),
        ]

        created_classes = {}
        for level_name, order, class_names in levels_data:
            level, _ = Level.objects.get_or_create(
                school=school, name=level_name,
                defaults={'order': order},
            )
            for cn in class_names:
                cls, _ = Class.objects.get_or_create(
                    school=school, name=cn, academic_year=year,
                    defaults={'level': level},
                )
                created_classes[cn] = cls

        # ─── Matières ────────────────────────────────────────
        subjects_data = [
            ('Mathématiques', 4), ('Français', 3), ('Physique-Chimie', 3),
            ('SVT', 2), ('Histoire-Géo', 2), ('Anglais', 2),
            ('Éducation Physique', 1), ('Philosophie', 2),
        ]
        created_subjects = {}
        for name, coef in subjects_data:
            sub, _ = Subject.objects.get_or_create(
                school=school, name=name,
                defaults={'coefficient': coef},
            )
            created_subjects[name] = sub

        # ─── Enseignant + Affectations ──────────────────────
        teacher_user = created_users.get('enseignant')
        if teacher_user:
            teacher, _ = Teacher.objects.get_or_create(
                school=school, user=teacher_user,
                defaults={'name': 'M. Leclerc', 'email': 'leclerc@ecole.fr'},
            )
            for cls in created_classes.values():
                TeacherAssignment.objects.get_or_create(
                    school=school, teacher=teacher,
                    class_obj=cls, subject=created_subjects['Mathématiques'],
                )

        # ─── Élèves ──────────────────────────────────────────
        parent_user = created_users.get('parent')
        student_user = created_users.get('eleve')

        students_data = [
            ('Aminata Diallo', '6eA', student_user, parent_user),
            ('Moussa Sarr', '6eA', None, parent_user),
            ('Fatimata Bâ', '6eB', None, None),
            ('Ousmane Fall', '5eA', None, None),
            ('Aïssatou Ndiaye', '5eB', None, None),
            ('Ibrahima Sy', '4eA', None, None),
            ('Mariama Gueye', '3eA', None, None),
        ]
        for name, cls_name, user, parent in students_data:
            Student.objects.get_or_create(
                school=school, name=name,
                defaults={
                    'email': f'{name.split()[0].lower()}@eleve.sn',
                    'current_class': created_classes.get(cls_name),
                    'user': user,
                    'parent': parent,
                    'parent_name': parent.get_full_name() if parent else '',
                },
            )

        self.stdout.write(self.style.SUCCESS(
            f'✅ Seed terminé : {school.name} — '
            f'{User.objects.count()} users, {Student.objects.count()} élèves, '
            f'{Class.objects.count()} classes, {Subject.objects.count()} matières'
        ))
