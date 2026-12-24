// Lista din stânga și locul panoului. Pe ecran lat, panoul stă alături și mereu e ceva ales. Pe telefon
// se deschide sub elementul apăsat, iar a doua apăsare îl închide, ca titlurile să rămână aproape.
import { h } from './dom.js';

export const ECRAN_LAT = matchMedia('(min-width: 700px)');

/** `laAlegere(id, deOm)`: id-ul e null când nu e nimic deschis; `deOm` spune dacă a apăsat cineva. */
export function creeazaLista(vedere, panou, laAlegere) {
  const element = h('div');
  const randuri = new Map();
  let ales = null;

  function alege(id, deOm = false) {
    const lat = ECRAN_LAT.matches;
    if (randuri.has(id)) ales = id;
    else ales = lat ? (randuri.keys().next().value ?? null) : null;

    for (const [cheie, rand] of randuri) {
      const buton = rand.querySelector('button');
      rand.classList.toggle('ales', cheie === ales);
      buton.setAttribute(lat ? 'aria-current' : 'aria-expanded', String(cheie === ales));
      buton.removeAttribute(lat ? 'aria-expanded' : 'aria-current');
    }
    const gazda = lat ? vedere : randuri.get(ales);
    if (gazda && panou.element.parentNode !== gazda) gazda.append(panou.element);
    panou.element.hidden = !ales;
    laAlegere(ales, deOm);
  }

  function apasa(id) {
    if (ECRAN_LAT.matches) return alege(id, true);
    const inchide = id === ales;
    alege(inchide ? null : id, true);
    // Panoul deschis mai sus a dispărut, deci rândul apăsat ar fugi de sub deget.
    if (!inchide) randuri.get(id).scrollIntoView();
    return undefined;
  }

  /** `grupuri`: [{ titlu?, elemente: [{ id, rand }] }], unde `rand` e un <li> al cărui prim buton îl alege. */
  function deseneaza(grupuri, preferat) {
    randuri.clear();
    for (const { id, rand } of grupuri.flatMap((g) => g.elemente)) {
      randuri.set(id, rand);
      rand.querySelector('button').addEventListener('click', () => apasa(id));
    }
    element.replaceChildren(...grupuri.filter((g) => g.elemente.length).flatMap(({ titlu, elemente }) => [
      ...(titlu ? [h('h2', { class: 'grup' }, titlu)] : []),
      h('ul', { class: 'lista-randuri' }, elemente.map((e) => e.rand)),
    ]));
    alege(preferat);
  }

  return { element, deseneaza, randuri, apasa, aseaza: () => alege(ales) };
}
