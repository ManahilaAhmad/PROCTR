// Academic-integrity scoring (fuzzy logic). Pure functions, no database access.
//
// Step 1  Each logged violation is classified into a category with its own probability
//         that it indicates cheating (w). Repeats of one category are combined with a
//         noisy-OR, capped so a noisy sensor that fires 1,000 times cannot reach 100%:
//             p_category = 1 - (1 - w) ^ min(count, cap)
//         Categories are then combined the same way into the log risk L (0-100):
//             L = 1 - Π (1 - p_category)
// Step 2  A Mamdani fuzzy system combines L with the student's MOSS similarity S (0-100)
//         for each question (and for the whole exam). Inputs are fuzzified into
//         Low / Medium / High, a 3x3 rule base is applied (AND = min, aggregation = max)
//         and the output set is defuzzified by centroid into the cheating probability.
// Step 3  The probability is mapped to a suggested mark. The teacher always decides.

/** Per-event probability (w) and repeat cap for each violation category. */
export const VIOLATION_CATEGORIES = {
  AI_ASSISTANT: { label: 'AI assistant used (ChatGPT, Claude, Copilot, AI IDE...)', weight: 0.65, cap: 2 },
  USB: { label: 'USB storage device connected', weight: 0.6, cap: 2 },
  HOTSPOT: { label: 'Mobile hotspot / secondary network adapter', weight: 0.7, cap: 1 },
  NON_LAB_NETWORK: { label: 'Connected outside the lab network', weight: 0.3, cap: 1 },
  WEB_BROWSER: { label: 'Browser opened a blocked website', weight: 0.35, cap: 3 },
  WEB_OTHER_APP: { label: 'Other application contacted a blocked domain', weight: 0.12, cap: 3 },
  WEB_BACKGROUND: { label: 'Background Windows/system service activity', weight: 0.02, cap: 2 },
  BLOCKED_APP: { label: 'Unauthorized application opened', weight: 0.25, cap: 3 },
  PASTE: { label: 'Copy-paste from outside the exam', weight: 0.45, cap: 2 },
  TAMPER: { label: 'Access outside the exam workspace', weight: 0.25, cap: 2 },
  UNTRUSTED_FILE: { label: 'Untrusted file in the workspace', weight: 0.15, cap: 2 },
  FOCUS_LOSS: { label: 'Left the exam window', weight: 0.1, cap: 4 },
  BEHAVIOUR_HIGH: { label: 'Typing/paste behaviour: high risk (fuzzy sensor)', weight: 0.55, cap: 1 },
  BEHAVIOUR_MEDIUM: { label: 'Typing/paste behaviour: medium risk (fuzzy sensor)', weight: 0.25, cap: 1 },
  OTHER: { label: 'Other security alert', weight: 0.1, cap: 2 },
};

const AI_TOOLS = /^(chatgpt|claude|codex|copilot.*|gemini|perplexity|cursor|windsurf|antigravity.*|tabnine.*|blackbox.*)(\.exe)?$/;
const BROWSERS = /^(chrome|msedge|firefox|brave|opera|opera_gx|iexplore|vivaldi|tor|arc)(\.exe)?$/;
// Operating-system and vendor services that open connections on their own, not student actions.
const BACKGROUND_APPS = /^(onedrive.*|svchost|system|searchapp|searchhost|searchui|msmpeng|mpdefendercoreservice|nissrv|backgroundtaskhost|runtimebroker|smartscreen|wuauclt|usoclient|musnotification.*|officeclicktorun|msedgewebview2|widgets|widgetservice|phoneexperiencehost|yourphone|nvcontainer|nvidia.*|lsass|services|spoolsv|wudfhost|wermgr|compattelrunner|sihclient|tiworker|trustedinstaller|dllhost|taskhostw|ctfmon|explorer|startmenuexperiencehost|shellexperiencehost|lockapp|gamebar.*|xboxapp.*|teams|ms-teams.*|outlook|code|electron|proctr.*|python|pythonw|node|filesynchelper|filecoauth|hxtsr|hxoutlook|sdxhelper|officec2rclient|crossdeviceresume|windowspackagemanagerserver|softlandingtask|ruximics|adobearm|opushutil|vsce-sign|searchprotocolhost|audiodg|conhost|csrss|winlogon|fontdrvhost|sgrmbroker|securityhealthservice|textinputhost|useroobebroker)(\.exe)?$/;

// PROCTR's own exam editor (custom Code-OSS build): students are meant to write answers in it.
const EXAM_EDITOR = /^code-oss(dev)?(\.exe)?$/;

