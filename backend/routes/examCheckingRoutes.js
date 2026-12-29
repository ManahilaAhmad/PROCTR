import express from 'express';
import {
  examCheckingFeatures,
  listTeacherExams,
  getExamConfiguration,
  saveExamConfiguration,
  saveExamSettings,
  listExamSubmissions,
  fetchWordQuestions,
  evaluateSubmission,
  getEvaluation,
  adjustEvaluation,
  finalizeEvaluation,
  reopenEvaluation,
  listOwnFinalResults,
  getExamIntegrity,
  getMarkSheet,
} from '../controllers/examCheckingController.js';
import {
  cheatingDetectionHealth,
  getCheatingStatus,
  runCheatingDetection,
  getCheatingResults,
  getCheatingPair,
  reviewCheatingPair,
  downloadCheatingReport,
} from '../controllers/cheatingDetectionController.js';
import { requireParamExamManage } from '../middleware/examAuthorization.js';
import { requireRole, requireSession } from '../middleware/sessionAuth.js';
import { createRateLimiter } from '../middleware/security.js';

// Used by both the website and the desktop app (same session tokens and API).
const router = express.Router();
router.use(requireSession);

const teacher = [requireRole('teacher', 'admin')];
const examTeacher = [...teacher, requireParamExamManage];
const gradingLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 120 });

router.get('/features', examCheckingFeatures);
router.get('/teacher/exams', ...teacher, listTeacherExams);
router.get('/student/results', requireRole('student', 'admin'), listOwnFinalResults);

router.get('/exams/:examId/config', ...examTeacher, getExamConfiguration);
router.put('/exams/:examId/config', ...examTeacher, saveExamConfiguration);
router.put('/exams/:examId/settings', ...examTeacher, saveExamSettings);
router.get('/exams/:examId/submissions', ...examTeacher, listExamSubmissions);
router.get('/exams/:examId/word-questions', ...examTeacher, gradingLimit, fetchWordQuestions);
router.post('/exams/:examId/submissions/:submissionId/evaluate', ...examTeacher, gradingLimit, evaluateSubmission);
router.get('/exams/:examId/evaluations/:evaluationId', ...examTeacher, getEvaluation);
router.post('/exams/:examId/evaluations/:evaluationId/adjust', ...examTeacher, adjustEvaluation);
router.post('/exams/:examId/evaluations/:evaluationId/finalize', ...examTeacher, finalizeEvaluation);
router.post('/exams/:examId/evaluations/:evaluationId/reopen', ...examTeacher, reopenEvaluation);
router.get('/exams/:examId/integrity', ...examTeacher, getExamIntegrity);
router.get('/exams/:examId/marksheet', ...examTeacher, getMarkSheet);

// MOSS cheating detection (Python service in "Cheating Detection/", called only from here).
const detectionLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 20 });
router.get('/cheating/health', ...teacher, cheatingDetectionHealth);
router.get('/exams/:examId/cheating/status', ...examTeacher, getCheatingStatus);
router.post('/exams/:examId/cheating/run', ...examTeacher, detectionLimit, runCheatingDetection);
router.get('/exams/:examId/cheating/results', ...examTeacher, getCheatingResults);
router.get('/exams/:examId/cheating/pairs/:pairId', ...examTeacher, getCheatingPair);
router.post('/exams/:examId/cheating/pairs/:pairId/review', ...examTeacher, reviewCheatingPair);
router.get('/exams/:examId/cheating/report', ...examTeacher, downloadCheatingReport);

export default router;
