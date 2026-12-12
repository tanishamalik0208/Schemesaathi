import schemesJson from './schemes.json' with { type: 'json' };
import { assertValidDataset } from './schema.js';

assertValidDataset(schemesJson);

export const schemes: readonly import('./types.js').Scheme[] = schemesJson;

export { assertValidDataset, DatasetValidationError, validateSchemes } from './schema.js';
export type * from './types.js';