const AI_SITE = /chatgpt|openai|claude|gemini|copilot|perplexity|deepseek/i;
// The site category and window title of an H2 alert: "Opened '<category>' (<title>) in X.exe".
const aiSiteText = description => {
  const match = String(description || '').match(/Opened '([^']*)' \(([^)]*)\)/i);
  return match ? `${match[1]} ${match[2]}` : '';
};

function appName(description) {
  const text = String(description || '');
  const match = text.match(/App '([^']+)'/i) || text.match(/\) in ([^|]+?\.exe)/i) || text.match(/process detected: ([\w.-]+)/i);
  return match ? match[1].toLowerCase().replace(/\s+/g, '').trim() : '';
}

/** Maps one logged violation ({ code, title, description } or a fuzzy event) to a category. */
export function classifyViolation({ code, title, description }) {
  const c = String(code || '').toUpperCase();
  const t = String(title || '').toLowerCase();
  if (c === 'FUZZY_HIGH') return 'BEHAVIOUR_HIGH';
  if (c === 'FUZZY_MEDIUM') return 'BEHAVIOUR_MEDIUM';
  if (c === 'FUZZY_LOW') return null; // a low fuzzy score is evidence of normal behaviour
  if (c === 'H1') return 'USB';
  if (c === 'N1') return /hotspot|secondary|tether|vpn/.test(t) ? 'HOTSPOT' : 'NON_LAB_NETWORK';
  const app = appName(description);
  if (app && AI_TOOLS.test(app)) return 'AI_ASSISTANT';
  if (c === 'H2' && AI_SITE.test(aiSiteText(description))) return 'AI_ASSISTANT'; // e.g. ChatGPT opened in Chrome
  if (c === 'H2' && app && EXAM_EDITOR.test(app)) return null; // working in the exam editor is not a violation
  // "Blocked Website / App Access" is also used for app launches ("Opened '...' in X.exe").
  const isAppLaunch = c === 'H2' && /opened '|process detected/i.test(String(description || ''));
  if (c === 'H5' || (c === 'H2' && /website|domain/.test(t) && !isAppLaunch)) {
    if (!app || BROWSERS.test(app)) return 'WEB_BROWSER';
    return BACKGROUND_APPS.test(app) ? 'WEB_BACKGROUND' : 'WEB_OTHER_APP';
  }
  if (c === 'H2') return app && BACKGROUND_APPS.test(app) ? 'WEB_BACKGROUND' : 'BLOCKED_APP';
  if (c === 'H4A') return 'PASTE';
  if (c === 'H4B') return 'TAMPER';
  if (c === 'H3') return /untrusted|file/.test(t) ? 'UNTRUSTED_FILE' : 'FOCUS_LOSS';
  return 'OTHER';
}

const round = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places;

/** Step 1: log risk L (0-100) from a student's violations, with the factors that produced it. */
export function logRisk(violations = []) {
  const counts = {};
  for (const violation of violations) {
    const category = classifyViolation(violation);
    if (category) counts[category] = (counts[category] || 0) + 1;
  }
  let remaining = 1;
  const factors = Object.entries(counts).map(([category, count]) => {
    const { label, weight, cap } = VIOLATION_CATEGORIES[category];
    const probability = 1 - (1 - weight) ** Math.min(count, cap);
    remaining *= 1 - probability;
    return { category, label, count, weight, probability: round(probability * 100, 1) };
  }).sort((a, b) => b.probability - a.probability);
  return { risk: round((1 - remaining) * 100, 1), factors, total_events: violations.length };
}

// ── Step 2: Mamdani fuzzy inference ────────────────────────────────────────────

const trap = (a, b, c, d) => x => {
  if (x <= a || x >= d) return (x <= a && a === b) || (x >= d && c === d) ? 1 : 0;
  if (x < b) return (x - a) / (b - a);
  if (x <= c) return 1;
  return (d - x) / (d - c);
};
const tri = (a, b, c) => trap(a, b, b, c);

export const INPUT_SETS = {
  log: { low: trap(0, 0, 15, 35), medium: tri(20, 45, 70), high: trap(55, 75, 100, 100) },
  similarity: { low: trap(0, 0, 20, 40), medium: tri(25, 50, 75), high: trap(60, 80, 100, 100) },
};
export const OUTPUT_SETS = {
  very_low: tri(0, 0, 20), low: tri(10, 25, 40), medium: tri(30, 50, 70), high: tri(60, 75, 90), very_high: tri(80, 100, 100),
};

