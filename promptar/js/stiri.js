import { miscariPentru } from '../date/miscari.js';
import { ciorna, tineMinte } from './ciorna.js';
import { claude, intreaba } from './claude.js';
import { anunta, butoaneDeAles, h, linkExtern, salveaza } from './dom.js';
import { creeazaLista } from './lista.js';
import {
  acumCat, celeMaiImportante, dataLunga, filtreazaStiri, inCeZi, promptBriefing, promptDinStire, promptStiriNoi, stiriDinRaspuns, titluDin,
} from './logica.js';
import { creeazaPanou } from './panou.js';
import { pune } from './stocare.js';

const CATEGORII = [{ id: 'toate', nume: 'Toate' }, { id: 'ai', nume: 'AI' }, { id: 'tech', nume: 'Tech' }, { id: 'finante', nume: 'Finanțe' }];
const NUME_CATEGORIE = Object.fromEntries(CATEGORII.map((c) => [c.id, c.nume]));
const CATE_ODATA = 30;
const VECHI = 26 * 3_600_000;

/** Ce vine din date/stiri.json, scris din oră în oră de scripts/stiri.mjs. */
export const flux = { stiri: [], surse: [], generat: null, stare: 'incarca' };

export async function incarcaStirile() {
  try {
    const r = await fetch('date/stiri.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const { stiri, surse, generat } = await r.json();
    const noi = generat !== flux.generat;
    const gasite = flux.stiri.filter((s) => s.gasita && !stiri.some((x) => x.url === s.url));
    Object.assign(flux, { stiri: [...gasite, ...stiri], surse, generat, stare: 'gata' });
    return noi;
  } catch {
    if (!flux.stiri.length) flux.stare = 'eroare';
    return true;
  }
}

const cateSurse = (n) => `${n} surse`;

function randStire(stire) {
  return h('li', {}, h('div', { class: 'rand' },
    h('p', { class: 'meta' },
      h('span', {}, `${NUME_CATEGORIE[stire.categorie]} · ${stire.sursa} · ${(stire.gasita ? inCeZi : acumCat)(stire.data)}`),
      stire.limba === 'en' && h('span', { class: 'eticheta' }, 'în engleză'),
      stire.altele && h('span', { class: 'eticheta plina' }, cateSurse(stire.altele.length + 1)),
      stire.gasita && h('span', { class: 'eticheta' }, 'găsită de Claude')),
    h('h3', {}, h('button', { type: 'button', lang: stire.limba }, stire.titlu))));
}

/** Prima știre e mare, iar pe telefon arată din start ce poți face cu ea. */
function randPrima(stire, laMiscare) {
  const rand = randStire(stire);
  rand.classList.add('prima', ...(stire.titlu.length > 70 ? ['lunga'] : []));
  rand.append(h('div', { class: 'invitatie' }, h('p', {}, 'Ce faci cu știrea asta?'),
    h('div', { class: 'optiuni' }, miscariPentru(stire.categorie).map((m) =>
      h('button', { type: 'button', onclick: () => laMiscare(m.id) }, m.nume)))));
  return rand;
}

function randBriefing(cate) {
  return h('li', { class: 'briefing' }, h('div', { class: 'rand' },
    h('h3', {}, h('button', { type: 'button' }, 'Briefingul zilei')),
    h('p', { class: 'meta' }, `Cele mai importante ${cate} titluri, într-un singur prompt`)));
}

export function vedereStiri(vedere) {
  const filtru = ciorna.stiri;
  const panou = creeazaPanou();
  const lista = creeazaLista(vedere, panou, arataStirea);
  const actualizat = h('p', { class: 'actualizat' });
  const subsol = h('footer');
  let cate = CATE_ODATA;
  let cautaAcum = null;

  const azi = new Intl.DateTimeFormat('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const doarRomana = h('button', {
    type: 'button', 'aria-pressed': String(filtru.romana),
    onclick: () => { filtru.romana = !filtru.romana; doarRomana.setAttribute('aria-pressed', String(filtru.romana)); filtreaza(); },
  }, 'Doar în română');
  const categorii = butoaneDeAles('Categoria', CATEGORII, filtru.categorie, (id) => { filtru.categorie = id; filtreaza(); });
  const cauta = h('input', {
    type: 'search', id: 'cauta-stiri', placeholder: 'Caută în știri', 'aria-label': 'Caută în știri', value: filtru.cauta,
    oninput: (e) => { filtru.cauta = e.target.value; filtreaza(); },
  });
  vedere.append(h('div', { class: 'stanga' },
    h('div', { class: 'cap' },
      h('h1', {}, azi.charAt(0).toUpperCase() + azi.slice(1)),
      actualizat,
      h('div', { class: 'filtre' }, categorii, h('div', { class: 'optiuni' }, doarRomana), cauta)),
    lista.element, subsol));

  function filtreaza() {
    cate = CATE_ODATA;
    tineMinte();
    deseneaza();
  }

  const importante = () => celeMaiImportante(flux.stiri, 9);

  function deseneaza() {
    deseneazaActualizarea();
    if (flux.stare !== 'gata') {
      const text = flux.stare === 'incarca' ? 'Se încarcă știrile…' : 'Știrile nu s-au încărcat.';
      lista.element.replaceChildren(h('p', { class: 'gol' }, text, flux.stare === 'eroare' &&
        h('button', { type: 'button', class: 'legatura', onclick: async () => { await incarcaStirile(); deseneaza(); } }, 'Încearcă din nou')));
      return;
    }
    const gasite = filtreazaStiri(flux.stiri, filtru);
    // Fără căutare, prima e știrea despre care scriu cele mai multe publicații.
    const [prima] = filtru.cauta ? gasite : celeMaiImportante(gasite, 1);
    const restul = gasite.filter((s) => s !== prima);
    const deAratat = prima ? [prima, ...restul.slice(0, cate - 1)] : [];
    const faraFiltru = filtru.categorie === 'toate' && !filtru.cauta;
    lista.deseneaza([{
      elemente: [
        ...deAratat.slice(0, 1).map((s) => ({ id: s.id, rand: randPrima(s, (miscare) => { ciorna.miscare = miscare; lista.apasa(s.id); }) })),
        ...(faraFiltru ? [{ id: 'briefing', rand: randBriefing(importante().length) }] : []),
        ...deAratat.slice(1).map((s) => ({ id: s.id, rand: randStire(s) })),
      ],
    }], ciorna.stire);
    if (!prima) {
      lista.element.replaceChildren(h('p', { class: 'gol' }, 'Nicio știre pentru filtrele astea.',
        h('button', { type: 'button', class: 'legatura', onclick: arataToate }, 'Arată toate știrile')));
    }
    const ramase = gasite.length - deAratat.length;
    subsol.replaceChildren(...(ramase > 0 ? [h('button', {
      type: 'button', class: 'mai-multe', onclick: () => { cate = Infinity; deseneaza(); },
    }, `Încă ${ramase} ${ramase === 1 ? 'știre' : ramase < 20 ? 'știri' : 'de știri'}`)] : []), surse());
  }

  function arataToate() {
    Object.assign(filtru, { categorie: 'toate', romana: false, cauta: '' });
    cauta.value = '';
    doarRomana.setAttribute('aria-pressed', 'false');
    categorii.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0)));
    filtreaza();
  }

  function surse() {
    const bune = flux.surse.filter((s) => s.ok);
    const nume = (lista_) => [...new Map(lista_.map((s) => [`${s.nume}|${s.categorie}`, s])).values()];
    return h('div', { class: 'subsol' },
      h('details', {},
        h('summary', {}, `${bune.length} din ${flux.surse.length} fluxuri au răspuns la ultima actualizare`),
        CATEGORII.slice(1).map(({ id, nume: titlu }) => h('p', {}, h('strong', {}, `${titlu}: `),
          nume(flux.surse.filter((s) => s.categorie === id)).flatMap((s, i) => [i ? ', ' : '', linkExtern(s.site, s.nume), s.ok ? '' : ' (nu răspunde)'])))),
      h('p', {}, 'Titlurile aparțin publicațiilor. Promptar arată titlul și linkul, articolul îl citești la ele.'));
  }

  function deseneazaActualizarea() {
    if (!flux.generat) return actualizat.replaceChildren();
    const vechi = Date.now() - new Date(flux.generat) > VECHI;
    return actualizat.replaceChildren(
      h('span', {}, vechi ? `Știri adunate pe ${dataLunga(flux.generat)}.` : `Actualizat ${acumCat(flux.generat)}.`),
      ...(claude.cauta ? [h('button', { type: 'button', class: 'legatura', disabled: Boolean(cautaAcum), onclick: cautaStiriNoi },
        cautaAcum ? 'Claude caută…' : 'Caută știri noi cu Claude')] : []));
  }

  async function cautaStiriNoi() {
    cautaAcum = true;
    deseneazaActualizarea();
    try {
      const { text, sources } = await intreaba(promptStiriNoi(), { webSearch: true, cache: { gcTime: 1_800_000 } });
      const noi = stiriDinRaspuns(text, sources ?? []).filter((s) => !flux.stiri.some((x) => x.url === s.url));
      flux.stiri = [...noi, ...flux.stiri];
      anunta(noi.length ? `Claude a găsit ${noi.length === 1 ? 'o știre nouă' : `${noi.length} știri noi`}.` : 'Claude n-a găsit articole noi cu sursă verificabilă.');
    } catch (e) {
      anunta(e.cod ? e.message : 'Răspunsul lui Claude nu s-a putut citi. Încearcă din nou.');
    }
    cautaAcum = null;
    deseneaza();
  }

  let antet;
  let antetPentru;

  function antetStire(stire) {
    const alte = (stire.altele ?? []).flatMap((a, i, toate) => [i === toate.length - 1 ? ' și în ' : ', ', linkExtern(a.url, a.sursa)]);
    return h('div', {},
      h('h2', {}, 'Ce faci cu știrea asta?'),
      h('p', { class: 'sursa' }, 'Citește articolul în ', linkExtern(stire.url, stire.sursa), alte, '.'),
      stire.extras && h('p', { class: 'extras' }, stire.extras),
      butoaneDeAles('Ce faci cu știrea', miscariPentru(stire.categorie), miscareaPentru(stire).id, (id) => {
        ciorna.miscare = id;
        tineMinte();
        arataStirea(stire.id);
      }));
  }

  function miscareaPentru(stire) {
    const miscari = miscariPentru(stire.categorie);
    return miscari.find((m) => m.id === ciorna.miscare) ?? miscari[0];
  }

  const salvare = (titlu) => ({
    nume: 'Salvează la ale mele',
    fa: (text) => salveaza(pune('prompturi', crypto.randomUUID(), { titlu, text, creat: new Date().toISOString() }), 'Salvat în Prompturi, la Ale mele.'),
  });

  function arataStirea(id, aleasaDeOm) {
    if (aleasaDeOm) {
      ciorna.stire = id;
      tineMinte();
    }
    if (!id) return;
    if (antetPentru !== id) antet = null;
    antetPentru = id;
    if (id === 'briefing') {
      const stiri = importante();
      antet ??= h('div', {}, h('h2', {}, 'Briefingul zilei'),
        h('p', { class: 'sursa' }, `${stiri.length} titluri, întâi cele despre care scriu mai multe publicații.`));
      panou.arata({ cheie: 'briefing', antet, text: promptBriefing(stiri), salvare: null });
      return;
    }
    const stire = flux.stiri.find((s) => s.id === id);
    const miscare = miscareaPentru(stire);
    antet ??= antetStire(stire);
    panou.arata({
      cheie: `stire:${id}:${miscare.id}`, antet, stire, text: promptDinStire(stire, miscare),
      salvare: salvare(`${miscare.nume}: ${titluDin(stire.titlu)}`),
    });
  }

  deseneaza();
  return {
    actualizeaza() { deseneazaActualizarea(); panou.actualizeaza(); },
    aseaza: lista.aseaza,
    stiriNoi: deseneaza,
  };
}
