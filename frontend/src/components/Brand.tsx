import { Link } from 'react-router-dom';

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="SchemeSaathi home">
      <span className="brand-mark" aria-hidden="true">स</span>
      <span className="brand-name">Scheme<span>Saathi</span></span>
    </Link>
  );
}
