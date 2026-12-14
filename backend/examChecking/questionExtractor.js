import path from 'node:path';
import { readZipEntries } from './zipReader.js';

// Reads exam questions (and each student's answers) out of the Word files that
// students submit, so the teacher doesn't have to retype the paper.
//
// Recognised layouts, in order of preference:
//   1. headings such as "Question 1", "Q1.", "Q.2)", "Task 3:", "Problem 4 -", "Exercise 5"
//   2. numbered paragraphs: typed "1." / "2)" or Word's automatic list numbering
// Marks are read from text like "(10 marks)", "[5 Marks]", "Marks: 4" or "3 points".
// The answer starts after a line beginning "Answer:", "Ans:" or "Solution:"; without
// such a line, the first blank paragraph separates the question from the answer.
// Everything is a suggestion: the teacher checks the questions before saving them.

const MAX_ANSWER_CHARS = 4000;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decodeXml = text => text
  .replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ENTITIES[name])
  .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));

/**
 * Paragraphs of a .docx in reading order.
 * @returns {{ text: string, numbered: boolean, level: number }[]}
 */
export function docxParagraphs(buffer) {
  const documentXml = readZipEntries(buffer).find(entry => entry.path === 'word/document.xml');
  if (!documentXml) throw new Error('not a Word document');
  const xml = documentXml.data.toString('utf8');
  const paragraphs = [];
  for (const match of xml.matchAll(/<w:p\b[^>]*\/>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/g)) {
    const raw = match[0];
    const numbered = /<w:numPr>/.test(raw);
    const level = Number(/<w:ilvl w:val="(\d+)"/.exec(raw)?.[1] || 0);
    const text = decodeXml(raw
      .replace(/<w:tab\/>/g, '\t')
      .replace(/<w:br\/>/g, '\n')
      .replace(/<[^>]+>/g, ''))
      .replace(/\u00a0/g, ' ')
      .replace(/\s+$/, ''); // keep leading spaces: answers may be indented code
    paragraphs.push({ text, numbered, level });
  }
  return paragraphs;
}

const HEADING = /^\s*(?:question|ques|q|task|problem|exercise)\s*(?:no\.?|#)?\s*[.:-]?\s*(\d{1,2})\s*(?:[.):\-–—]+|(?=\s)|$)\s*(.*)$/is;
const TYPED_NUMBER = /^\s*(\d{1,2})\s*[.)]\s+(\S.*)$/s;
const ANSWER = /^\s*(?:ans(?:wer)?|solution|sol)\s*(?:[:.\-–—]+\s*|$)(.*)$/is;
const MARKS = [
  /[([]\s*(\d+(?:\.\d+)?)\s*(?:marks?|pts?|points?)\s*[)\]]/i,
  /[([]\s*(?:marks?|points?)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*[)\]]/i,
  /\b(?:marks?|points?)\s*[:=-]\s*(\d+(?:\.\d+)?)\b/i,
  /\b(\d+(?:\.\d+)?)\s*(?:marks?|points?)\b/i,
];

/** Finds and removes a marks label from the question text. */
function takeMarks(text) {
  for (const pattern of MARKS) {
    const match = pattern.exec(text);
    if (match) {
      const marks = Number(match[1]);
      if (marks > 0 && marks <= 1000) {
        return { marks, text: (text.slice(0, match.index) + text.slice(match.index + match[0].length)).replace(/[ \t]{2,}/g, ' ').trim() };
      }
    }
  }
  return { marks: null, text };
}

/** Question starts: [{ index, number, rest }] using headings, else numbered paragraphs. */
function findQuestionStarts(paragraphs) {
  const pick = matcher => {
    const starts = [];
    paragraphs.forEach((paragraph, index) => {
      const found = matcher(paragraph, starts.length);
      if (!found) return;
      const previous = starts.at(-1)?.number ?? 0;
      if (found.number > previous) starts.push({ index, ...found });
    });
    return starts;
  };

  const headings = pick(paragraph => {
    const match = HEADING.exec(paragraph.text);
    return match ? { number: Number(match[1]), rest: match[2].trim() } : null;
  });
  if (headings.length) return { starts: headings, format: 'headings' };

  const typed = pick(paragraph => {
    const match = TYPED_NUMBER.exec(paragraph.text);
    return match && !paragraph.numbered ? { number: Number(match[1]), rest: match[2].trim() } : null;
  });
  const auto = pick((paragraph, count) => (paragraph.numbered && paragraph.level === 0 && paragraph.text
    ? { number: count + 1, rest: paragraph.text } : null));
  const best = typed.length >= auto.length ? typed : auto;
  if (best.length >= 2 && best[0].number === 1) return { starts: best, format: 'numbered' };
  return { starts: [], format: 'none' };
}

