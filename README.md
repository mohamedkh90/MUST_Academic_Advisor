# MUST Smart Academic Advisor | AI 303

Two independent implementations of a rule-based academic advising expert system for AI, Computer Science and Information Systems. The Python implementation is the enhanced version; the Prolog implementation is retained unchanged as the second reasoning approach.

## Project overview

This academic prototype helps new IT students explore AI, CS and IS through a transparent rule-based questionnaire. It is developed for AI 303 — Knowledge Representation at Misr University for Science and Technology (MUST).

| Version | Reasoning | Interface | Port |
| --- | --- | --- | --- |
| Python (enhanced) | Forward chaining | HTML, CSS, JavaScript | 8000 |
| SWI-Prolog | Backward chaining | HTML, CSS, JavaScript | 8001 |

## Getting started

Clone the repository:

```bash
git clone https://github.com/mohamedkh90/MUST_Academic_Advisor.git
cd MUST_Academic_Advisor
```

Alternatively, download and extract the ZIP from GitHub.

### Run on Windows

1. Open the project folder.
2. Install Python 3.10+ from https://www.python.org/downloads/ (enable **Add Python to PATH**).
3. Open `Python_Version` and double-click `START_PYTHON.bat` (or run `python app.py`).
4. Open **http://127.0.0.1:8000** in Chrome. Keep the terminal window open while using the website.
5. Stop the server with Ctrl+C.
6. To run Prolog, install SWI-Prolog from https://www.swi-prolog.org/Download.html, open `Prolog_Version`, run `swipl -q -s server.pl`, and open **http://127.0.0.1:8001**.

No third-party Python packages are required. The Python server uses the Python standard library.

### Run from a terminal (Windows, Linux or macOS)

Python 3.10+ (no external packages):

```bash
cd Python_Version
python app.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

For the Prolog implementation, use a separate terminal from the repository root with SWI-Prolog installed:

```bash
cd Prolog_Version
swipl -q -s server.pl
```

Open [http://127.0.0.1:8001](http://127.0.0.1:8001). Use Ctrl+C to stop a running server.

## Project structure

```text
MUST_Academic_Advisor/
├── Python_Version/
│   ├── app.py
│   ├── inference_engine.py
│   ├── knowledge_base.json
│   ├── test_engine.py
│   └── static/
├── Prolog_Version/
│   ├── server.pl
│   ├── inference_engine.pl
│   ├── knowledge_base.pl
│   ├── knowledge_base.json
│   ├── tests.pl
│   └── static/
└── Documentation/
    ├── Assignment.pdf
    ├── Project_Report.pdf
    ├── Presentation.pptx
    └── Python_Test_Results.txt
```

## Documentation

- [Project report](Documentation/Project_Report.pdf)
- [Presentation](Documentation/Presentation.pptx)
- [Assignment requirements](Documentation/Assignment.pdf)
- [Python test results](Documentation/Python_Test_Results.txt)
- [Arabic project explanation](شرح_المشروع.md)
- [Arabic Python development explanation](شرح_تطوير_Python.md)

## Python version features

### Shared core Expert System
- Three program profiles: AI, CS and IS.
- Nine Yes/No interest questions.
- Twelve weighted recommendation rules and three derived-fact rules.
- Forward chaining, transparent rule explanations, ties and insufficient-evidence handling.
- What-if scenario simulator that compares a changed answer set with the original recommendation.

### Six advanced features
1. **Explainable Recommendations:** displays each fired rule, reason, score and inferred facts. Percentages are shares of available rule points, not probabilities.
2. **Career Path Advisor:** shows illustrative roles, skills and suggested first steps for each program.
3. **Smart Learning Planner:** generates an ordered sequence of learning modules based on completed modules and prerequisites.
4. **Prerequisite Checker:** identifies which demo prerequisites are satisfied or missing.
5. **What-If Simulator:** changes the student's answers and compares the resulting recommendation without overwriting the original result.
6. **Academic Risk Signals:** applies transparent demo rules to GPA and failed-course count, then suggests support actions.

Also included: 140-credit progress snapshot and downloadable text guidance report.

## Important academic-data limitation

The official OneDrive Program Specification files were not supplied with the assignment PDF. Therefore:
- The public MUST department pages are used for the published credit totals (140 per program: 21 university + 42 faculty + 77 department).
- Career examples, skills, learning modules and prerequisite relationships are illustrative project data.
- GPA / failed-course risk thresholds are demo-only rules, not MUST academic regulations.
- The planner is a learning-sequence demonstration, not an official semester registration planner or degree audit.

Before presenting these features as academically authoritative, replace the illustrative catalog and thresholds with verified information from the current MUST program specifications and obtain academic-staff review.

## Run Python tests

From inside `Python_Version`:

```bash
python -m unittest -v
```

The suite covers the three program recommendations, ties, insufficient evidence, validation, all 512 combinations of nine Yes/No answers, prerequisite ordering, prerequisite checking, planner validation and risk levels.

### Run Prolog tests

From inside `Prolog_Version`:

```bash
swipl -q -s tests.pl -g run_tests -t halt
```

## API endpoints

- `GET /api/config` — knowledge base, programs, rules, careers and learning modules.
- `GET /health` — server health.
- `POST /api/recommend` — evaluate nine Boolean answers.
- `POST /api/what-if` — evaluate an alternative answer set.
- `POST /api/plan` — build a learning sequence.
- `POST /api/prerequisite-check` — check a module's demo prerequisites.
- `POST /api/risk` — evaluate illustrative academic risk indicators.

## Demo scenarios

- **AI recommendation:** Yes for `data`, `math`, `intelligent`; No for the other six. Expected AI = 9/9 and `ai_foundation` inferred.
- **CS recommendation:** Yes for `coding`, `algorithms`, `systems`. Expected CS = 9/9.
- **IS recommendation:** Yes for `database`, `business`, `analysis`. Expected IS = 9/9.
- **Tie:** Yes for `data` and `coding` only. Expected AI and CS tie.
- **Insufficient evidence:** all No. No program is recommended.
- **Planner:** select AI, leave all modules unchecked, request 3. The first suggestions are Python Foundations, Mathematics for Computing and Statistics Basics.
- **Prerequisite checker:** select AI, mark Python Foundations only, then check Machine Learning Foundations. Mathematics and Statistics remain missing.
- **Risk demo:** GPA 1.8, two failed courses. Expected high indicator based on illustrative rules.

## Project architecture

`Python_Version/app.py` exposes the local HTTP API. `inference_engine.py` performs forward chaining and handles recommendation, planning, prerequisite and risk rules. `knowledge_base.json` contains program profiles, questions, rules, career paths and illustrative learning modules. `static/index.html`, `style.css` and `app.js` implement the responsive website.

The Prolog version remains a separate implementation using backward chaining. It is not changed by the Python upgrade.

## Submission checklist

- Add the three group members' names and student IDs to the report and presentation.
- Replace illustrative course and risk information only after checking the official specifications.
- Run the Python tests and demo both websites before submission.
- Verify Prolog tests on a computer with SWI-Prolog installed.
