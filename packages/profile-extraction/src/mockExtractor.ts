import { extractProfile } from './extractor.js';
import type { ExtractionResponse, ProfileExtractionProvider } from './types.js';

export class MockProfileExtractor implements ProfileExtractionProvider {
  readonly mode = 'mock-rule-based' as const;

  extract(input: unknown): ExtractionResponse {
    return extractProfile(input);
  }
}

export const mockProfileExtractor: ProfileExtractionProvider = new MockProfileExtractor();
