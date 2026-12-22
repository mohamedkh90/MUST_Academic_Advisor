import itertools
import unittest
from inference_engine import KB, recommend, plan_semester, check_prerequisites, assess_risk


class TestAdvisor(unittest.TestCase):
    def answers(self, *yes):
        return {q['id']: q['id'] in yes for q in KB['questions']}

    def test_ai(self):
        result = recommend(self.answers('data', 'math', 'intelligent'))
        self.assertEqual(result['winners'], ['ai'])
        self.assertEqual(result['results'][0]['score'], 9)
        self.assertIn('ai_foundation', result['inferred'])

    def test_cs(self):
        self.assertEqual(recommend(self.answers('coding', 'algorithms', 'systems'))['winners'], ['cs'])

    def test_is(self):
        self.assertEqual(recommend(self.answers('database', 'business', 'analysis'))['winners'], ['is'])

    def test_tie(self):
        self.assertEqual(recommend(self.answers('data', 'coding'))['status'], 'tie')

    def test_empty(self):
        self.assertEqual(recommend(self.answers())['status'], 'insufficient')

    def test_invalid_answers(self):
        with self.assertRaises(ValueError):
            recommend({'data': True})

    def test_all(self):
        result = recommend(self.answers(*[q['id'] for q in KB['questions']]))
        self.assertEqual(result['winners'], ['ai', 'cs', 'is'])

    def test_exhaustive_512_inputs(self):
        ids = [q['id'] for q in KB['questions']]
        for bits in itertools.product([False, True], repeat=9):
            result = recommend(dict(zip(ids, bits)))
            for program in result['results']:
                self.assertTrue(0 <= program['score'] <= program['max_score'])
                self.assertEqual(program['score'], sum(match['weight'] for match in program['matches']))
                self.assertAlmostEqual(program['evidence_percent'], 100 * program['score'] / program['max_score'], delta=0.05)

    def test_planner_respects_prerequisites(self):
        result = plan_semester('ai', [], 5)
        planned = [m['id'] for m in result['plan']]
        positions = {module_id: index for index, module_id in enumerate(planned)}
        for module in result['plan']:
            for prerequisite in module['prerequisites']:
                self.assertLess(positions[prerequisite], positions[module['id']])
        self.assertEqual(planned[0], 'ai_python')

    def test_prerequisite_checker(self):
        result = check_prerequisites('ai_ml', ['ai_python', 'ai_math', 'ai_stats'])
        self.assertTrue(result['eligible'])
        blocked = check_prerequisites('ai_ml', ['ai_python'])
        self.assertFalse(blocked['eligible'])
        self.assertEqual({m['id'] for m in blocked['missing']}, {'ai_math', 'ai_stats'})

    def test_planner_rejects_cross_program_modules(self):
        with self.assertRaises(ValueError):
            plan_semester('ai', ['cs_programming'], 3)

    def test_risk_levels(self):
        self.assertEqual(assess_risk(3.2, 0, 30)['level'], 'low')
        self.assertEqual(assess_risk(2.3, 0, 30)['level'], 'moderate')
        self.assertEqual(assess_risk(1.7, 2, 30)['level'], 'high')

    def test_risk_validation(self):
        with self.assertRaises(ValueError):
            assess_risk(4.5, 0, 20)
        with self.assertRaises(ValueError):
            assess_risk(3.0, -1, 20)


if __name__ == '__main__':
    unittest.main(verbosity=2)
