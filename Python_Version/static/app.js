'use strict';
const $ = id => document.getElementById(id);
let kb = null;
let originalAnswers = null;
let originalResult = null;
let lastScenario = null;
let lastPlan = null;
let lastRisk = null;
const el = (tag, text, cls) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (cls) node.className = cls; return node; };
const programById = id => kb.programs.find(p => p.id === id);
const moduleById = id => kb.learning_modules.find(m => m.id === id);
const postJSON = async (url, body) => {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
  return data;
};
function makeList(items, className = '') {
  const ul = el('ul', undefined, className);
  items.forEach(item => ul.append(el('li', item)));
  return ul;
}
function programCard(program, index) {
  const card = el('article', undefined, 'program-card');
  card.style.setProperty('--program', program.color);
  const top = el('div', undefined, 'program-top');
  top.append(el('span', program.short, 'program-short'), el('span', `PROGRAM 0${index + 1}`, 'program-index'));
  card.append(top, el('h3', program.name), el('p', program.description));
  const tags = el('div', undefined, 'tag-list');
  program.skills.forEach(skill => tags.append(el('span', skill, 'skill-tag')));
  card.append(tags);
  const foot = el('div', undefined, 'program-foot');
  foot.append(el('span', 'Published total credit hours'), el('b', `${program.credits.total} CH`));
  card.append(foot);
  const link = el('a', 'View public department page ↗');
  link.href = program.source; link.target = '_blank'; link.rel = 'noopener noreferrer';
  card.append(link);
  return card;
}
function getAnswers(formId = 'quiz') {
  const values = {};
  for (const question of kb.questions) {
    const selected = document.querySelector(`#${formId} input[name="${question.id}"]:checked`);
    if (selected) values[question.id] = selected.value === 'yes';
  }
  return values;
}
function updateProgress() {
  const count = Object.keys(getAnswers()).length;
  $('progress').value = count;
  $('progressText').textContent = `${count} / ${kb.questions.length} answered`;
  $('submit').disabled = count !== kb.questions.length;
}
function createQuestion(question, index, initialValue = null, scenario = false) {
  const row = el('div', undefined, scenario ? 'scenario-item' : 'question-row');
  const label = el('label', `${index + 1}. ${question.text}`);
  if (scenario) {
    const select = el('select'); select.name = question.id;
    [['yes', 'Yes'], ['no', 'No']].forEach(([value, text]) => {
      const option = el('option', text); option.value = value; select.append(option);
    });
    select.value = initialValue ? 'yes' : 'no';
    label.htmlFor = `scenario-${question.id}`; select.id = `scenario-${question.id}`;
    row.append(label, select);
  } else {
    const choices = el('div', undefined, 'choices');
    choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', question.text);
    [['yes', 'Yes'], ['no', 'No']].forEach(([value, text]) => {
      const choiceLabel = el('label', text);
      const input = el('input'); input.type = 'radio'; input.name = question.id; input.value = value; input.required = true;
      choiceLabel.prepend(input); choices.append(choiceLabel);
    });
    row.append(label, choices);
  }
  return row;
}
function renderRules() {
  for (const rule of kb.derived) $('rules').append(el('p', `${rule.id}: IF ${rule.when.join(' AND ')} THEN ${rule.fact}`));
  for (const rule of kb.rules) $('rules').append(el('p', `${rule.id}: IF ${rule.when.join(' AND ')} THEN ${rule.program.toUpperCase()} +${rule.weight} points`));
}
function renderScores(result, container) {
  container.replaceChildren();
  result.results.forEach(score => {
    const program = programById(score.id);
    const card = el('article', undefined, 'score-card'); card.style.setProperty('--program', program.color);
    if (result.winners.includes(score.id)) card.append(el('span', 'TOP MATCH', 'top-match'));
    card.append(el('h3', program.name), el('div', `${score.score} / ${score.max_score}`, 'score-big'), el('div', `${score.evidence_percent}% of available rule points`, 'score-sub'));
    const bar = el('div', undefined, 'score-bar'); const fill = el('span'); fill.style.width = `${score.evidence_percent}%`; bar.append(fill); card.append(bar);
    card.append(el('b', 'Why this score?'));
    card.append(makeList(score.matches.length ? score.matches.map(match => `${match.id} · +${match.weight} — ${match.reason}`) : ['No recommendation rule matched.']));
    container.append(card);
  });
}
function renderMainResult(result) {
  originalResult = result;
  if (result.winners.length) { $('careerProgram').value = result.winners[0]; renderCareers(); $('plannerProgram').value = result.winners[0]; renderModulePicker(); }
  const winners = result.winners.map(id => programById(id).name);
  $('resultTitle').textContent = result.status === 'insufficient' ? 'Let’s explore a little more.' : result.status === 'tie' ? 'More than one path fits.' : `${winners[0]} could be a strong fit.`;
  $('resultText').textContent = result.status === 'insufficient'
    ? 'Your answers did not activate a positive recommendation rule. Explore the programs, then speak with an academic advisor before making a decision.'
    : result.status === 'tie'
      ? `Your strongest rule scores are tied between ${winners.join(' and ')}. The system keeps both options visible instead of forcing a choice.`
      : `${winners[0]} received the strongest score from the interests you selected. Review the matched rules below to understand exactly why.`;
  renderScores(result, $('scores'));
  $('trace').replaceChildren(el('h3', 'Inference trace'), el('p', 'The engine began with these positive facts:'), makeList(result.positive_facts.length ? result.positive_facts : ['No positive facts were selected.']));
  const facts = el('div', undefined, 'fact-pills');
  (result.inferred.length ? result.inferred : ['No combined-interest fact derived']).forEach(fact => facts.append(el('span', fact, 'fact-pill')));
  $('trace').append(el('b', 'Newly inferred facts'), facts, el('p', result.explanation));
  $('roadmap').replaceChildren(el('h3', 'Suggested next learning steps'));
  if (result.winners.length) {
    result.winners.forEach(id => {
      const program = programById(id);
      $('roadmap').append(el('b', program.name), makeList(program.roadmap));
    });
  } else {
    $('roadmap').append(el('p', 'Review the program descriptions and consider which activities you enjoy most. You can retake the assessment at any time.'));
  }
  $('result').hidden = false;
  renderScenarioInputs();
  $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function renderScenarioInputs() {
  $('scenarioQuestions').replaceChildren();
  kb.questions.forEach((question, index) => $('scenarioQuestions').append(createQuestion(question, index, originalAnswers[question.id], true)));
  $('scenarioResult').hidden = true;
}
async function runScenario() {
  const scenarioAnswers = {};
  kb.questions.forEach(question => { scenarioAnswers[question.id] = $(`scenario-${question.id}`).value === 'yes'; });
  $('runScenario').disabled = true;
  try {
    const result = await postJSON('/api/what-if', { answers: scenarioAnswers });
    lastScenario = result;
    const baseNames = originalResult.winners.map(id => programById(id).short);
    const newNames = result.winners.map(id => programById(id).short);
    const same = JSON.stringify([...baseNames].sort()) === JSON.stringify([...newNames].sort());
    const panel = $('scenarioResult'); panel.replaceChildren();
    panel.append(el('b', same ? 'Your top recommendation did not change.' : 'Your top recommendation changed.'), el('p', `Original top match: ${baseNames.join(', ') || 'No recommendation'} · Scenario top match: ${newNames.join(', ') || 'No recommendation'}`));
    panel.append(el('b', 'Score comparison (original → scenario)'));
    const comparison = el('div', undefined, 'scenario-score-comparison');
    result.results.forEach(next => {
      const previous = originalResult.results.find(item => item.id === next.id);
      comparison.append(el('div', `${programById(next.id).short}: ${previous.score}/${previous.max_score} → ${next.score}/${next.max_score}`, 'scenario-score-pill'));
    });
    panel.append(comparison);
    renderScores(result, (() => { const holder = el('div', undefined, 'score-grid'); panel.append(holder); return holder; })());
    panel.hidden = false;
  } catch (error) {
    $('scenarioResult').replaceChildren(el('p', error.message)); $('scenarioResult').hidden = false;
  } finally { $('runScenario').disabled = false; }
}
function fillProgramSelect(select, includeAll = false) {
  select.replaceChildren();
  kb.programs.forEach(program => { const option = el('option', `${program.short} — ${program.name}`); option.value = program.id; select.append(option); });
  if (includeAll) select.value = 'ai';
}
function renderCareers() {
  const programId = $('careerProgram').value;
  const careers = kb.career_paths[programId] || [];
  $('careerCards').replaceChildren();
  careers.forEach((career, index) => {
    const card = el('article', undefined, 'career-card');
    card.append(el('span', `0${index + 1}`, 'career-number'), el('h3', career.title), el('p', career.focus), el('h4', 'Useful skills'), makeList(career.skills), el('h4', 'Suggested first steps'), makeList(career.first_steps));
    $('careerCards').append(card);
  });
}
function selectedCompleted() {
  return [...document.querySelectorAll('#completedModules input:checked')].map(input => input.value);
}
function renderModulePicker() {
  const programId = $('plannerProgram').value;
  const modules = kb.learning_modules.filter(module => module.program === programId);
  $('completedModules').replaceChildren(); $('prereqModule').replaceChildren();
  modules.forEach(module => {
    const label = el('label', undefined, 'module-option');
    const input = el('input'); input.type = 'checkbox'; input.value = module.id;
    label.append(input, el('span', module.title)); $('completedModules').append(label);
    const option = el('option', module.title); option.value = module.id; $('prereqModule').append(option);
  });
  updatePrereqContext();
  $('planResult').hidden = true; $('prereqResult').hidden = true;
}
function updatePrereqContext() {
  const module = moduleById($('prereqModule').value);
  if (!module) return;
  const names = module.prerequisites.map(id => moduleById(id).title);
  $('prereqContext').textContent = names.length ? `Demo prerequisites: ${names.join(' · ')}` : 'No prerequisite is listed for this foundation module in the demo catalog.';
}
async function buildPlan() {
  $('buildPlan').disabled = true;
  try {
    const result = await postJSON('/api/plan', { program: $('plannerProgram').value, completed: selectedCompleted(), limit: Number($('planLimit').value) });
    lastPlan = result;
    const panel = $('planResult'); panel.replaceChildren(el('h4', `Suggested sequence · ${result.program.short}`));
    if (!result.plan.length) panel.append(el('p', 'No further module is currently unlocked in this demo catalog. Check the completed-module selections.'));
    result.plan.forEach((module, index) => {
      const step = el('div', undefined, 'module-step'); step.append(el('span', String(index + 1), 'step-number'));
      const copy = el('div', undefined, 'step-copy'); copy.append(el('b', module.title), el('small', `${module.level} · ${module.description}`)); step.append(copy); panel.append(step);
    });
    if (result.blocked.length) {
      panel.append(el('h4', 'Modules still waiting on prerequisites'));
      const list = el('ul'); result.blocked.forEach(item => list.append(el('li', `${item.module.title}: ${item.missing.length ? `needs ${item.missing.join(', ')}` : 'available after the suggested sequence'}`))); panel.append(list);
    }
    panel.append(el('p', result.notice)); panel.hidden = false;
  } catch (error) { $('planResult').replaceChildren(el('p', error.message)); $('planResult').hidden = false; }
  finally { $('buildPlan').disabled = false; }
}
async function checkPrerequisites() {
  $('checkPrereq').disabled = true;
  try {
    const result = await postJSON('/api/prerequisite-check', { module_id: $('prereqModule').value, completed: selectedCompleted() });
    const panel = $('prereqResult'); panel.replaceChildren(el('h4', result.module.title));
    panel.append(el('p', result.message, result.eligible ? 'status-ok' : 'status-warn'));
    if (result.eligible) panel.append(el('p', 'The selected completed modules satisfy all listed demo prerequisites.'));
    else panel.append(makeList(result.missing.map(module => module.title)));
    panel.append(el('p', 'This result uses the illustrative project catalog, not official MUST registration data.'));
    panel.hidden = false;
  } catch (error) { $('prereqResult').replaceChildren(el('p', error.message)); $('prereqResult').hidden = false; }
  finally { $('checkPrereq').disabled = false; }
}
async function assessRisk(event) {
  event.preventDefault(); $('riskError').textContent = '';
  const body = { gpa: Number($('gpa').value), failed_courses: Number($('failedCourses').value), completed_credits: Number($('riskCredits').value) };
  try {
    const result = await postJSON('/api/risk', body); lastRisk = result;
    const panel = $('riskResult'); panel.className = 'surface risk-result'; panel.replaceChildren();
    panel.append(el('span', `${result.level} indicator`, `risk-level risk-${result.level}`), el('h3', `Rule points: ${result.points}`), el('p', `Credit snapshot: ${result.completed_credits}/140 completed · ${result.remaining_credits} remaining · ${result.progress_percent}%`), el('b', 'Rules that fired'));
    panel.append(result.reasons.length ? makeList(result.reasons.map(item => `${item.rule} · ${item.reason}`), 'risk-reasons') : el('p', 'No risk rule fired for the supplied demo indicators.'));
    panel.append(el('b', 'Suggested support actions'));
    const actions = el('div', undefined, 'risk-actions'); result.actions.forEach(action => actions.append(el('div', action, 'risk-action'))); panel.append(actions, el('p', result.notice));
  } catch (error) { $('riskError').textContent = error.message; }
}
function updateCreditProgress() {
  const raw = $('credits').value; const value = Number(raw);
  if (raw === '' || !Number.isInteger(value) || value < 0 || value > 140) {
    $('creditResult').textContent = 'Enter a whole number from 0 to 140.'; $('creditBar').value = 0; return;
  }
  $('creditResult').textContent = `${140 - value} credits remaining · ${(value / 140 * 100).toFixed(1)}% of the published total`;
  $('creditBar').value = value;
}
function exportReport() {
  if (!originalResult) return;
  const lines = ['MUST Smart Academic Advisor — Python guidance report', `Outcome: ${originalResult.status}`, `Top matches: ${originalResult.winners.join(', ') || 'None'}`];
  originalResult.results.forEach(score => { lines.push(`${score.id.toUpperCase()}: ${score.score}/${score.max_score} rule points`); score.matches.forEach(match => lines.push(`  ${match.id}: ${match.reason}`)); });
  lines.push(`Positive facts: ${originalResult.positive_facts.join(', ') || 'None'}`, `Inferred facts: ${originalResult.inferred.join(', ') || 'None'}`);
  if (lastScenario) lines.push(`What-if scenario top matches: ${lastScenario.winners.join(', ') || 'None'}`);
  if (lastPlan) lines.push(`Suggested learning sequence: ${lastPlan.plan.map(module => module.title).join(' -> ') || 'None'}`);
  if (lastRisk) lines.push(`Demo risk indicator: ${lastRisk.level}; rule points: ${lastRisk.points}`);
  lines.push('', 'Important: scores, learning modules, prerequisites and risk thresholds are illustrative project guidance, not official MUST policies or registration advice.', kb.notice);
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }));
  const link = el('a'); link.href = url; link.download = 'MUST_Academic_Advisor_Guidance.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function init() {
  try {
    const response = await fetch('/api/config'); if (!response.ok) throw new Error('Unable to load the knowledge base.');
    kb = await response.json();
    $('engine').textContent = `PYTHON · ${kb.engine}`; $('notice').textContent = kb.notice;
    kb.programs.forEach((program, index) => $('cards').append(programCard(program, index)));
    kb.questions.forEach((question, index) => $('questions').append(createQuestion(question, index)));
    renderRules();
    fillProgramSelect($('careerProgram')); fillProgramSelect($('plannerProgram')); renderCareers(); renderModulePicker();
    $('careerProgram').addEventListener('change', renderCareers);
    $('plannerProgram').addEventListener('change', renderModulePicker);
    $('prereqModule').addEventListener('change', updatePrereqContext);
    $('quiz').addEventListener('change', updateProgress);
    $('quiz').addEventListener('reset', () => { setTimeout(() => { updateProgress(); $('result').hidden = true; originalAnswers = null; originalResult = null; lastScenario = null; }, 0); });
    $('quiz').addEventListener('submit', async event => {
      event.preventDefault(); $('submit').disabled = true; $('error').textContent = '';
      try { originalAnswers = getAnswers(); const result = await postJSON('/api/recommend', originalAnswers); renderMainResult(result); }
      catch (error) { $('error').textContent = error.message; }
      finally { updateProgress(); }
    });
    $('runScenario').addEventListener('click', runScenario);
    $('buildPlan').addEventListener('click', buildPlan);
    $('checkPrereq').addEventListener('click', checkPrerequisites);
    $('riskForm').addEventListener('submit', assessRisk);
    $('export').addEventListener('click', exportReport);
    $('credits').addEventListener('input', updateCreditProgress); updateCreditProgress(); updateProgress();
  } catch (error) { $('error').textContent = error.message; $('engine').textContent = 'CONNECTION ERROR'; }
}
init();
