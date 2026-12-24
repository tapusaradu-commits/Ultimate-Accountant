import { vedereAtelier } from './atelier.js';
import { incarcaCiorna } from './ciorna.js';
import { pornesteClaude } from './claude.js';
import { ECRAN_LAT } from './lista.js';
import { vedereProfil } from './profil.js';
import { vederePrompturi } from './prompturi.js';
import { incarcaStirile, vedereStiri } from './stiri.js';
import { pornesteStocarea } from './stocare.js';

const VEDERI = { stiri: vedereStiri, prompturi: vederePrompturi, atelier: vedereAtelier, profil: vedereProfil };
const REIMPROSPATARE = 15 * 60_000;

const gazda = document.getElementById('vedere');
let vedere;

function deschide() {
  const cerut = location.hash.slice(1);
  const nume = Object.hasOwn(VEDERI, cerut) ? cerut : 'stiri';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === `#${nume}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  gazda.replaceChildren();
  vedere = VEDERI[nume](gazda);
}

function porneste(dinReincarcare) {
  incarcaCiorna(dinReincarcare);
  const actualizeaza = () => vedere?.actualizeaza();
  pornesteStocarea(actualizeaza);
  deschide();
  pornesteClaude(actualizeaza);

  let incarcatLa = 0;
  const adu = async () => {
    incarcatLa = Date.now();
    if (await incarcaStirile()) vedere.stiriNoi?.();
  };
  adu();

  addEventListener('hashchange', () => {
    deschide();
    scrollTo(0, 0);
    const titlu = gazda.querySelector('h1');
    titlu.tabIndex = -1;
    titlu.focus({ preventScroll: true });
  });
  document.getElementById('sari').addEventListener('click', () => gazda.querySelector('.panou').focus());
  ECRAN_LAT.addEventListener('change', () => vedere.aseaza?.());
  // Aplicația pusă pe ecranul telefonului rămâne deschisă zile întregi: la revenire aducem știrile noi.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - incarcatLa > REIMPROSPATARE) adu();
  });
}

const reincarcare = window.claude?.hot;
if (reincarcare?.ready) reincarcare.ready(porneste);
else porneste(reincarcare?.data);