/** Rule base: [log risk][MOSS similarity] -> cheating probability. */
export const RULES = {
  low: { low: 'very_low', medium: 'low', high: 'medium' },
  medium: { low: 'low', medium: 'medium', high: 'high' },
  high: { low: 'medium', medium: 'high', high: 'very_high' },
};
// Without a MOSS result only the logs are known; logs alone never reach "very high".
const LOG_ONLY_RULES = { low: 'very_low', medium: 'medium', high: 'high' };

const RULE_TEXT = {
  very_low: 'very low', low: 'low', medium: 'medium', high: 'high', very_high: 'very high',
};

function fuzzify(sets, value) {
  return Object.fromEntries(Object.entries(sets).map(([name, mf]) => [name, mf(value)]));
}

/**
 * Step 2: cheating probability (0-100) from log risk and MOSS similarity (null = MOSS not run).
 * Returns the probability, its level and the rules that fired with their strengths.
 */
export function fuzzyCheating(logRiskValue, similarity = null) {
  const L = Math.min(Math.max(Number(logRiskValue) || 0, 0), 100);
  const hasSimilarity = similarity !== null && similarity !== undefined && Number.isFinite(Number(similarity));
  const S = hasSimilarity ? Math.min(Math.max(Number(similarity), 0), 100) : null;
  const logDegrees = fuzzify(INPUT_SETS.log, L);
  const simDegrees = hasSimilarity ? fuzzify(INPUT_SETS.similarity, S) : null;

  const strengths = {};
  const fired = [];
  for (const [logTerm, logDegree] of Object.entries(logDegrees)) {
    if (hasSimilarity) {
      for (const [simTerm, simDegree] of Object.entries(simDegrees)) {
        const strength = Math.min(logDegree, simDegree);
        if (strength <= 0) continue;
        const output = RULES[logTerm][simTerm];
        strengths[output] = Math.max(strengths[output] || 0, strength);
        fired.push({ rule: `IF log risk is ${logTerm} AND similarity is ${simTerm} THEN cheating is ${RULE_TEXT[output]}`, strength: round(strength) });
      }
    } else if (logDegree > 0) {
      const output = LOG_ONLY_RULES[logTerm];
      strengths[output] = Math.max(strengths[output] || 0, logDegree);
      fired.push({ rule: `IF log risk is ${logTerm} THEN cheating is ${RULE_TEXT[output]}`, strength: round(logDegree) });
    }
  }

  // Centroid of the clipped (min) and aggregated (max) output sets.
  let area = 0;
  let moment = 0;
  for (let x = 0; x <= 100; x += 0.5) {
    let mu = 0;
    for (const [name, strength] of Object.entries(strengths)) mu = Math.max(mu, Math.min(strength, OUTPUT_SETS[name](x)));
    area += mu;
    moment += mu * x;
  }
  const probability = area ? round(moment / area, 1) : 0;
  return { probability, level: probabilityLevel(probability), log_risk: round(L, 1), similarity: hasSimilarity ? round(S, 1) : null, rules_fired: fired.sort((a, b) => b.strength - a.strength) };
}

export function probabilityLevel(probability) {
  if (probability >= 85) return 'Likely cheating';
  if (probability >= 60) return 'Suspicious';
  if (probability >= 30) return 'Needs review';
  return 'Clear';
}

/** Step 3: suggested mark for a question from its cheating probability (teacher decides). */
export function suggestedMark(awarded, probability) {
  const marks = Math.max(Number(awarded) || 0, 0);
  let factor = 1;
  if (probability >= 85) factor = 0;
  else if (probability >= 60) factor = 0.25;
  else if (probability >= 30) factor = 1 - probability / 100;
  const suggested = Math.floor(marks * factor * 4) / 4; // round down to 0.25
  return { suggested_marks: suggested, factor: round(factor), reduces: suggested < marks };
}

/**
 * Full integrity result for one student.
 * @param violations        the student's logged violations
 * @param similarity        { available, exam: number|null, questions: { [questionNumber]: number } }
 * @param questionResults   evaluation question_results (awarded/max marks per question), optional
 */
