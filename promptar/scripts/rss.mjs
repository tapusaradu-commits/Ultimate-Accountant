// Citirea și curățarea fluxurilor RSS/Atom. Doar funcții pure: fără rețea, fără fișiere.
import { createHash } from 'node:crypto';
import { DomUtils, parseDocument } from 'htmlparser2';

/**
 * Art. 94^1 din Legea 8/1996: dintr-o publicație de presă se pot folosi liber doar
 * „extrase foarte scurte, de maximum 120 de caractere”. Nu mări limita fără avocat.
 */
export const LIMITA_EXTRAS = 120;

const ORE = 3_600_000;

/** Textul curat dintr-un fragment care poate conține HTML și entități. */
export function textSimplu(html) {
  const doc = parseDocument(String(html ?? ''));
  return DomUtils.textContent(doc.children).replace(/\s+/g, ' ').trim();
}

/** Taie la limita legală, între cuvinte, cu tot cu „…”. */
export function scurteaza(text, limita = LIMITA_EXTRAS) {
  const caractere = [...text];
  if (caractere.length <= limita) return text;
  const taiat = caractere.slice(0, limita - 1).join('');
  const spatiu = taiat.lastIndexOf(' ');
  const capat = spatiu > limita * 0.6 ? taiat.slice(0, spatiu) : taiat;
  return capat.replace(/[\s,.;:–—-]+$/, '') + '…';
}

/** Descrierile WordPress se termină cu „The post X appeared first on Y”, care nu spune nimic. */
function curataDescrierea(html) {
  return textSimplu(html)
    .replace(/\s*(The post .+ (appeared first on|first appeared on) .+|Articolul .+ apare prima dată în .+)$/i, '')
    .replace(/\s*(\[…\]|\[\.\.\.\]|Read more…?|Citește mai mult.*)$/i, '')
    .trim();
}

// Prescurtările de fus orar pe care Date.parse nu le știe.
const FUSURI = { EET: '+0200', EEST: '+0300', CET: '+0100', CEST: '+0200', BST: '+0100' };

export function citesteData(text) {
  const t = (text ?? '').trim().replace(/\b(EEST|EET|CEST|CET|BST)$/, (f) => FUSURI[f]);
  const ms = Date.parse(t);
  return Number.isNaN(ms) ? null : new Date(ms);
}

/** Aceeași adresă fără parametri de urmărire, ca să recunoaștem articolul din mai multe fluxuri. */
export function adresaCanonica(url) {
  const u = new URL(url);
  u.hash = '';
  for (const p of [...u.searchParams.keys()]) {
    if (/^(utm_|at_|mc_)|^(fbclid|gclid|cmpid|ocid)$/i.test(p)) u.searchParams.delete(p);
  }
  return `${u.host.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}${u.search}`;
}

function adresaValida(text) {
  const t = (text ?? '').trim();
  return /^https?:\/\//i.test(t) && URL.canParse(t) ? t : null;
}

/** Primul element cu unul dintre numele date care are conținut. */
function continut(element, ...nume) {
  for (const n of nume) {
    for (const copil of element.children) {
      if (copil.name !== n) continue;
      const text = DomUtils.textContent(copil).trim();
      if (text) return text;
    }
  }
  return '';
}

function adresaArticolului(element) {
  const linkuri = element.children.filter((c) => c.name === 'link');
  // Atom: <link rel="alternate" href="…">
  const atom = linkuri.find((l) => l.attribs?.href && (l.attribs.rel ?? 'alternate') === 'alternate');
  if (atom) return adresaValida(atom.attribs.href);
  // RSS: <link>…</link>, iar dacă lipsește, <guid> când e o adresă
  return adresaValida(continut(element, 'link')) ?? adresaValida(continut(element, 'guid'));
}

/** Articolele dintr-un document RSS 2.0, RSS 1.0 (RDF) sau Atom. */
export function citesteFlux(xml) {
  const doc = parseDocument(xml, { xmlMode: true });
  const radacina = doc.children.find((n) => ['rss', 'feed', 'rdf:RDF'].includes(n.name));
  if (!radacina) throw new Error('răspunsul nu e RSS sau Atom');

  const numeArticol = radacina.name === 'feed' ? 'entry' : 'item';
  return DomUtils.getElementsByTagName(numeArticol, radacina, true)
    .map((el) => ({
      titlu: textSimplu(continut(el, 'title')),
      url: adresaArticolului(el),
      data: citesteData(continut(el, 'pubDate', 'published', 'dc:date', 'updated')),
      descriere: curataDescrierea(continut(el, 'description', 'summary', 'content')),
    }))
    .filter((a) => a.titlu && a.url && a.data);
}

