"""
Services — ÉcoleManager
Logique métier centralisée : moyennes, classements, délibérations, verrouillage notes.
"""
from datetime import timedelta
from django.utils import timezone
from django.db.models import Avg

from .models import Evaluation, Student, Subject


LOCK_HOURS = 72


def is_grade_locked(evaluation):
    """Vérifie si une note est verrouillée (> 72h après création)."""
    if not evaluation.created_at:
        return False
    return timezone.now() > evaluation.created_at + timedelta(hours=LOCK_HOURS)


def compute_subject_averages(student, term=None, school=None):
    """
    Calcule les moyennes par matière pour un élève.
    Retourne une liste de dicts : {subject_id, subject_name, coefficient, moy_interro, moy_devoir, moy_matiere, weighted}
    """
    evals = Evaluation.all_objects.filter(student=student)
    if school:
        evals = evals.filter(school=school)
    if term:
        evals = evals.filter(term=term)
    evals = evals.select_related('subject')

    subjects_data = {}
    for ev in evals:
        sid = str(ev.subject.id)
        if sid not in subjects_data:
            subjects_data[sid] = {
                'subject_id': sid,
                'subject_name': ev.subject.name,
                'coefficient': float(ev.subject.coefficient),
                'interrogations': [],
                'devoirs': [],
            }
        if ev.type == 'interrogation':
            subjects_data[sid]['interrogations'].append(float(ev.grade))
        else:
            subjects_data[sid]['devoirs'].append(float(ev.grade))

    results = []
    for data in subjects_data.values():
        moy_i = sum(data['interrogations']) / len(data['interrogations']) if data['interrogations'] else 0
        moy_d = sum(data['devoirs']) / len(data['devoirs']) if data['devoirs'] else 0
        has_grades = data['interrogations'] or data['devoirs']
        moy_m = round((moy_i + moy_d) / 2, 2) if has_grades else 0

        if moy_m > 0:
            results.append({
                'subject_id': data['subject_id'],
                'subject_name': data['subject_name'],
                'coefficient': data['coefficient'],
                'moyenne_interrogation': round(moy_i, 2),
                'moyenne_devoir': round(moy_d, 2),
                'moyenne_matiere': moy_m,
                'weighted': round(moy_m * data['coefficient'], 2),
            })
    return results


def compute_general_average(subject_averages):
    """Calcule la moyenne générale pondérée."""
    if not subject_averages:
        return 0
    total_weighted = sum(sa['weighted'] for sa in subject_averages)
    total_coef = sum(sa['coefficient'] for sa in subject_averages)
    return round(total_weighted / total_coef, 2) if total_coef > 0 else 0


def get_deliberation_status(moyenne):
    """Retourne le statut de délibération basé sur la moyenne."""
    if moyenne >= 10:
        return 'ADMIS', 'Résultats satisfaisants. Passage accordé.'
    if moyenne >= 8:
        return 'AJOURNÉ', 'Résultats insuffisants. Session de rattrapage requise.'
    return 'REFUSÉ', 'Résultats très insuffisants. Redoublement.'


def compute_class_rankings(class_obj, term, school=None):
    """
    Calcule le classement complet d'une classe.
    Retourne une liste triée par moyenne décroissante.
    """
    students = Student.all_objects.filter(current_class=class_obj)
    if school:
        students = students.filter(school=school)

    rankings = []
    for student in students:
        averages = compute_subject_averages(student, term=term, school=school)
        moyenne = compute_general_average(averages)
        status, comment = get_deliberation_status(moyenne)
        rankings.append({
            'student_id': str(student.id),
            'student_name': student.name,
            'class_name': class_obj.name,
            'moyenne_generale': moyenne,
            'status': status,
            'comment': comment,
        })

    rankings.sort(key=lambda x: x['moyenne_generale'], reverse=True)
    for i, r in enumerate(rankings):
        r['rank'] = i + 1

    return rankings
