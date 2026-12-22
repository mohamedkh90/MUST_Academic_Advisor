# شرح تطوير Python Version — Advanced + Premium UI

الملف ده بيشرح الإضافات الجديدة فوق النسخة الأصلية، وإيه اللي اتغير في الكود، وإزاي كل جزء بيتنفذ.

## أولًا: إيه اللي حافظنا عليه؟

مغيرناش فكرة الـExpert System الأساسية:

- نفس الـ3 Programs: AI وCS وIS.
- نفس 9 Interest Questions.
- نفس 3 Derived Rules.
- نفس 12 Recommendation Rules وأوزانها.
- نفس Forward Chaining في Python.
- نفس طريقة التعامل مع Tie وInsufficient Evidence.

اللي اتغير هو إننا وسعنا التطبيق حوالي الـCore Engine، وأضفنا أدوات عملية وواجهة Premium.

## ثانيًا: التعديلات في الملفات

### 1. `knowledge_base.json`

أضفنا 3 أقسام جديدة:

**`career_paths`**
- لكل Program مجموعة Career Examples.
- كل Career فيها `title` و`focus` و`skills` و`first_steps`.
- الموقع بيقرأ البيانات دي ويعرضها في Career Path Advisor.

**`learning_modules`**
- 18 Learning Modules موزعين على AI وCS وIS.
- كل Module ليه `id` و`program` و`title` و`level` و`description` و`prerequisites`.
- الـPrerequisites متخزنة كـIDs لموديولات تانية.
- البيانات دي Sample Learning Modules لتوضيح منطق الـPrerequisite، مش أسماء أو متطلبات مقررات رسمية من MUST.

**`risk_policy`**
- فيه الحدود المستخدمة في الـAcademic Risk Demo.
- GPA أقل من 2.0 يضيف نقطتين.
- GPA من 2.0 لأقل من 2.5 يضيف نقطة.
- رسوب مادتين أو أكتر يضيف نقطتين.
- رسوب مادة واحدة يضيف نقطة.
- مجموع 3 أو أكتر = High، ومجموع 1 أو 2 = Moderate، وصفر = Low.
- الحدود دي Demo Rules وليست لائحة MUST.

### 2. `inference_engine.py`

الملف ده بقى مسؤول عن الـCore Expert System والـAdvanced Logic.

**`recommend(answers)`**
1. يتأكد إن الإجابات التسعة موجودة وكلها Boolean.
2. يحول إجابات Yes إلى Positive Facts.
3. يطبق Derived Rules داخل `while changed` لحد ما مفيش Fact جديدة.
4. يجمع أوزان الـRecommendation Rules اللي اتحققت.
5. يرجع أعلى Program أو Tie أو Insufficient.
6. يرجع `positive_facts` و`inferred` وشرح إن النقط مش Probability.

**`check_prerequisites(module_id, completed_ids)`**
1. يتأكد إن الـModule موجود.
2. يتأكد إن الـCompleted Modules صحيحة ومن نفس Program.
3. يقارن الـPrerequisites بالـCompleted Modules.
4. يرجع `eligible` وقائمة `missing`.

**`plan_semester(program_id, completed_ids, limit)`**
1. يجيب Modules الخاصة بالـProgram.
2. يبدأ بالـCompleted Modules اللي الطالب اختارها.
3. يدور على أول Module كل الـPrerequisites بتاعتها مكتملة.
4. يضيفها للـPlan ويعتبرها متاحة للخطوات التالية في نفس الخطة المقترحة.
5. يكرر لحد عدد Modules المطلوب أو لحد ما ميبقاش فيه Module متاح.
6. يرجع الخطة وأي Modules لسه ناقصها متطلبات.

اسم الدالة `plan_semester` للتبسيط البرمجي، لكن الناتج Learning Sequence تجريبية، مش Semester Registration Plan رسمي.

**`assess_risk(gpa, failed_courses, completed_credits)`**
1. يعمل Validation للـGPA والرسوب والساعات.
2. يطبق Risk Rules الموجودة في `risk_policy`.
3. يجمع Risk Points.
4. يصنف النتيجة Low أو Moderate أو High.
5. يرجع أسباب التصنيف وخطوات دعم مقترحة.

### 3. `app.py`

وسعنا الـHTTP Server وأضفنا API endpoints:

| Method | Endpoint | الوظيفة |
|---|---|---|
| GET | `/api/config` | تحميل الـKnowledge Base |
| GET | `/health` | فحص حالة السيرفر |
| POST | `/api/recommend` | التوصية الأساسية |
| POST | `/api/what-if` | حساب Scenario بديلة |
| POST | `/api/plan` | بناء Learning Sequence |
| POST | `/api/prerequisite-check` | فحص Prerequisites |
| POST | `/api/risk` | حساب Academic Risk Indicator |

