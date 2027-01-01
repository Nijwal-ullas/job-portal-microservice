import { Router } from 'express';

import type { InterviewController } from '../controllers/InterviewController.js';

const createInterviewRoutes = (interviewController: InterviewController): Router => {
  const router: Router = Router();

  router.post('/questions/generate', interviewController.generateQuestions);
  router.post('/start', interviewController.start);
  router.post('/:sessionId/recording-consent', interviewController.acceptRecordingConsent);
  router.post(
    '/:sessionId/recording-upload-signature',
    interviewController.createRecordingUploadSignature
  );
  router.post('/:sessionId/recordings/complete', interviewController.saveUploadedRecording);
  router.get('/my-statuses', interviewController.getMyStatuses);
  router.put('/:sessionId/answers', interviewController.saveAnswer);
  router.post('/:sessionId/submit', interviewController.submit);
  router.get(
    '/recruiter/applications/:applicationId/report',
    interviewController.getRecruiterReport
  );
  router.post(
    '/recruiter/applications/:applicationId/evaluate',
    interviewController.evaluateRecruiterInterview
  );
  router.get(
    '/recruiter/sessions/:sessionId/recording-playback',
    interviewController.getRecruiterRecordingPlayback
  );

  return router;
};

export default createInterviewRoutes;
