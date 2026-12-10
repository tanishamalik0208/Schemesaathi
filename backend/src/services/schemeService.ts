import schemesData from '../data/schemes.json' with { type: 'json' };
import type { Scheme } from '../types/scheme.js';

const schemes = schemesData as Scheme[];

export function listSchemes(params: { search?: string; category?: string; location?: string; status?: string } = {}) {
  const search = params.search?.trim().toLowerCase();
  return schemes.filter((scheme) => {
    if (params.category && params.category !== 'All' && scheme.category !== params.category) return false;
    if (params.status && params.status !== 'All' && scheme.verification.status !== params.status) return false;
    if (params.location && params.location !== 'All') {
      const text = JSON.stringify(scheme).toLowerCase();
      if (!text.includes(params.location.toLowerCase()) && params.location.toLowerCase() !== 'all india') return false;
    }
    if (search) {
      const haystack = `${scheme.name} ${scheme.description} ${scheme.department} ${scheme.category}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export function getScheme(id: string) {
  return schemes.find((scheme) => scheme.id === id);
}

export function compareSchemes(ids: string[]) {
  return [...new Set(ids)].map(getScheme).filter((scheme): scheme is Scheme => Boolean(scheme));
}

export function categories() {
  return ['All', ...new Set(schemes.map((scheme) => scheme.category))];
}