كل POST Request بيتعمله Validation، ولو البيانات غلط السيرفر بيرجع HTTP 400 برسالة مفهومة.

### 4. `static/index.html`

أضفنا أقسام الموقع:

1. Hero + Navigation.
2. Program Cards.
3. Interest Assessment.
4. Recommendation Results.
5. What-If Simulator.
6. Career Path Advisor.
7. Smart Learning Planner.
8. Prerequisite Checker.
9. Academic Risk Signals.
10. Credit Progress Snapshot.
11. Student Guide.

### 5. `static/style.css`

أعدنا تصميم الواجهة بالكامل:

- Navy / Teal Premium Theme.
- Responsive layout للكمبيوتر والموبايل.
- Cards وDashboard Sections.
- Progress bars وBadges.
- Forms موحدة.
- Focus states للكيبورد.
- Reduced-motion support.

استخدمنا Google Fonts مع fallback للـSystem Fonts؛ لو مفيش إنترنت التصميم يفضل شغال بالخط البديل.

### 6. `static/app.js`

الملف ده بيربط الـFrontend بالـAPI:

- `init()` يحمل الـConfig ويجهز الأقسام.
- `renderMainResult()` يعرض النتيجة الأصلية وأسبابها.
- `renderScores()` يرسم Score Cards لكل Program.
- `runScenario()` يرسل إجابات What-If ويقارن النتائج الأصلية والجديدة.
- `renderCareers()` يعرض Career Paths.
- `renderModulePicker()` يعرض Modules حسب البرنامج المختار.
- `buildPlan()` يستدعي `/api/plan`.
- `checkPrerequisites()` يستدعي `/api/prerequisite-check`.
- `assessRisk()` يستدعي `/api/risk`.
- `exportReport()` ينزل تقرير TXT بالنتائج والبيانات اللي اتحسبت.

## ثالثًا: تجربة كل Feature

### Explainable Recommendation
- جاوب Yes على أول 3 أسئلة الخاصة بـAI.
- جاوب No على الباقي.
- هتظهر AI كـTop Match.
- افتح Inference Trace وشوف `ai_foundation`.
- راجع Rule IDs وأسباب كل نقطة.

### Career Path Advisor
- انزل لقسم Careers.
- اختار AI أو CS أو IS.
- هتظهر 3 Career Examples لكل برنامج مع Skills وFirst Steps.

### Smart Learning Planner
- اختار AI.
- سيب كل Completed Modules من غير تحديد.
- اختار 3 Modules.
- اضغط Build my learning sequence.
- الخطة تبدأ بالـFoundation Modules المتاحة.

### Prerequisite Checker
- اختار AI.
- حدد Python Foundations فقط كموديول مكتمل.
- اختار Machine Learning Foundations.
- اضغط Check prerequisites.
- المفروض تظهر Mathematics for Computing وStatistics Basics كمتطلبات ناقصة.

### What-If Simulator
- اعمل Recommendation أولًا.
- في What If غير إجابة أو أكتر.
- اضغط Compare this scenario.
- هتشوف الـTop Match قبل وبعد، وScore لكل Program قبل وبعد.

### Academic Risk Signals
- جرّب GPA = 1.8 وFailed Courses = 2.
- المفروض تظهر High Indicator حسب الـDemo Rules.
- جرّب GPA = 3.2 وFailed Courses = 0 للمقارنة؛ المفروض Low.

## رابعًا: الاختبارات

من Terminal داخل `Python_Version`:

```bash
python -m unittest -v
```

النتيجة الحالية: **13 Tests Passed**، وتشمل كل 512 احتمال لإجابات الأسئلة التسعة، والـPlanner والـPrerequisite Checker والـRisk Rules.

كمان تم اختبار API endpoints محليًا، وفحص JavaScript syntax، والتأكد إن مفيش Duplicate HTML IDs أو DOM IDs مفقودة في المراجع الثابتة.

## خامسًا: إيه اللي لسه محتاج بيانات رسمية؟

الـOneDrive Program Specifications مش كانت مرفقة. عشان كده الـ18 Learning Modules والـPrerequisites والـRisk Thresholds أمثلة توضيحية. قبل التسليم النهائي، لازم نوضح للدكتور إنها Sample Data، أو نستبدلها بمعلومات رسمية لو حصلنا عليها.
