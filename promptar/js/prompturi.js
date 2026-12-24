import { CATEGORII, PROMPTURI } from '../date/prompturi.js';
import { alePanoului, ciorna, tineMinte } from './ciorna.js';
import { butoaneDeAles, h, icoana, salveaza } from './dom.js';
import { creeazaLista } from './lista.js';
import { normalizeaza } from './logica.js';
import { creeazaPanou } from './panou.js';
import { pune, sterge, stocare } from './stocare.js';

const FILTRE = [{ id: 'toate', nume: 'Toate' }, { id: 'favorite', nume: 'Favorite' }, { id: 'mele', nume: 'Ale mele' }, ...CATEGORII];

const GOL = {
  favorite: 'Apasă steaua de lângă un prompt și îl găsești aici.',
  mele: 'Aici stau prompturile salvate de tine: din Atelier, dintr-o știre sau o variantă schimbată din bibliotecă.',
};

function aleMele() {
  return Object.entries(stocare.prompturi)
    .map(([id, p]) => ({ ...p, id: `meu-${id}`, idSalvat: id, descriere: p.text.replace(/\s+/g, ' ').slice(0, 90) }))
    .sort((a, b) => (b.creat ?? '').localeCompare(a.creat ?? ''));
}

export function vederePrompturi(vedere) {
  const filtru = ciorna.prompturi;
  const panou = creeazaPanou();
  const lista = creeazaLista(vedere, panou, arataPromptul);
  let toate = [];
  let ales = null;
  let antet;

  const cauta = h('input', {
    type: 'search', id: 'cauta-prompturi', placeholder: 'Caută în prompturi', 'aria-label': 'Caută în prompturi', value: filtru.cauta,
    oninput: (e) => { filtru.cauta = e.target.value; tineMinte(); deseneaza(); },
  });
  vedere.append(h('div', { class: 'stanga' },
    h('div', { class: 'cap' },
      h('h1', {}, `${PROMPTURI.length} de prompturi gata de completat`),
      h('div', { class: 'filtre' },
        butoaneDeAles('Categoria', FILTRE, filtru.categorie, (id) => { filtru.categorie = id; tineMinte(); deseneaza(); }),
        cauta)),
    lista.element));
  // Pe telefon filtrele stau pe un rând care se derulează: cel ales trebuie să se vadă.
  vedere.querySelector('.optiuni [aria-pressed="true"]').scrollIntoView({ block: 'nearest', inline: 'center' });

  function grupuri() {
    const mele = aleMele();
    toate = [...mele, ...PROMPTURI];
    const cuvinte = normalizeaza(filtru.cauta).split(/\s+/).filter(Boolean);
    const sePotriveste = (p) => {
      const text = normalizeaza(`${p.titlu} ${p.descriere} ${p.text}`);
      return cuvinte.every((c) => text.includes(c));
    };
    const alese = {
      toate,
      favorite: toate.filter((p) => stocare.favorite[p.id]),
      mele,
    }[filtru.categorie] ?? PROMPTURI.filter((p) => p.categorie === filtru.categorie);
    const gasite = alese.filter(sePotriveste);
    if (filtru.categorie !== 'toate' || cuvinte.length) {
      return [{ titlu: `${gasite.length} ${gasite.length === 1 ? 'prompt' : gasite.length < 20 ? 'prompturi' : 'de prompturi'}`, prompturi: gasite }];
    }
    return [{ titlu: 'Ale mele', prompturi: mele }, ...CATEGORII.map((c) => ({ titlu: c.nume, prompturi: gasite.filter((p) => p.categorie === c.id) }))];
  }

  const semnatura = (g) => JSON.stringify(g.flatMap((x) => x.prompturi.map((p) => [p.id, p.titlu, p.descriere])));
  let desenat;

  function deseneaza() {
    const g = grupuri();
    desenat = semnatura(g);
    lista.deseneaza(g.map(({ titlu, prompturi }) => ({ titlu, elemente: prompturi.map((p) => ({ id: p.id, rand: rand(p) })) })), ciorna.prompt);
    if (!lista.randuri.size) {
      lista.element.replaceChildren(h('p', { class: 'gol' }, filtru.cauta ? 'Niciun prompt pentru căutarea asta.' : GOL[filtru.categorie],
        filtru.cauta || filtru.categorie !== 'mele' ? null : [' ', h('a', { href: '#atelier' }, 'Construiește unul în Atelier'), '.']));
    }
  }

  function rand(p) {
    const stea = h('button', {
      type: 'button', class: 'stea', 'aria-label': `Favorit: ${p.titlu}`, 'aria-pressed': String(Boolean(stocare.favorite[p.id])),
      onclick: () => salveaza(stocare.favorite[p.id] ? sterge('favorite', p.id) : pune('favorite', p.id, { creat: new Date().toISOString() })),
    }, icoana('stea'));
    return h('li', { 'data-id': p.id }, h('div', { class: 'rand cu-stea' },
      h('div', {}, h('h3', {}, h('button', { type: 'button' }, p.titlu)), h('p', { class: 'meta' }, p.descriere)), stea));
  }

  function arataPromptul(id, alesDeOm) {
    if (alesDeOm) {
      ciorna.prompt = id;
      tineMinte();
    }
    if (!id) {
      ales = null;
      return;
    }
    const p = toate.find((x) => x.id === id);
    if (ales !== id) antet = p.idSalvat ? antetPropriu(p) : h('div', { class: 'lat' }, h('h2', {}, p.titlu), h('p', { class: 'sursa' }, p.descriere));
    ales = id;
    panou.arata({
      cheie: `prompt:${id}`, antet, text: p.text, exemple: p.exemple,
      salvare: p.idSalvat
        ? { nume: 'Salvează modificarea', numaiEditat: true, fa: (text) => salveazaPropriu(p, { text }) }
        : { nume: 'Salvează varianta mea', numaiEditat: true, fa: (text) => salveaza(pune('prompturi', crypto.randomUUID(), { titlu: p.titlu, text, creat: new Date().toISOString() }), 'Salvat la Ale mele.') },
    });
  }

  function antetPropriu(p) {
    return h('div', {},
      h('label', { class: 'mic', for: 'titlu-prompt' }, 'Titlul'),
      h('input', { id: 'titlu-prompt', class: 'titlu', value: p.titlu, onchange: (e) => salveazaPropriu(p, { titlu: e.target.value.trim() || p.titlu }) }),
      h('div', { class: 'marunte' }, h('button', { type: 'button', onclick: () => stergePropriu(p) }, 'Șterge promptul')));
  }

  async function salveazaPropriu(p, schimbari) {
    const { titlu, text, creat } = { ...stocare.prompturi[p.idSalvat], ...schimbari };
    const mers = await salveaza(pune('prompturi', p.idSalvat, { titlu, text, creat }), 'Salvat.');
    if (mers && schimbari.text) {
      alePanoului(`prompt:${p.id}`).editat = null;
      tineMinte();
      actualizeaza();
    }
  }

  function stergePropriu(p) {
    const copie = stocare.prompturi[p.idSalvat];
    salveaza(sterge('prompturi', p.idSalvat), 'Promptul e șters.', {
      nume: 'Anulează', fa: () => salveaza(pune('prompturi', p.idSalvat, copie), 'Promptul e la loc.'),
    });
  }

  function actualizeaza() {
    if (semnatura(grupuri()) !== desenat) deseneaza();
    else if (lista.randuri.has(ales)) arataPromptul(ales);
    for (const [id, r] of lista.randuri) r.querySelector('.stea').setAttribute('aria-pressed', String(Boolean(stocare.favorite[id])));
  }

  deseneaza();
  return { actualizeaza, aseaza: lista.aseaza };
}
