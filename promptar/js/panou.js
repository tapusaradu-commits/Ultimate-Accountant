// Panoul cu promptul: câmpurile de completat, textul, copierea, deschiderea în alte aplicații și, în
// versiunea din Claude, conversația care pornește de la el.
import { alePanoului, tineMinte } from './ciorna.js';
import { claude, intreaba } from './claude.js';
import { anunta, copiaza, h, linkExtern, noduri } from './dom.js';
import {
  bucati, campuri, completeaza, contextProfil, cuFapte, cuProfil, eticheta, foloseteProfilul, linkuriAI, pentruEditare,
  promptFapte,
} from './logica.js';
import { blocuri, inRand } from './marcaj.js';
import { stocare } from './stocare.js';

// Conversațiile stau pe cheia promptului, ca să nu se piardă când alegi altceva.
const conversatii = new Map();
let numar = 0;

const FAZE = { cauta: 'Claude caută faptele pe web…', gandeste: 'Claude se gândește…' };

function randInline(text) {
  return inRand(text).map((b) => {
    if (b.fel === 'tare') return h('strong', {}, b.text);
    if (b.fel === 'inclinat') return h('em', {}, b.text);
    if (b.fel === 'cod') return h('code', {}, b.text);
    if (b.fel === 'link') return linkExtern(b.url, b.text);
    return b.text;
  });
}

function nodMarcaj(bloc) {
  switch (bloc.tip) {
    case 'titlu': return h('h4', {}, randInline(bloc.text));
    case 'cod': return h('pre', { tabindex: 0 }, bloc.text);
    case 'citat': return h('blockquote', {}, randInline(bloc.text));
    case 'lista':
      return h(bloc.ordonata ? 'ol' : 'ul', { start: bloc.ordonata && bloc.start > 1 ? bloc.start : null },
        bloc.elemente.map((e) => h('li', { class: e.nivel ? 'sub' : null }, randInline(e.text))));
    case 'tabel':
      return h('div', { class: 'tabel', tabindex: 0, role: 'group', 'aria-label': 'Tabel' }, h('table', {},
        h('thead', {}, h('tr', {}, bloc.antet.map((c) => h('th', {}, randInline(c))))),
        h('tbody', {}, bloc.randuri.map((r) => h('tr', {}, r.map((c) => h('td', {}, randInline(c))))))));
    default: return h('p', {}, randInline(bloc.text));
  }
}

/**
 * arata({
 *   cheie       ce prompt e: de ea țin valorile completate, textul editat și conversația
 *   antet       nodul de deasupra (titlul și alegerile)
 *   text        promptul, cu {{câmpuri}} și {{profil}}; gol dacă nu e încă nimic de arătat
 *   exemple     { câmp: textul gri }
 *   stire       știrea din care vine, ca Claude să poată căuta faptele
 *   salvare     { nume, fa(text), numaiEditat } sau nimic
 *   faraEditare textul se schimbă din altă parte (în Atelier, din întrebări)
 *   extra       (prompt) => alte noduri lângă butoane
 *   gol         ce scrie când nu există prompt
 * })
 */
