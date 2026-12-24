// Funcții pure: fără pagină, fără rețea. Testate în test/logica.test.mjs.

/** Fără diacritice și majuscule, ca „stiri” să găsească „Știri”. */
export function normalizeaza(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// ---------- câmpuri de completat ----------

const CAMP = /\{\{\s*([^{}]+?)\s*\}\}/g;

/** Numele câmpurilor {{…}} din prompt, în ordinea apariției. */
export function campuri(text) {
  return [...new Set([...text.matchAll(CAMP)].map((m) => m[1]))];
}

/** „ce_vinzi” → „Ce vinzi” */
export function eticheta(nume) {
  const cuvinte = nume.replaceAll('_', ' ');
  return cuvinte.charAt(0).toUpperCase() + cuvinte.slice(1);
}

/** Promptul spart în bucăți: [{ text }, { text, camp, completat }], ca interfața să arate ce lipsește. */
export function bucati(text, valori = {}) {
  const rezultat = [];
  let ultimul = 0;
  for (const m of text.matchAll(CAMP)) {
    if (m.index > ultimul) rezultat.push({ text: text.slice(ultimul, m.index) });
    const valoare = valori[m[1]]?.trim();
    rezultat.push({ text: valoare || `[${eticheta(m[1])}]`, camp: m[1], completat: Boolean(valoare) });
    ultimul = m.index + m[0].length;
  }
  if (ultimul < text.length) rezultat.push({ text: text.slice(ultimul) });
  return rezultat;
}

/** Textul gata de copiat. Câmpurile goale rămân între paranteze drepte. */
export function completeaza(text, valori) {
  return bucati(text, valori).map((b) => b.text).join('');
}

/** Textul de editat de mână: câmpurile goale rămân câmpuri. */
export function pentruEditare(text, valori) {
  return bucati(text, valori).map((b) => (b.camp && !b.completat ? `{{${b.camp}}}` : b.text)).join('');
}

/** Înlocuiește un bloc {{nume}} întreg. Dacă e gol, dispare fără să lase rânduri goale în urmă. */
function punBloc(text, nume, continut) {
  return text.replaceAll(`{{${nume}}}`, () => continut).replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- profil ----------

export const CAMPURI_PROFIL = [
  { id: 'activitate', eticheta: 'Cu ce te ocupi?', inPrompt: 'Cu ce mă ocup', exemplu: 'Cabinet de contabilitate cu 3 oameni, în Cluj' },
  { id: 'clienti', eticheta: 'Cine îți sunt clienții?', inPrompt: 'Clienții mei', exemplu: 'Firme mici din construcții și comerț' },
  { id: 'oferta', eticheta: 'Ce vinzi și cu cât?', inPrompt: 'Ce vând', exemplu: 'Contabilitate lunară, de la 500 lei' },
  { id: 'obiectiv', eticheta: 'Ce vrei să obții în următoarele luni?', inPrompt: 'Obiectivul meu', exemplu: '10 clienți noi până în martie' },
  { id: 'ton', eticheta: 'Cum vrei să sune textele tale?', inPrompt: 'Tonul meu', exemplu: 'Direct, cald, fără jargon' },
];

/** Blocul „Despre mine”. Gol dacă profilul nu e completat. */
export function contextProfil(profil = {}) {
  const linii = CAMPURI_PROFIL.filter((c) => profil[c.id]?.trim()).map((c) => `- ${c.inPrompt}: ${profil[c.id].trim()}`);
  return linii.length ? `Despre mine:\n${linii.join('\n')}` : '';
}

export function cuProfil(text, profil) {
  return punBloc(text, 'profil', contextProfil(profil));
}

export const foloseteProfilul = (text) => text.includes('{{profil}}');

// ---------- știri ----------

const REGULA_LINKULUI =
  'Citește întâi articolul de la link. Dacă nu îl poți deschide, spune-mi asta din prima propoziție și lucrează ' +
  'doar cu ce scrie mai sus: nu inventa detalii, cifre sau citate.';

export function dataLunga(iso) {
  return new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
}

const relativ = new Intl.RelativeTimeFormat('ro', { numeric: 'auto' });

export function acumCat(iso, acum = new Date()) {
  const minute = Math.round((acum - new Date(iso)) / 60_000);
  if (minute < 1) return 'chiar acum';
  if (minute < 60) return relativ.format(-minute, 'minute');
  if (minute < 24 * 60) return relativ.format(-Math.round(minute / 60), 'hour');
  return relativ.format(-Math.round(minute / (24 * 60)), 'day');
}

/** Adresa fără parametrii care spun de unde a venit cititorul. */
export function faraUrmarire(url) {
  const u = new URL(url);
  for (const p of [...u.searchParams.keys()]) {
    if (/^(utm_|at_|mc_)|^(fbclid|gclid|cmpid|ocid)$/i.test(p)) u.searchParams.delete(p);
  }
  return u.href;
}

/** „azi”, „ieri”, „acum 3 zile”: pentru știrile la care știm ziua, nu și ora. */
export function inCeZi(iso, acum = new Date()) {
  const zi = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  return relativ.format(zi(new Date(iso)) - zi(acum), 'day');
}

function blocStire(stire) {
  return [
    `Știrea: „${stire.titlu}”`,
    `Sursa: ${stire.sursa}, ${dataLunga(stire.data)}`,
    stire.extras && `Pe scurt: ${stire.extras}`,
    `Link: ${faraUrmarire(stire.url)}`,
    stire.altele && `Scriu și alții: ${stire.altele.map((a) => `${a.sursa} (${faraUrmarire(a.url)})`).join(', ')}`,
  ].filter(Boolean).join('\n');
}

export function promptDinStire(stire, miscare) {
  return punBloc(`${miscare.text}\n\n${REGULA_LINKULUI}`, 'stire', blocStire(stire));
}

/** Un singur prompt din titlurile importante ale zilei. */
export function promptBriefing(stiri, acum = new Date()) {
  const lista = stiri.map((s, i) => `${i + 1}. „${s.titlu}” (${s.sursa}) ${faraUrmarire(s.url)}`).join('\n');
  return `Știrile zilei, ${dataLunga(acum)}:
${lista}

{{profil}}

Fă-mi briefingul zilei, în română, de citit în două minute:
- cele 3 știri care contează cel mai mult pentru mine, fiecare în două propoziții: ce s-a întâmplat și de ce îmi pasă;
- restul, într-un singur paragraf;
- la final, un singur lucru de făcut azi.

Deschide linkurile pe care le poți deschide. Dacă ai lucrat doar cu titlurile, spune-mi asta din prima propoziție și nu inventa detalii.`;
}

const cateSurse = (stire) => 1 + (stire.altele?.length ?? 0);

/**
 * Întâi subiectele acoperite de mai multe publicații în ultima zi, apoi cele în română, apoi cele mai
 * noi, luate pe rând din fiecare categorie.
 */
export function celeMaiImportante(stiri, cate, acum = new Date()) {
  const recente = stiri.filter((s) => acum - new Date(s.data) < 36 * 3_600_000);
  const ordonate = [...(recente.length ? recente : stiri)].sort(
    (a, b) => cateSurse(b) - cateSurse(a) || (b.limba === 'ro') - (a.limba === 'ro') || b.data.localeCompare(a.data),
  );
  const categorii = [...new Set(ordonate.map((s) => s.categorie))].map((c) => ordonate.filter((s) => s.categorie === c));
  const alese = [];
  for (let rand = 0; alese.length < cate && categorii.some((c) => c.length > rand); rand++) {
    alese.push(...categorii.flatMap((c) => c[rand] ?? []));
  }
  return alese.slice(0, cate);
}

export function filtreazaStiri(stiri, { categorie = 'toate', romana = false, cauta = '' }) {
  const cuvinte = normalizeaza(cauta).split(/\s+/).filter(Boolean);
  return stiri.filter((s) => {
    if (categorie !== 'toate' && s.categorie !== categorie) return false;
    if (romana && s.limba !== 'ro') return false;
    const text = normalizeaza(`${s.titlu} ${s.sursa} ${s.extras ?? ''}`);
    return cuvinte.every((c) => text.includes(c));
  });
}

// ---------- știri căutate de Claude (numai în versiunea din Claude) ----------

/** Doar date publice în prompt: căutarea trimite cuvinte către servicii din afară. */
export function promptFapte(stire) {
  return `${blocStire(stire)}

Caută știrea pe web și spune-mi faptele, în română: ce s-a întâmplat, cine, când, cifrele importante, ce urmează. Maximum 10 propoziții scurte, fiecare cu publicația în paranteză.

Dacă sursele se contrazic sau nu găsești știrea, spune asta. Nu completa din memorie.`;
}

/** Promptul unei știri, cu faptele găsite în locul regulii despre link. */
export function cuFapte(prompt, fapte) {
  return `${prompt.replace(REGULA_LINKULUI, '').trim()}

Nu ai nevoie să deschizi linkul. Am căutat știrea pe web acum; folosește doar faptele astea și nu adăuga altele:
"""
${fapte}
"""`;
}

export function promptStiriNoi(acum = new Date()) {
  return `Azi e ${dataLunga(acum)}. Caută pe web cele mai importante știri din ultimele 24 de ore din trei domenii: AI, tehnologie și finanțe, inclusiv economia României. Alege câte 5 din fiecare, de la publicații cunoscute, cât mai multe în română.

Folosește numai adrese de articole apărute în rezultatele căutării, nu pagini principale. Răspunde doar cu o listă JSON, fără alt text:
[{"url": "https://…", "titlu": "titlul articolului", "categorie": "ai" | "tech" | "finante", "limba": "ro" | "en", "data": "AAAA-LL-ZZ"}]`;
}

const faraCoada = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');

/**
 * Știrile din răspunsul lui Claude. Rămân doar cele cu adresa printre sursele căutării, iar titlul
 * e cel al paginii găsite, ca să nu intre în listă un articol inventat.
 */
export function stiriDinRaspuns(text, surse, acum = new Date()) {
  const lista = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
  const gasite = new Map(surse.filter((s) => /^https?:\/\//.test(s.url)).map((s) => [faraCoada(s.url), s]));
  return lista.flatMap((s) => {
    const sursa = gasite.get(faraCoada(String(s.url)));
    const data = new Date(`${s.data}T12:00:00`);
    const vechime = acum - data;
    if (!sursa || !['ai', 'tech', 'finante'].includes(s.categorie) || !(vechime < 4 * 86_400_000)) return [];
    const titlu = (sursa.title || String(s.titlu)).trim();
    return {
      id: faraCoada(sursa.url),
      titlu: titlu.length > 120 ? `${titlu.slice(0, 119)}…` : titlu,
      url: sursa.url,
      sursa: new URL(sursa.url).host.replace(/^www\./, ''),
      categorie: s.categorie,
      limba: s.limba === 'ro' ? 'ro' : 'en',
      data: new Date(Math.min(data, acum)).toISOString(),
      gasita: true,
    };
  });
}

// ---------- atelier ----------

export const INTREBARI = [
  { id: 'scop', eticheta: 'Ce vrei să obții?', exemplu: 'Scrie un email către clienții care nu mi-au trimis documentele pe noiembrie' },
  { id: 'context', eticheta: 'Ce trebuie să știe AI-ul despre situație?', exemplu: 'Termenul e vineri. Fără documente nu pot depune declarațiile la timp.' },
  { id: 'public', eticheta: 'Cine citește rezultatul?', exemplu: 'Patroni de firme mici, mereu pe fugă' },
  { id: 'format', eticheta: 'Cum arată un rezultat bun?', exemplu: 'Sub 120 de cuvinte, cu documentele lipsă într-o listă' },
  { id: 'evita', eticheta: 'Ce să evite?', exemplu: 'Tonul de reproș și termenii contabili' },
  { id: 'exemplu', eticheta: 'Ai un exemplu care îți place?', exemplu: 'Lipește un text scris de tine, ca să-ți prindă stilul' },
];

const CAND_NU_STIE =
  'Dacă îți lipsește o informație de care depinde rezultatul, întreabă-mă înainte să începi. Nu inventa cifre, nume sau surse.';

// Semnele se caută în textul fără diacritice. Merge și pe prompturi lipite, în română sau engleză.
const PUNCTE = [
  {
    id: 'scop', nume: 'Sarcina e clară',
    sfat: 'Începe cu un verb: scrie, compară, calculează, explică.',
    semn: /\b(scrie|rescrie|fa|fa-mi|fa-i|da-mi|compara|calculeaza|explica|analizeaza|rezuma|traduce|tradu|genereaza|creeaza|propune|gaseste|listeaza|verifica|ajuta-ma|transforma|pregateste|invata-ma|alege|extrage|corecteaza|citeste|spune-mi|arata-mi|cauta|vreau|am nevoie|write|draft|explain|compare|calculate|analy[sz]e|summari[sz]e|create|list|review|translate|generate|help me|find)\b/,
  },
  {
    id: 'context', nume: 'Are context',
    sfat: 'Spune cine ești și care e situația, ca unui coleg nou.',
    semn: /\b(context|despre mine|sunt|avem|lucrez|firma mea|situatia|pentru ca|deoarece|fiindca|termenul|background|i am|i'm|we are|our|because)\b/,
  },
  {
    id: 'public', nume: 'Știe cine citește',
    sfat: 'Un text pentru un contabil nu seamănă cu unul pentru clientul lui.',
    semn: /\b(cine (citeste|se uita|primeste)|publicul|audienta|cititor\w*|catre|pentru (clienti|oameni|echipa|patroni|incepatori|copii|un|o)|audience|readers?|for (a|an|my|our|the))\b/,
  },
  {
    id: 'format', nume: 'Cere o formă și o lungime',
    sfat: '„Tabel cu 3 coloane” sau „sub 100 de cuvinte” schimbă tot răspunsul.',
    semn: /\b(tabel\w*|lista|listeaza|coloane|formatul|structura|sub \d+|maxim(um)? \d+|cel mult|(\d+|un|o|doua|trei|patru|cinci|zece) (de )?(cuvinte|propozitii|fraze|randuri|paragraf\w*|pagin\w*|idei|variante|pasi|puncte|intrebari|exemple)|table|bullets?|steps|words|sentences|json|under \d+)\b/,
  },
  {
    id: 'evita', nume: 'Spune ce să evite',
    sfat: 'Ce te-a enervat la ultimul răspuns? Scrie aici.',
    semn: /\b(de evitat|evita|fara|nu (folosi|adauga|scrie|include|repeta|incepe|incheia)|avoid|without|do not|don't)\b/,
  },
  {
    id: 'exemplu', nume: 'Are un exemplu',
    sfat: 'Un singur exemplu bun face cât zece reguli.',
    semn: /"""|\b(exemplu\w*|in stilul|ca mai jos|for example|sample|like this)\b/,
  },
  {
    id: 'lipsuri', nume: 'Știe ce face când nu știe',
    sfat: 'Cere-i să te întrebe, nu să ghicească.',
    semn: /\b(intreaba-ma|nu inventa|(daca|cand|unde) (iti |ii )?(lipses\w*|nu (stii|ai|esti sigur|poti))|ask me|don't (make up|guess)|if you('re| are)? (not sure|unsure|don't know))\b/,
  },
];

/**
 * Ce are și ce îi lipsește unui prompt: [{ id, nume, sfat, ok }]. Un răspuns dat în Atelier acoperă
 * punctul lui, oricum ar fi scris. Doar sarcina se verifică mereu pe text.
 */
export function verifica(prompt, raspunsuri = {}) {
  const text = normalizeaza(prompt);
  return PUNCTE.map(({ id, nume, sfat, semn }) => ({
    id, nume, sfat, ok: (id !== 'scop' && Boolean(raspunsuri[id]?.trim())) || semn.test(text),
  }));
}

/** Promptul construit din răspunsurile din Atelier. */
export function construieste(raspunsuri) {
  const r = Object.fromEntries(INTREBARI.map(({ id }) => [id, raspunsuri[id]?.trim() ?? '']));
  if (!r.scop) return '';
  const stieCandNuStie = verifica(r.scop).find((p) => p.id === 'lipsuri').ok;
  return [
    r.scop,
    r.context && `Context: ${r.context}`,
    r.public && `Cine citește: ${r.public}`,
    r.format && `Un rezultat bun: ${r.format}`,
    r.evita && `De evitat: ${r.evita}`,
    r.exemplu && `Scrie în stilul acestui exemplu:\n"""\n${r.exemplu}\n"""`,
    !foloseteProfilul(r.scop) && !r.scop.includes('Despre mine:') && '{{profil}}',
    !stieCandNuStie && CAND_NU_STIE,
  ].filter(Boolean).join('\n\n');
}

/** Cererea prin care un model rescrie promptul. Răspunsul e doar promptul nou. */
export function promptDeRescriere(prompt) {
  return `Rescrie promptul de mai jos ca să dea un rezultat bun din prima încercare.

Păstrează intenția, limba și toate datele mele. Adaugă doar ce lipsește și ar schimba rezultatul:
- la ce folosește răspunsul și cum se vede că e bun;
- contextul pe care ar trebui să-l afle un coleg nou;
- forma răspunsului: lungime, structură, ton;
- ce face când îi lipsește o informație: întreabă, nu inventează.

Unde lipsește ceva ce doar eu știu, pune un câmp între acolade duble, de exemplu {{termenul limită}}. Scrie natural, în propoziții scurte. Fără roluri de tipul „ești un expert”, fără umplutură și fără pași evidenți.

Răspunde doar cu promptul rescris, fără introducere și fără explicații.

<prompt>
${prompt}
</prompt>`;
}

/** Modelele pun uneori promptul rescris într-un bloc de cod sau între etichete: le scoatem. */
export function curataRaspuns(text) {
  return text
    .trim()
    .replace(/^```\w*\n([\s\S]*?)\n?```$/, '$1')
    .replace(/^<prompt>\n?([\s\S]*?)\n?<\/prompt>$/, '$1')
    .trim();
}

/** Un titlu scurt pentru un prompt salvat: începutul primei propoziții. */
export function titluDin(text) {
  const rand = text.trim().split('\n')[0].replace(/[.:;,\s]+$/, '');
  if (rand.length <= 60) return rand;
  return `${rand.slice(0, 59).replace(/\s+\S*$/, '')}…`;
}

// ---------- deschidere în alte aplicații ----------

// Peste atât, serverele pot refuza adresa. Promptul e oricum copiat înainte de deschidere.
const LUNGIME_MAXIMA_LINK = 6000;

export function linkuriAI(prompt) {
  const text = encodeURIComponent(prompt.toWellFormed());
  const parametru = text.length <= LUNGIME_MAXIMA_LINK ? `?q=${text}` : '';
  return [
    { nume: 'Claude', url: `https://claude.ai/new${parametru}` },
    { nume: 'ChatGPT', url: `https://chatgpt.com/${parametru}` },
    { nume: 'Gemini', url: 'https://gemini.google.com/app' },
  ];
}

// ---------- date mutate între dispozitive ----------

/** Verifică datele lipite la „Adu datele” și păstrează numai ce cunoaște aplicația. */
export function citesteExport(text) {
  const date = JSON.parse(text);
  const textScurt = (v, limita) => (typeof v === 'string' ? v.slice(0, limita) : '');
  const profil = Object.fromEntries(CAMPURI_PROFIL.map(({ id }) => [id, textScurt(date?.profil?.[id], 2000)]).filter(([, v]) => v));
  const favorite = (Array.isArray(date?.favorite) ? date.favorite : []).filter((id) => /^[\w-]{1,60}$/.test(id));
  const prompturi = (Array.isArray(date?.prompturi) ? date.prompturi : [])
    .map((p) => ({ titlu: textScurt(p?.titlu, 200), text: textScurt(p?.text, 100_000) }))
    .filter((p) => p.text);
  if (!Object.keys(profil).length && !favorite.length && !prompturi.length) throw new Error('fără date Promptar');
  return { profil, favorite, prompturi };
}
