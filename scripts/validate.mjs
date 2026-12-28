import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const expectedSlugs = [
  'arquitectura-cv-ia',
  'percepcion-robotica-cimat',
  'fisica-y-coheteria-experimental',
  'plantilla-marca-personal',
];

const errors = [];
let verified = 0;
function validateLinks(page, html) {
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
  if (new Set(ids).size !== ids.length) errors.push(page + ' contiene identificadores repetidos');
  const base = new URL('/CV-WEB/' + page.replaceAll('\\', '/'), 'https://local.invalid');
  for (const [, link] of html.matchAll(/<(?:a|img|link|script)\b[^>]*?\s(?:href|src)="([^"]+)"/g)) {
    const dest = new URL(link, base);
    if (dest.origin !== base.origin) continue;
    if (!dest.pathname.startsWith('/CV-WEB/')) {
      errors.push(page + ' fuera de la base local ' + link);
      continue;
    }
    const rel =
      dest.pathname.slice('/CV-WEB/'.length) + (dest.pathname.endsWith('/') ? 'index.html' : '');
    const file = path.join(distDir, rel);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      errors.push(page + ' sin recurso ' + link);
      continue;
    }
    if (
      dest.hash &&
      !fs.readFileSync(file, 'utf8').includes('id="' + decodeURIComponent(dest.hash.slice(1)) + '"')
    ) {
      errors.push(page + ' sin destino ' + link);
      continue;
    }
    verified++;
  }
  for (const [image] of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="[^"]+"/.test(image))
      errors.push(page + ' contiene una fotografía sin descripción');
  }
}

function checkExists(relPath) {
  const full = path.join(distDir, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Falta archivo esperado en dist/: ${relPath}`);
    return null;
  }
  return fs.readFileSync(full, 'utf8');
}

function validateHtml(relPath, html) {
  validateLinks(relPath, html);
  const h1Matches = html.match(/<h1[\s>]/gi) ?? [];
  if (h1Matches.length !== 1) {
    errors.push(`${relPath}: se esperaba exactamente 1 <h1>, encontrados ${h1Matches.length}`);
  }

  if (html.includes('/CV-WEB/CV-WEB/')) {
    errors.push(`${relPath}: contiene doble prefijo /CV-WEB/CV-WEB/`);
  }

  if (/href="\/(proyectos\/|cv\/|tesis\/|_astro\/|favicon\.svg)/i.test(html)) {
    errors.push(`${relPath}: contiene enlace absoluto sin prefijo /CV-WEB/`);
  }

  if (/lorem ipsum|example@|492 104/i.test(html)) {
    errors.push(`${relPath}: contiene texto de relleno, correo ficticio o teléfono privado`);
  }

  if (
    html.includes('sergio-robles.pdf') &&
    !fs.existsSync(path.join(distDir, 'cv/sergio-robles.pdf'))
  ) {
    errors.push(`${relPath}: enlaza sergio-robles.pdf pero el archivo no existe en dist/cv/`);
  }
}

const indexHtml = checkExists('index.html');
if (indexHtml) validateHtml('index.html', indexHtml);

const notFoundHtml = checkExists('404.html');
if (notFoundHtml) validateHtml('404.html', notFoundHtml);

const demoHtml = checkExists(path.join('demos', 'marca-personal', 'index.html'));
if (demoHtml) validateHtml(path.join('demos', 'marca-personal', 'index.html'), demoHtml);

checkExists('favicon.svg');

for (const slug of expectedSlugs) {
  const rel = path.join('proyectos', slug, 'index.html');
  const caseHtml = checkExists(rel);
  if (caseHtml) validateHtml(rel, caseHtml);
}

if (errors.length > 0) {
  console.error('Validación fallida:');
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Validación OK: ${3 + expectedSlugs.length} páginas HTML y ${verified} referencias locales verificadas bajo /CV-WEB/.`,
);
