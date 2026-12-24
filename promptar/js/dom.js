// Elementele paginii se fac fără innerHTML: tot ce vine din fluxuri, de la utilizator sau de la AI intră ca text.

/** h('a', { href, onclick }, 'text', altNod). Valorile false, null și undefined se sar. */
export function h(nume, atribute = {}, ...copii) {
  const el = document.createElement(nume);
  for (const [cheie, valoare] of Object.entries(atribute)) {
    if (valoare === undefined || valoare === null || valoare === false) continue;
    if (cheie.startsWith('on')) el.addEventListener(cheie.slice(2), valoare);
    else if (cheie === 'value') el.value = valoare;
    else el.setAttribute(cheie, valoare === true ? '' : valoare);
  }
  el.append(...noduri(copii));
  return el;
}

export const noduri = (copii) => copii.flat(Infinity).filter((c) => c !== undefined && c !== null && c !== false);

/** Un desen din <symbol>-urile din index.html. */
export function icoana(nume) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${nume}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

export function linkExtern(url, ...copii) {
  return h('a', { href: /^https?:\/\//.test(url) ? url : null, target: '_blank', rel: 'noopener' }, ...copii);
}

/** Butoane din care unul e ales. Își schimbă singure starea, ca focusul să rămână pe loc. */
export function butoaneDeAles(numeGrup, optiuni, ales, laAlegere) {
  const butoane = optiuni.map(({ id, nume }) =>
    h('button', {
      type: 'button',
      'aria-pressed': String(id === ales),
      onclick: () => {
        butoane.forEach((b, i) => b.setAttribute('aria-pressed', String(optiuni[i].id === id)));
        laAlegere(id);
      },
    }, nume));
  return h('div', { class: 'optiuni', role: 'group', 'aria-label': numeGrup }, butoane);
}

let ascunde;

/** Mesajul scurt de jos. Cu `actiune`, primește și un buton, de exemplu „Anulează”. */
export function anunta(text, actiune) {
  const toast = document.getElementById('toast');
  clearTimeout(ascunde);
  const inchide = () => toast.replaceChildren();
  toast.replaceChildren(h('div', {}, h('span', {}, text),
    actiune && h('button', { type: 'button', onclick: () => { inchide(); actiune.fa(); } }, actiune.nume)));
  ascunde = setTimeout(inchide, actiune ? 8000 : 5000);
}

export async function copiaza(text, mesaj) {
  try {
    await navigator.clipboard.writeText(text);
    anunta(mesaj);
  } catch {
    anunta('Browserul nu m-a lăsat să copiez. Selectează textul și copiază-l de mână.');
  }
}

/** Rulează o salvare și spune cinstit dacă n-a mers. */
export async function salveaza(promisiune, mesaj, actiune) {
  try {
    await promisiune;
    if (mesaj) anunta(mesaj, actiune);
    return true;
  } catch {
    anunta('Nu am putut salva. Verifică internetul și încearcă din nou.');
    return false;
  }
}
