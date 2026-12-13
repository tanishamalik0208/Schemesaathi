import { Router } from 'express';
import { createSchemeController } from '../controllers/scheme.controller.js';
import type { createSchemeService } from '../services/schemeService.js';

type SchemeService = ReturnType<typeof createSchemeService>;

export function createSchemeRouter(service: SchemeService) {
  const router = Router();
  const controller = createSchemeController(service);

  router.get('/schemes/categories', controller.categories);
  router.get('/schemes', controller.list);
  router.post('/schemes/compare', controller.compare);
  router.get('/schemes/:id', controller.get);

  return router;
}