/** Octeții în text, după codarea declarată (unele site-uri nu folosesc UTF-8). */
export function decodeaza(octeti, tipContinut = '') {
  const inceput = new TextDecoder('latin1').decode(octeti.subarray(0, 200));
  const codare =
    /charset=["']?([\w-]+)/i.exec(tipContinut)?.[1] ??
    /<\?xml[^>]*encoding=["']([\w-]+)["']/i.exec(inceput)?.[1] ??
    'utf-8';
  try {
    return new TextDecoder(codare).decode(octeti);
  } catch {
    return new TextDecoder().decode(octeti);
  }
}

/**
 * Articolele unei surse, în forma publicată. Pentru presă păstrăm doar titlul; extrasul apare
 * numai la instituții și companii, care își publică singure comunicatele.
 */
export function pregateste(articole, sursa, acum, { zile = 7, maxim = 12 } = {}) {
  const limitaVeche = acum.getTime() - (sursa.zile ?? zile) * 24 * ORE;
  return articole
    .filter((a) => a.data.getTime() >= limitaVeche)
    .sort((a, b) => b.data - a.data)
    .slice(0, maxim)
    .map((a) => {
      const titlu = scurteaza(a.titlu);
      const extras = sursa.presa ? '' : scurteaza(a.descriere);
      return {
        id: createHash('sha1').update(adresaCanonica(a.url)).digest('hex').slice(0, 10),
        titlu,
        url: a.url,
        sursa: sursa.nume,
        categorie: sursa.categorie,
        limba: sursa.limba,
        // Unele fluxuri trimit ora locală fără fus: nu arătăm știri „din viitor”.
        data: new Date(Math.min(a.data.getTime(), acum.getTime())).toISOString(),
        ...(extras && extras !== titlu && { extras }),
      };
    });
}

const CUVINTE_GOALE = new Set(
  `the and for with from into over after that this its are was has have will new how why what says say
   din pentru care este sunt mai dupa cum cat catre prin spre fost sau ale lui lor intre fata una unui unei`
    .split(/\s+/),
);

export function cuvinteCheie(titlu) {
  const simplu = titlu.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return new Set(
    simplu.split(/[^a-z0-9]+/).filter((c) => (c.length > 2 || /\d/.test(c)) && !CUVINTE_GOALE.has(c)),
  );
}

/** Două titluri vorbesc despre același subiect dacă împart cel puțin 4 cuvinte și jumătate din total. */
export function acelasiSubiect(a, b) {
  let comune = 0;
  for (const c of a) if (b.has(c)) comune++;
  return comune >= 4 && comune / (a.size + b.size - comune) >= 0.5;
}

/**
 * Ordonează după dată, scoate dublurile și adună sub același titlu sursele care scriu despre
 * același subiect în 48 de ore. Câte surse îl acoperă e cel mai bun semn că subiectul contează.
 */
export function aduna(stiri, { maximPeCategorie = 40 } = {}) {
  const vazute = new Set();
  const grupuri = [];
  const peCategorie = {};

  for (const stire of [...stiri].sort((a, b) => b.data.localeCompare(a.data))) {
    if (vazute.has(stire.id)) continue;
    vazute.add(stire.id);

    const cuvinte = cuvinteCheie(stire.titlu);
    const grup = grupuri.find(
      (g) =>
        Date.parse(g.stire.data) - Date.parse(stire.data) <= 48 * ORE &&
        g.stire.sursa !== stire.sursa &&
        !g.altele.some((s) => s.sursa === stire.sursa) &&
        acelasiSubiect(g.cuvinte, cuvinte),
    );
    if (grup) {
      grup.altele.push({ sursa: stire.sursa, url: stire.url });
      continue;
    }

    peCategorie[stire.categorie] ??= 0;
    if (peCategorie[stire.categorie]++ < maximPeCategorie) grupuri.push({ stire, cuvinte, altele: [] });
  }

  return grupuri.map(({ stire, altele }) => (altele.length ? { ...stire, altele } : stire));
}
