const rawBase = import.meta.env.BASE_URL ?? '/CV-WEB';
const normalizedBase = rawBase.replace(/\/+$/, '') || '';

const FILE_EXT_RE = /\.[a-zA-Z0-9]{1,8}$/;
const EXTERNAL_RE = /^(https?:\/\/|mailto:|tel:)/i;

/**
 * Resuelve rutas locales relativas contra la subruta configurada (`/CV-WEB`).
 * Rechaza entradas que ya incluyan el prefijo base para evitar dobles prefijos.
 */
export function url(segmento = ''): string {
  const input = segmento.trim();

  if (EXTERNAL_RE.test(input)) {
    return input;
  }

  if (normalizedBase && (input === normalizedBase || input.startsWith(`${normalizedBase}/`))) {
    throw new Error(`La ruta "${input}" ya incluye la base "${normalizedBase}". Pasa un segmento relativo.`);
  }

  const clean = input.replace(/^\/+/, '');
  if (!clean) {
    return `${normalizedBase}/`;
  }

  if (clean.startsWith('#')) {
    return `${normalizedBase}/${clean}`;
  }

  const hashIndex = clean.indexOf('#');
  const pathPart = hashIndex >= 0 ? clean.slice(0, hashIndex) : clean;
  const hashPart = hashIndex >= 0 ? clean.slice(hashIndex) : '';

  const trimmedPath = pathPart.replace(/\/+$/, '');
  if (!trimmedPath) {
    return `${normalizedBase}/${hashPart}`;
  }

  const suffix = FILE_EXT_RE.test(trimmedPath) ? '' : '/';
  return `${normalizedBase}/${trimmedPath}${suffix}${hashPart}`;
}

/**
 * Construye URL absoluta para etiquetas canonical y metadatos.
 */
export function absoluteUrl(segmento: string, site: URL | undefined): string {
  const origin = site ?? new URL('https://example.invalid');
  return new URL(url(segmento), origin).toString();
}
