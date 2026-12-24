import { ciorna, tineMinte } from './ciorna.js';
import { claude } from './claude.js';
import { anunta, copiaza, h, icoana, linkExtern, salveaza } from './dom.js';
import { INTREBARI, construieste, contextProfil, cuProfil, curataRaspuns, linkuriAI, promptDeRescriere, titluDin, verifica } from './logica.js';
import { creeazaPanou } from './panou.js';
import { pune, stocare } from './stocare.js';

export function vedereAtelier(vedere) {
  const panou = creeazaPanou();
  const scor = h('p', { class: 'sursa' });
  const antet = h('div', {}, h('h2', {}, 'Promptul tău'), scor);

  const intrebari = INTREBARI.map(({ id, eticheta, exemplu }) => {
    const camp = h('textarea', {
      id: `atelier-${id}`, rows: id === 'scop' ? 3 : 1, placeholder: exemplu, 'aria-describedby': `sfat-${id}`, value: ciorna.atelier[id] ?? '',
      oninput: (e) => { ciorna.atelier[id] = e.target.value; tineMinte(); actualizeaza(); },
    });
    const sfat = h('p', { class: 'sfat', id: `sfat-${id}` });
    const element = h('div', { class: `intrebare ${id}` }, h('label', { for: camp.id }, eticheta), camp, sfat);
    return { id, camp, sfat, element };
  });

  vedere.append(
    h('div', { class: 'stanga' },
      h('div', { class: 'cap' },
        h('h1', {}, 'Construiește un prompt'),
        h('p', { class: 'actualizat' }, 'Scrie ce vrei sau lipește un prompt pe care îl ai deja. Restul întrebărilor completează ce lipsește.')),
      h('div', { class: 'intrebari' }, intrebari.map((i) => i.element),
        h('div', { class: 'marunte' }, h('button', { type: 'button', onclick: goleste }, 'Golește tot')))),
    panou.element);

  function schimbaRaspunsurile(noi, mesaj) {
    const inainte = { ...ciorna.atelier };
    const redeschide = panou.inchideConversatia();
    const aplica = (r) => {
      ciorna.atelier = r;
      for (const i of intrebari) i.camp.value = r[i.id] ?? '';
      tineMinte();
      actualizeaza();
    };
    aplica(noi);
    anunta(mesaj, { nume: 'Anulează', fa: () => { aplica(inainte); redeschide(); } });
  }

  function goleste() {
    schimbaRaspunsurile({}, 'Atelierul e gol.');
  }

  function rescrie() {
    const brut = construieste(ciorna.atelier);
    panou.porneste({
      cerere: promptDeRescriere(contextProfil(stocare.profil.eu) ? brut : cuProfil(brut, {})),
      titlu: 'Varianta rescrisă',
      simplu: true,
      laFinal: (text) => h('button', {
        type: 'button', class: 'plin', onclick: () => schimbaRaspunsurile({ scop: curataRaspuns(text) }, 'Varianta nouă e în atelier.'),
      }, 'Folosește varianta asta'),
    });
  }

  /** Pe site, unde Claude nu rulează în pagină, cererea de rescriere se deschide în contul omului. */
  function rescriereInAfara(text) {
    const cerere = promptDeRescriere(text);
    return h('div', { class: 'deschide' }, h('span', {}, 'Cere să fie rescris mai bine în'),
      linkuriAI(cerere).slice(0, 2).map(({ nume, url }) => {
        const link = linkExtern(url, nume);
        link.addEventListener('click', () => copiaza(cerere, `Cererea de rescriere e copiată. Dacă nu apare singură în ${nume}, lipește-o.`));
        return link;
      }));
  }

  function actualizeaza() {
    const text = construieste(ciorna.atelier);
    const puncte = verifica(cuProfil(text, stocare.profil.eu), ciorna.atelier);
    const bifate = puncte.filter((p) => p.ok).length;
    for (const { id, sfat, element } of intrebari) {
      const punct = puncte.find((p) => p.id === id);
      element.classList.toggle('acoperit', Boolean(text) && punct.ok);
      sfat.replaceChildren(...(text && punct.ok ? [icoana('bifa'), punct.nume] : [punct.sfat]));
    }
    const urmator = puncte.find((p) => !p.ok);
    scor.textContent = text ? `${bifate} din ${puncte.length} puncte bifate.${urmator ? ` ${urmator.sfat}` : ' Are tot ce-i trebuie.'}` : '';
    panou.arata({
      cheie: 'atelier', antet, text, faraEditare: true,
      gol: 'Promptul se construiește aici, pe măsură ce răspunzi.',
      salvare: {
        nume: 'Salvează la ale mele',
        fa: (t) => salveaza(pune('prompturi', crypto.randomUUID(), { titlu: titluDin(ciorna.atelier.scop), text: t, creat: new Date().toISOString() }), 'Salvat în Prompturi, la Ale mele.'),
      },
      extra: (gata) => (claude.disponibil
        ? h('div', { class: 'butoane' }, h('button', { type: 'button', onclick: rescrie }, 'Îmbunătățește cu Claude'))
        : rescriereInAfara(gata)),
    });
  }

  actualizeaza();
  return { actualizeaza };
}