export function creeazaPanou() {
  const antet = h('div', { class: 'antet' });
  const formular = h('div', { class: 'campuri' });
  const actiuni = h('div', { class: 'actiuni' });
  const replici = h('div', { class: 'replici' });
  const stare = h('p', { class: 'stare', role: 'status' });
  const subsol = h('div', { class: 'subsol-foaie' });
  const foaie = h('section', { class: 'foaie', 'aria-label': 'Conversația cu Claude', tabindex: -1, hidden: true }, replici, stare, subsol);
  const corp = h('div', { class: 'corp' });
  const element = h('section', { class: 'panou', 'aria-label': 'Promptul', tabindex: -1 }, antet, formular, actiuni, foaie, corp);
  let d;
  let editeaza = false;
  let conversatiaDesenata = '';

  const ale = () => alePanoului(d.cheie);
  const brut = () => ale().editat ?? d.text;
  const cuContext = () => cuProfil(brut(), stocare.profil.eu);
  const prompt = () => completeaza(cuContext(), ale().valori);
  const campuriGoale = () => campuri(cuContext()).filter((c) => !ale().valori[c]?.trim());

  function arata(descriere) {
    if (d?.cheie !== descriere.cheie) {
      editeaza = false;
      element.scrollTop = 0;
    }
    d = descriere;
    if (antet.firstChild !== d.antet) antet.replaceChildren(d.antet);
    actualizeaza();
  }

  /** Redesenează ce depinde de profil, de Claude sau de text, fără să atingă un câmp în care se scrie. */
  function actualizeaza() {
    if (!d) return;
    if (!formular.contains(document.activeElement)) deseneazaCampuri();
    if (!editeaza) deseneazaCorp();
    deseneazaActiuni();
    deseneazaConversatia();
  }

  function deseneazaCampuri() {
    const { valori } = ale();
    formular.replaceChildren(...campuri(cuContext()).map((nume, i) => {
      const id = `camp-${i}`;
      return h('div', {},
        h('label', { for: id }, eticheta(nume)),
        h('textarea', {
          id, rows: 2, placeholder: d.exemple?.[nume], value: valori[nume] ?? '',
          oninput: (e) => { valori[nume] = e.target.value; tineMinte(); deseneazaCorp(); deseneazaActiuni(); },
        }));
    }));
  }

  function deseneazaCorp() {
    const a = ale();
    if (!brut()) return corp.replaceChildren(h('p', { class: 'gol' }, d.gol));
    if (editeaza) {
      const camp = h('textarea', {
        id: 'prompt-editat', rows: 14, 'aria-label': 'Textul promptului', value: pentruEditare(cuContext(), a.valori),
        oninput: (e) => { a.editat = e.target.value; tineMinte(); deseneazaActiuni(); },
      });
      corp.replaceChildren(camp, h('div', { class: 'marunte' },
        h('button', { type: 'button', onclick: () => { editeaza = false; actualizeaza(); } }, 'Gata')));
      camp.focus();
      return undefined;
    }
    const { salvare } = d;
    return corp.replaceChildren(...noduri([
      h('p', { class: 'prompt' }, bucati(cuContext(), a.valori).map((b) =>
        (b.camp ? h('mark', { class: b.completat ? null : 'lipsa' }, b.text) : b.text))),
      h('div', { class: 'marunte' },
        !d.faraEditare && h('button', { type: 'button', onclick: () => { editeaza = true; deseneazaCorp(); } }, 'Editează textul'),
        a.editat !== null && h('button', { type: 'button', onclick: () => { a.editat = null; tineMinte(); actualizeaza(); } }, 'Revino la original'),
        salvare && (!salvare.numaiEditat || a.editat !== null) &&
          h('button', { type: 'button', onclick: () => salvare.fa(brut()) }, salvare.nume)),
      foloseteProfilul(brut()) && stocare.gata && !contextProfil(stocare.profil.eu) &&
        h('p', { class: 'nota' }, h('a', { href: '#profil' }, 'Completează-ți profilul'), ' și fiecare prompt știe din start cine ești și ce vinzi.'),
    ]));
  }

  function deseneazaActiuni() {
    if (!brut()) return actiuni.replaceChildren();
    const text = prompt();
    const goale = campuriGoale().length;
    const completare = goale ? ` Ai lăsat ${goale === 1 ? 'un câmp gol' : `${goale} câmpuri goale`}, între paranteze drepte.` : '';
    return actiuni.replaceChildren(...noduri([
      h('div', { class: 'butoane' },
        claude.disponibil && h('button', { type: 'button', class: 'plin', onclick: ruleazaPromptul }, 'Rulează cu Claude'),
        h('button', { type: 'button', class: claude.disponibil ? null : 'plin', onclick: () => copiaza(text, `Promptul e copiat.${completare}`) }, 'Copiază promptul')),
      h('div', { class: 'deschide' },
        h('span', {}, 'Copiază și deschide în'),
        linkuriAI(text).map(({ nume, url }) => {
          const link = linkExtern(url, nume);
          link.addEventListener('click', () => copiaza(text, `Promptul e copiat.${completare} Dacă nu apare singur în ${nume}, lipește-l.`));
          return link;
        })),
      d.extra?.(text),
    ]));
  }

  // ---------- conversația cu Claude ----------

  function ruleazaPromptul() {
    const [gol] = campuriGoale();
    if (gol === undefined) return porneste({ cerere: prompt(), titlu: 'Răspunsul lui Claude' });
    formular.querySelectorAll('textarea')[campuri(cuContext()).indexOf(gol)]?.focus();
    return anunta(`Completează întâi „${eticheta(gol)}”.`);
  }

  /** `simplu`: răspunsul e un prompt, deci se arată exact cum a venit. `laFinal(text)`: un buton în plus. */
  function porneste({ cerere, titlu, simplu = false, laFinal }) {
    conversatii.get(d.cheie)?.control.abort();
    const c = {
      nr: ++numar, cheie: d.cheie, titlu, simplu, laFinal, replici: [{ role: 'user', content: cerere }], surse: [], ciorna: '',
      deCautat: !simplu && claude.cauta ? d.stire : null,
    };
    conversatii.set(d.cheie, c);
    raspunde(c);
    foaie.scrollIntoView({ block: 'nearest' });
  }

  /** Cere răspunsul la ultima replică. La știri, prima dată caută faptele, fără datele omului în căutare. */
  async function raspunde(c) {
    c.control = new AbortController();
    const { signal } = c.control;
    const treci = (faza, text = '', mesaj = '') => {
      Object.assign(c, { faza, text, mesaj });
      if (d.cheie === c.cheie) deseneazaConversatia();
    };
    try {
      if (c.deCautat) {
        treci('cauta');
        const fapte = await intreaba(promptFapte(c.deCautat), { webSearch: true, signal });
        c.replici[0].content = cuFapte(c.replici[0].content, fapte.text);
        c.surse = fapte.sources ?? [];
        c.deCautat = null;
      }
      treci('gandeste');
      const { text, truncated } = await intreaba(c.replici, { signal, cache: false, onText: (u) => treci('scrie', u.text) });
      treci('gata', text, truncated ? 'Răspunsul s-a oprit la limita de lungime. Cere-i să continue.' : '');
    } catch (e) {
      treci('gata', c.faza === 'scrie' ? e.text || c.text : '', e.cod === 'cancelled' ? 'Oprit.' : e.message);
    }
  }

  function deseneazaConversatia() {
    const c = conversatii.get(d.cheie);
    const continut = (text) => (c.simplu ? [h('p', { class: 'prompt' }, text)] : blocuri(text).map(nodMarcaj));
    // Se redesenează numai la schimbări, ca să nu dispară ce tastezi în câmpul de răspuns.
    const acum = c ? [c.nr, c.faza, c.replici.length, claude.disponibil].join() : '';
    if (acum === conversatiaDesenata) {
      if (c?.faza === 'scrie') replici.lastChild.replaceChildren(...continut(c.text));
      return;
    }
    conversatiaDesenata = acum;
    foaie.hidden = !c;
    if (!c) return;
    const lucreaza = c.faza !== 'gata';
    replici.replaceChildren(h('h3', {}, c.titlu),
      ...c.replici.slice(1).map((r) => (r.role === 'user' ? h('p', { class: 'replica' }, r.content) : h('div', { class: 'marcaj' }, continut(r.content)))),
      h('div', { class: 'marcaj' }, continut(c.text)));
    stare.textContent = FAZE[c.faza] ?? c.mesaj;
    subsol.replaceChildren(...(lucreaza ? [h('button', { type: 'button', onclick: () => c.control.abort() }, 'Oprește')] : noduri([
      c.surse.length > 0 && h('details', { class: 'surse-raspuns' }, h('summary', {}, `Surse găsite de Claude (${c.surse.length})`),
        h('ul', {}, c.surse.map((s) => h('li', {}, linkExtern(s.url, s.title || s.url))))),
      h('div', { class: 'butoane' },
        c.text && c.laFinal?.(c.text),
        c.text && h('button', { type: 'button', onclick: () => copiaza(c.text, 'Răspunsul e copiat.') }, 'Copiază răspunsul'),
        claude.disponibil && h('button', { type: 'button', onclick: () => raspunde(c) }, 'Încearcă din nou')),
      claude.disponibil && c.text && campRaspuns(c),
      c.text && h('p', { class: 'nota' }, 'Generat de AI. Verifică cifrele și faptele înainte să-l folosești.'),
    ])));
  }

  function campRaspuns(c) {
    const camp = h('textarea', {
      id: 'raspunde', rows: 2, placeholder: 'De exemplu: fă-l de două ori mai scurt', value: c.ciorna,
      oninput: (e) => { c.ciorna = e.target.value; },
      onkeydown: (e) => {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        e.preventDefault();
        trimite();
      },
    });
    function trimite() {
      const mesaj = camp.value.trim();
      if (!mesaj) return camp.focus();
      c.replici.push({ role: 'assistant', content: c.text }, { role: 'user', content: mesaj });
      c.ciorna = '';
      raspunde(c);
      return foaie.focus({ preventScroll: true });
    }
    return h('div', { class: 'raspunde' },
      h('label', { for: camp.id }, 'Răspunde-i sau cere o schimbare'), camp,
      h('button', { type: 'button', onclick: trimite }, 'Trimite'));
  }

  /** Închide conversația. Funcția întoarsă o deschide la loc. */
  function inchideConversatia() {
    const { cheie } = d;
    const c = conversatii.get(cheie);
    conversatii.delete(cheie);
    deseneazaConversatia();
    return () => { conversatii.set(cheie, c); deseneazaConversatia(); };
  }

  return { element, arata, actualizeaza, porneste, inchideConversatia };
}
