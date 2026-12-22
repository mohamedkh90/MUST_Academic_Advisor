% Author-defined advising rules. Positive evidence only.
question(data).
question(math).
question(intelligent).
question(coding).
question(algorithms).
question(systems).
question(database).
question(business).
question(analysis).
program(ai).
program(cs).
program(is).
derived('D01', [data,math], ai_foundation).
derived('D02', [coding,algorithms], cs_foundation).
derived('D03', [database,business], is_foundation).
rule('R01', [data], ai, 2, 'Interest in data patterns supports AI.').
rule('R02', [math], ai, 2, 'Mathematical interest supports AI.').
rule('R03', [intelligent], ai, 3, 'Intelligent systems are directly aligned with AI.').
rule('R04', [coding], cs, 2, 'Programming interest supports CS.').
rule('R05', [algorithms], cs, 2, 'Algorithmic problem solving supports CS.').
rule('R06', [systems], cs, 3, 'Application and system development supports CS.').
rule('R07', [database], is, 2, 'Database interest supports IS.').
rule('R08', [business], is, 2, 'Organizational workflows support IS.').
rule('R09', [analysis], is, 3, 'Information system design supports IS.').
rule('R10', [ai_foundation], ai, 2, 'Combined data and math interests strengthen AI fit.').
rule('R11', [cs_foundation], cs, 2, 'Combined coding and algorithms strengthen CS fit.').
rule('R12', [is_foundation], is, 2, 'Combined database and business interests strengthen IS fit.').