export function studentIntegrity({ violations = [], similarity = { available: false }, questionResults = [] }) {
  const log = logRisk(violations);
  const mossAvailable = Boolean(similarity?.available);
  const examSimilarity = mossAvailable ? Number(similarity.exam ?? 0) : null;
  const overall = fuzzyCheating(log.risk, examSimilarity);
  const questions = (questionResults || []).map(question => {
    const number = Number(question.question_number);
    const questionSimilarity = mossAvailable ? Number(similarity.questions?.[number] ?? similarity.questions?.[String(number)] ?? 0) : null;
    const result = fuzzyCheating(log.risk, questionSimilarity);
    // Once the teacher applied an integrity mark, never suggest a further (compounding) cut.
    const applied = /^Academic integrity:/.test(String(question.teacher_note || ''));
    const suggestion = applied
      ? { suggested_marks: Number(question.awarded_marks || 0), factor: 1, reduces: false }
      : suggestedMark(question.awarded_marks, result.probability);
    return {
      question_number: number,
      similarity: result.similarity,
      probability: result.probability,
      level: result.level,
      awarded_marks: Number(question.awarded_marks || 0),
      max_marks: Number(question.max_marks || 0),
      ...suggestion,
      integrity_mark_applied: applied,
      rules_fired: result.rules_fired,
    };
  });
  return {
    probability: overall.probability,
    level: overall.level,
    log_risk: log.risk,
    exam_similarity: overall.similarity,
    moss_available: mossAvailable,
    factors: log.factors,
    total_events: log.total_events,
    log_summary: summarizeViolations(violations),
    rules_fired: overall.rules_fired,
    questions,
  };
}

// Student-facing wording for each category: what the student did, never the raw log line.
const SUMMARY_TEXT = {
  USB: () => 'Connected a USB storage device',
  HOTSPOT: () => 'Mobile hotspot / VPN connection detected',
  NON_LAB_NETWORK: () => 'Connected to a network outside the lab',
  WEB_BROWSER: () => 'Browser connected to a blocked website',
  PASTE: () => 'Pasted text copied from outside the exam',
  TAMPER: () => 'Accessed files outside the exam workspace',
  UNTRUSTED_FILE: () => 'Untrusted file found in the exam workspace',
  FOCUS_LOSS: () => 'Switched away from the exam window',
  BEHAVIOUR_HIGH: () => 'Unusual typing / paste behaviour (high risk)',
  BEHAVIOUR_MEDIUM: () => 'Unusual typing / paste behaviour (medium risk)',
};

const displayApp = description => {
  const text = String(description || '');
  const match = text.match(/App '([^']+)'/i) || text.match(/\) in ([^|]+?\.exe)/i) || text.match(/process detected: ([\w.-]+)/i);
  const raw = match ? match[1].trim().replace(/\.exe$/i, '') : '';
  return raw && raw.toLowerCase() !== 'unknown' ? raw.charAt(0).toUpperCase() + raw.slice(1) : '';
};
const aiSiteName = description => {
  const match = String(description || '').match(/Opened '([^']*)'/i);
  return match ? match[1].replace(/[^\p{L}\p{N} /.-]/gu, '').trim() : '';
};

/**
 * Summarized security log for the student, e.g. [{ text: 'Switched away from the exam window', count: 4 }].
 * Background Windows services and work in the exam editor are left out: they are not student actions.
 */
export function summarizeViolations(violations = []) {
  const items = new Map();
  for (const violation of violations) {
    const category = classifyViolation(violation);
    if (!category || category === 'WEB_BACKGROUND') continue;
    const app = displayApp(violation.description);
    let text;
    if (category === 'AI_ASSISTANT') {
      const site = String(violation.code).toUpperCase() === 'H2' && !AI_TOOLS.test(app.toLowerCase()) ? aiSiteName(violation.description) : '';
      text = site ? `Opened ${site} in the browser` : `Used AI tool: ${app || 'AI assistant'}`;
    } else if (category === 'BLOCKED_APP') text = app ? `Opened ${app} (not allowed in the exam)` : 'Opened an application that is not allowed';
    else if (category === 'WEB_OTHER_APP') text = app ? `${app} connected to a blocked website` : 'An application connected to a blocked website';
    else if (category === 'OTHER') text = String(violation.title || 'Other security alert');
    else text = SUMMARY_TEXT[category]();
    const key = `${category}:${text}`;
    if (!items.has(key)) items.set(key, { text, count: 0, weight: VIOLATION_CATEGORIES[category].weight });
    items.get(key).count += 1;
  }
  return [...items.values()]
    .sort((a, b) => b.weight - a.weight || b.count - a.count)
    .map(({ text, count }) => ({ text, count }));
}

export const INTEGRITY_DECISIONS = {
  CLEARED: 'Cleared: no academic integrity concern',
  MARKS_REDUCED: 'Marks reduced for academic integrity',
  REFERRED: 'Referred for viva / disciplinary review',
};
