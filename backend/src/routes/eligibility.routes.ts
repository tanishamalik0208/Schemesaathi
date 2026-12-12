import { Router } from 'express';
import { createEligibilityController } from '../controllers/eligibility.controller.js';
import type { createEligibilityService } from '../services/eligibilityService.js';

type EligibilityService = ReturnType<typeof createEligibilityService>;

export function createEligibilityRouter(service: EligibilityService) {
  const router = Router();
  const controller = createEligibilityController(service);

  router.post('/eligibility/evaluate', controller.evaluate);
  return router;
}
