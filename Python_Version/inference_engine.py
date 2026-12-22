"""Rule-based academic advisor: forward chaining plus practical planning helpers."""
import json
from pathlib import Path

KB = json.loads(Path(__file__).with_name('knowledge_base.json').read_text(encoding='utf-8'))
PROGRAMS = {p['id']: p for p in KB['programs']}
MODULES = {m['id']: m for m in KB['learning_modules']}


def _validate_answers(answers):
    expected = {q['id'] for q in KB['questions']}
    if not isinstance(answers, dict) or set(answers) != expected or any(type(v) is not bool for v in answers.values()):
        raise ValueError('Answer all nine questions with true or false.')


def recommend(answers):
    """Evaluate all rules using fixed-point forward chaining."""
    _validate_answers(answers)
    facts = {q for q, answer in answers.items() if answer}
    inferred = []
    changed = True
    while changed:
        changed = False
        for rule in KB['derived']:
            if set(rule['when']) <= facts and rule['fact'] not in facts:
                facts.add(rule['fact'])
                inferred.append(rule['fact'])
                changed = True
    results = []
    for program in KB['programs']:
        rules = [r for r in KB['rules'] if r['program'] == program['id']]
        fired = [r for r in rules if set(r['when']) <= facts]
        score = sum(r['weight'] for r in fired)
        max_score = sum(r['weight'] for r in rules)
        results.append({
            'id': program['id'], 'score': score, 'max_score': max_score,
            'evidence_percent': round(100 * score / max_score, 1) if max_score else 0,
            'matches': [{'id': r['id'], 'reason': r['reason'], 'weight': r['weight'], 'when': r['when']} for r in fired]
        })
    best = max(r['score'] for r in results)
    winners = [r['id'] for r in results if best > 0 and r['score'] == best]
    return {
        'results': results, 'winners': winners,
        'status': 'insufficient' if not winners else 'tie' if len(winners) > 1 else 'recommended',
        'inferred': sorted(inferred), 'positive_facts': sorted(q for q, v in answers.items() if v),
        'explanation': 'Scores represent matched rule points, not probabilities, model confidence or admission likelihood.'
    }


def _validate_completed(completed_ids, program_id=None):
    if not isinstance(completed_ids, list) or any(not isinstance(x, str) for x in completed_ids):
        raise ValueError('Completed modules must be supplied as a list of module IDs.')
    if len(completed_ids) != len(set(completed_ids)):
        raise ValueError('A completed module may only be selected once.')
    unknown = sorted(set(completed_ids) - set(MODULES))
    if unknown:
        raise ValueError('Unknown module ID(s): ' + ', '.join(unknown))
    if program_id and any(MODULES[x]['program'] != program_id for x in completed_ids):
        raise ValueError('Choose completed modules from the selected program only.')
    return set(completed_ids)


def check_prerequisites(module_id, completed_ids):
    if not isinstance(module_id, str) or module_id not in MODULES:
        raise ValueError('Choose a valid learning module.')
    completed = _validate_completed(completed_ids, MODULES[module_id]['program'])
    module = MODULES[module_id]
    missing_ids = [x for x in module['prerequisites'] if x not in completed]
    return {
        'module': module,
        'eligible': not missing_ids,
        'missing': [MODULES[x] for x in missing_ids],
        'message': 'All listed demo prerequisites are complete.' if not missing_ids else 'Complete the missing modules first.'
    }


def plan_semester(program_id, completed_ids, limit=3):
    if program_id not in PROGRAMS:
        raise ValueError('Choose AI, CS or IS.')
    if isinstance(limit, bool) or not isinstance(limit, int) or not 1 <= limit <= 5:
        raise ValueError('Choose between 1 and 5 modules for the plan.')
    completed = _validate_completed(completed_ids, program_id)
    remaining = [m for m in KB['learning_modules'] if m['program'] == program_id and m['id'] not in completed]
    plan = []
    working = set(completed)
    while remaining and len(plan) < limit:
        available = next((m for m in remaining if set(m['prerequisites']) <= working), None)
        if available is None:
            break
        plan.append(available)
        working.add(available['id'])
        remaining.remove(available)
    blocked = []
    for module in remaining:
        missing = [MODULES[x]['title'] for x in module['prerequisites'] if x not in working]
        blocked.append({'module': module, 'missing': missing})
    return {
        'program': PROGRAMS[program_id], 'completed_count': len(completed),
        'plan': plan, 'blocked': blocked,
        'notice': 'Suggested learning sequence using illustrative project modules only. It is not an official MUST semester registration plan.'
    }


def assess_risk(gpa, failed_courses, completed_credits):
    if isinstance(gpa, bool) or not isinstance(gpa, (int, float)) or not 0 <= float(gpa) <= 4:
        raise ValueError('GPA must be a number from 0.00 to 4.00.')
    if isinstance(failed_courses, bool) or not isinstance(failed_courses, int) or not 0 <= failed_courses <= 30:
        raise ValueError('Failed-course count must be a whole number from 0 to 30.')
    if isinstance(completed_credits, bool) or not isinstance(completed_credits, int) or not 0 <= completed_credits <= 140:
        raise ValueError('Completed credits must be a whole number from 0 to 140.')

    policy = KB['risk_policy']
    points, reasons = 0, []
    if gpa < policy['gpa_low_threshold']:
        points += 2
        reasons.append({'rule': 'AR01', 'reason': f'GPA is below the demo threshold of {policy["gpa_low_threshold"]:.1f}.', 'points': 2})
    elif gpa < policy['gpa_watch_threshold']:
        points += 1
        reasons.append({'rule': 'AR02', 'reason': f'GPA is below the demo watch threshold of {policy["gpa_watch_threshold"]:.1f}.', 'points': 1})
    if failed_courses >= policy['failed_course_high']:
        points += 2
        reasons.append({'rule': 'AR03', 'reason': 'Two or more failed courses were reported.', 'points': 2})
    elif failed_courses == policy['failed_course_watch']:
        points += 1
        reasons.append({'rule': 'AR04', 'reason': 'One failed course was reported.', 'points': 1})

    level = 'high' if points >= 3 else 'moderate' if points >= 1 else 'low'
    actions = {
        'high': ['Contact an academic advisor promptly.', 'Review failed or difficult subjects and ask about available support.', 'Create a realistic weekly study and assessment plan.'],
        'moderate': ['Monitor your GPA and course performance during the semester.', 'Ask instructors for help early in challenging subjects.', 'Review prerequisites before planning the next study period.'],
        'low': ['Keep reviewing your progress during the semester.', 'Maintain a balanced workload and regular study routine.', 'Recheck official requirements before registration.']
    }
    return {
        'level': level, 'points': points, 'reasons': reasons,
        'actions': actions[level], 'completed_credits': completed_credits,
        'remaining_credits': 140 - completed_credits,
        'progress_percent': round(completed_credits / 140 * 100, 1),
        'notice': policy['notice']
    }
