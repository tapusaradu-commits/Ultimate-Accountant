import { ciorna, tineMinte } from './ciorna.js';
import { anunta, copiaza, h, salveaza } from './dom.js';
import { CAMPURI_PROFIL, citesteExport, contextProfil } from './logica.js';
import { pune, stocare } from './stocare.js';

export function vedereProfil(vedere) {
  const exemplu = h('p', { class: 'prompt' });
  const stare = h('p', { class: 'stare', role: 'status' });
  const unde = h('p', {});
  const valori = () => ciorna.profil ?? stocare.profil.eu ?? {};

  const campuri = CAMPURI_PROFIL.map(({ id, eticheta, exemplu: text }) => {
    const camp = h('textarea', {
      id: `profil-${id}`, rows: 1, placeholder: text,
      oninput: () => {
        ciorna.profil = Object.fromEntries(campuri.map((c) => [c.id, c.camp.value]));
        tineMinte();
        arataExemplul();
      },
    });
    return { id, camp, element: h('div', { class: 'intrebare' }, h('label', { for: camp.id }, eticheta), camp) };
  });
  const buton = h('button', { type: 'button', class: 'plin', onclick: salveazaProfilul }, 'Salvează profilul');
  const adus = h('textarea', { id: 'date-aduse', rows: 2, placeholder: '{"profil": …' });

  vedere.append(
    h('div', { class: 'stanga' },
      h('div', { class: 'cap' },
        h('h1', {}, 'Ce știu prompturile despre tine'),
        h('p', { class: 'actualizat' }, 'Răspunzi o dată, iar fiecare prompt pornește de la situația ta.')),
      h('div', { class: 'intrebari' }, campuri.map((c) => c.element), h('div', { class: 'butoane' }, buton), stare),
      h('div', { class: 'date' },
        h('h2', {}, 'Datele tale'),
        unde,
        h('div', { class: 'butoane' }, h('button', { type: 'button', onclick: copiazaDatele }, 'Copiază datele mele')),
        h('details', {},
          h('summary', {}, 'Adu datele de pe alt dispozitiv'),
          h('label', { for: adus.id }, 'Lipește aici ce ai copiat acolo'),
          adus,
          h('div', { class: 'butoane' }, h('button', { type: 'button', onclick: aduDatele }, 'Adu datele'))))),
    h('section', { class: 'panou', 'aria-label': 'Cum intră profilul în prompturi', tabindex: -1 },
      h('div', { class: 'antet' }, h('h2', {}, 'Așa intră în prompturi')), exemplu));

  function arataExemplul() {
    const text = contextProfil(valori());
    exemplu.textContent = text || 'Încă nimic. Fără profil, un prompt întreabă întâi cu ce te ocupi. Cu profil, trece direct la treabă.';
    stare.textContent = stocare.eroare || (!stocare.gata ? 'Se încarcă profilul…' : ciorna.profil ? 'Ai modificări nesalvate.' : '');
  }

  function actualizeaza() {
    for (const { id, camp } of campuri) {
      if (camp !== document.activeElement) camp.value = valori()[id] ?? '';
      camp.disabled = !stocare.gata;
    }
    buton.disabled = !stocare.gata;
    unde.textContent = stocare.inCont
      ? 'Profilul, favoritele și prompturile tale sunt în contul tău Claude. Le vezi numai tu, pe orice dispozitiv.'
      : 'Profilul, favoritele și prompturile tale stau numai în browserul ăsta, nu ajung pe niciun server. Dacă ștergi datele browserului, dispar: păstrează o copie.';
    arataExemplul();
  }

  async function salveazaProfilul() {
    const profil = Object.fromEntries(Object.entries(valori()).map(([id, v]) => [id, v.trim()]));
    buton.disabled = true;
    if (await salveaza(pune('profil', 'eu', profil), 'Profil salvat. Intră singur în fiecare prompt.')) {
      ciorna.profil = null;
      tineMinte();
    }
    actualizeaza();
  }

  function copiazaDatele() {
    copiaza(JSON.stringify({
      profil: stocare.profil.eu ?? {},
      favorite: Object.keys(stocare.favorite),
      prompturi: Object.values(stocare.prompturi).map(({ titlu, text }) => ({ titlu, text })),
    }), 'Datele sunt copiate. Lipește-le pe celălalt dispozitiv, tot la Profil.');
  }

  async function aduDatele() {
    let date;
    try {
      date = citesteExport(adus.value);
    } catch {
      anunta('Textul lipit nu conține date Promptar. Copiază-l din nou, întreg.');
      return;
    }
    const creat = new Date().toISOString();
    const existente = new Set(Object.values(stocare.prompturi).map((p) => p.text));
    const noi = date.prompturi.filter((p) => !existente.has(p.text));
    const mers = await salveaza((async () => {
      if (Object.keys(date.profil).length) await pune('profil', 'eu', { ...stocare.profil.eu, ...date.profil });
      for (const id of date.favorite) await pune('favorite', id, { creat });
      for (const p of noi) await pune('prompturi', crypto.randomUUID(), { ...p, creat });
    })(), `Gata: profilul, ${date.favorite.length} favorite și ${noi.length} prompturi noi.`);
    if (!mers) return;
    adus.value = '';
    ciorna.profil = null;
    tineMinte();
    actualizeaza();
  }

  actualizeaza();
  return { actualizeaza };
}