/**
 * Splits a document into questions.
 * @returns {{ format: string, questions: { question_number: number, question_text: string, max_marks: number|null, answer_text: string }[] }}
 */
export function extractQuestions(paragraphs) {
  const { starts, format } = findQuestionStarts(paragraphs);
  const questions = starts.map((start, position) => {
    const end = starts[position + 1]?.index ?? paragraphs.length;
    const body = paragraphs.slice(start.index + 1, end).map(paragraph => paragraph.text);
    const questionLines = start.rest ? [start.rest] : [];
    let answerLines = [];
    let seenText = Boolean(start.rest);
    // The question is on its own line ("Q2. Explain ..."), so whatever follows is the answer.
    const questionOnHeadingLine = Boolean(takeMarks(start.rest).text);
    for (let i = 0; i < body.length; i += 1) {
      if (questionOnHeadingLine) {
        const first = body.findIndex(line => line.trim());
        const marker = first >= 0 ? ANSWER.exec(body[first]) : null;
        answerLines = marker ? [marker[1], ...body.slice(first + 1)] : body;
        break;
      }
      const answer = ANSWER.exec(body[i]);
      if (answer) { answerLines = [answer[1], ...body.slice(i + 1)]; break; }
      if (!body[i].trim() && seenText) { answerLines = body.slice(i + 1); break; }
      if (body[i].trim()) { questionLines.push(body[i].trim()); seenText = true; }
    }
    // An "Answer:" written on the heading line itself.
    const inline = /\s(?:ans(?:wer)?|solution)\s*:\s*/i.exec(questionLines[0] || '');
    if (inline && questionLines.length === 1) {
      answerLines = [questionLines[0].slice(inline.index + inline[0].length), ...answerLines];
      questionLines[0] = questionLines[0].slice(0, inline.index);
    }
    const { marks, text } = takeMarks(questionLines.join('\n').trim());
    const answer = answerLines.join('\n').replace(/^(?:[ \t]*\n)+/, '').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
    return {
      question_number: start.number,
      question_text: text,
      max_marks: marks,
      answer_text: answer.slice(0, MAX_ANSWER_CHARS),
    };
  });
  return { format, questions };
}

const isWordFile = relative => /\.docx$/i.test(relative) && !path.posix.basename(relative).startsWith('~$');

/** Questions from the Word files of one submission ({ relative_path → Buffer }); the richest file wins. */
export function questionsFromFiles(files) {
  let best = null;
  const unreadable = [];
  for (const [relative, data] of files) {
    if (!isWordFile(relative)) continue;
    try {
      const result = extractQuestions(docxParagraphs(data));
      if (result.questions.length && (!best || result.questions.length > best.questions.length)) best = { file: relative, ...result };
    } catch {
      unreadable.push(relative);
    }
  }
  return { best, unreadable };
}

const normalize = text => String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();

function mostCommon(values) {
  const counts = new Map();
  for (const value of values) {
    const key = typeof value === 'string' ? normalize(value) : value;
    const entry = counts.get(key) || { value, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)[0]?.value;
}

/**
 * Combines the question sets found in several students' documents: for each
 * question number, the wording and marks that most documents agree on.
 */
export function mergeQuestionSets(sets) {
  const byNumber = new Map();
  for (const set of sets) {
    for (const question of set) {
      if (!byNumber.has(question.question_number)) byNumber.set(question.question_number, []);
      byNumber.get(question.question_number).push(question);
    }
  }
  return [...byNumber.entries()].sort(([a], [b]) => a - b).map(([number, found]) => ({
    question_number: number,
    question_text: mostCommon(found.map(item => item.question_text).filter(Boolean)) || '',
    max_marks: mostCommon(found.map(item => item.max_marks).filter(value => value != null)) ?? null,
    found_in: found.length,
  }));
}

/** Fills in missing marks by sharing what is left of the exam total (in steps of 0.5). */
export function suggestMarks(questions, totalMarks) {
  const known = questions.reduce((sum, item) => sum + (item.max_marks ?? 0), 0);
  const missing = questions.filter(item => item.max_marks == null);
  if (!missing.length) return questions.map(item => ({ ...item, marks_from_document: true }));
  const left = Math.max(Number(totalMarks) - known, 0);
  const share = Math.floor((left / missing.length) * 2) / 2;
  let remainder = left - share * missing.length;
  return questions.map(item => {
    if (item.max_marks != null) return { ...item, marks_from_document: true };
    const isLast = item === missing.at(-1);
    const marks = share + (isLast ? remainder : 0);
    if (isLast) remainder = 0;
    return { ...item, max_marks: Math.max(Math.round(marks * 100) / 100, 0.5), marks_from_document: false };
  });
}
