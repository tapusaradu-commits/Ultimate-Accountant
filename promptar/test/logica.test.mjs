import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MISCARI, miscariPentru } from '../date/miscari.js';
import { CATEGORII, PROMPTURI } from '../date/prompturi.js';
import {
  acumCat, bucati, campuri, celeMaiImportante, citesteExport, completeaza, construieste, contextProfil, cuFapte,
  cuProfil, curataRaspuns, faraUrmarire, filtreazaStiri, inCeZi, linkuriAI, pentruEditare, promptBriefing, promptDinStire, promptFapte,
  stiriDinRaspuns, titluDin, verifica,
} from '../js/logica.js';

const ACUM = new Date('2026-12-24T12:00:00Z');
const PROFIL = { activitate: 'Cabinet de contabilitate', ton: ' Direct ' };
const stire = (schimbari) => ({
  id: 'a1', titlu: 'BNR menține dobânda', url: 'https://a.ro/bnr', sursa: 'HotNews', categorie: 'finante', limba: 'ro',
  data: '2026-12-24T10:00:00.000Z', ...schimbari,
});

test('câmpurile se completează, cele goale rămân vizibile', () => {
  const text = 'Vând {{ce vinzi}} către {{ cui }}, adică {{ce vinzi}}.';
  assert.deepEqual(campuri(text), ['ce vinzi', 'cui']);
  assert.equal(completeaza(text, { 'ce vinzi': ' flori ' }), 'Vând flori către [Cui], adică flori.');
  assert.equal(pentruEditare(text, { 'ce vinzi': 'flori' }), 'Vând flori către {{cui}}, adică flori.');
  assert.deepEqual(bucati('{{x}}!', { x: '$& {{y}}' }), [{ text: '$& {{y}}', camp: 'x', completat: true }, { text: '!' }]);
});

test('profilul intră în prompt numai cu ce e completat', () => {
  assert.equal(contextProfil(PROFIL), 'Despre mine:\n- Cu ce mă ocup: Cabinet de contabilitate\n- Tonul meu: Direct');
  assert.equal(cuProfil('A\n\n{{profil}}\n\nB', {}), 'A\n\nB');
  assert.equal(cuProfil('A\n\n{{profil}}\n\nB', { ton: '$1 $& {{profil}}' }), 'A\n\nDespre mine:\n- Tonul meu: $1 $& {{profil}}\n\nB');
});

test('fiecare mișcare dă un prompt întreg, cu link, regulă despre surse și fără câmpuri rămase', () => {
  const s = stire({ altele: [{ sursa: 'Economedia', url: 'https://b.ro/x' }] });
  for (const m of MISCARI) {
    const p = cuProfil(promptDinStire(s, m), PROFIL);
    assert.deepEqual(campuri(p), [], m.id);
    for (const bucata of [s.titlu, s.url, 'Economedia (https://b.ro/x)', 'nu inventa detalii']) assert.ok(p.includes(bucata), `${m.id}: ${bucata}`);
    assert.equal(p.includes('Cabinet de contabilitate'), m.text.includes('{{profil}}'), m.id);
  }
  assert.ok(miscariPentru('finante').some((m) => m.id === 'scenarii'));
  assert.ok(!miscariPentru('ai').some((m) => m.id === 'scenarii'));
});

test('căutarea de fapte nu trimite nimic din profil, iar faptele înlocuiesc regula despre link', () => {
  const s = stire();
  assert.ok(!promptFapte(s).includes('Despre mine'));
  const p = cuFapte(cuProfil(promptDinStire(s, MISCARI[0]), PROFIL), 'Dobânda a rămas 6,5% (HotNews).');
  assert.ok(p.includes('Dobânda a rămas 6,5%') && p.includes('Cabinet de contabilitate'));
  assert.ok(!p.includes('Citește întâi articolul de la link'));
});

test('briefingul începe cu subiectele acoperite de mai multe surse, din toate categoriile', () => {
  const stiri = [
    stire({ id: '1', data: '2026-12-24T11:00:00.000Z' }),
    stire({ id: '2', data: '2026-12-24T09:00:00.000Z', altele: [{ sursa: 'X', url: 'https://x.ro' }] }),
    stire({ id: '3', categorie: 'ai' }),
    stire({ id: '4', categorie: 'tech', data: '2026-12-10T10:00:00.000Z' }),
  ];
  assert.deepEqual(celeMaiImportante(stiri, 3, ACUM).map((s) => s.id), ['2', '3', '1']);
  assert.deepEqual(celeMaiImportante([stiri[3]], 3, ACUM).map((s) => s.id), ['4']);
  assert.ok(promptBriefing(stiri, ACUM).startsWith('Știrile zilei, 24 decembrie 2026:\n1. „BNR'));
});

test('la același număr de surse, știrea în română trece înaintea celei în engleză', () => {
  const altele = [{ sursa: 'ZF', url: 'https://zf.ro/x' }];
  const engleza = stire({ id: 'en', limba: 'en', data: '2026-12-24T11:00:00.000Z' });
  const alese = (...stiri) => celeMaiImportante(stiri, 3, ACUM).map((s) => s.id);
  assert.deepEqual(alese(engleza, stire({ id: 'ro' })), ['ro', 'en']);
  assert.deepEqual(alese({ ...engleza, altele }, stire({ id: 'ro' })), ['en', 'ro']);
});

test('linkurile din prompt nu au parametri de urmărire', () => {
  assert.equal(faraUrmarire('https://a.ro/x?id=7&utm_source=rss&at_medium=RSS&fbclid=1'), 'https://a.ro/x?id=7');
  assert.equal(faraUrmarire('https://a.ro/x?utm_source=rss'), 'https://a.ro/x');
  const p = promptDinStire(stire({ url: 'https://a.ro/bnr?utm_medium=rss' }), MISCARI[0]);
  assert.match(p, /Link: https:\/\/a\.ro\/bnr\n/);
});

test('căutarea în știri nu ține cont de diacritice', () => {
  const stiri = [stire(), stire({ id: '2', titlu: 'OpenAI lansează', sursa: 'The Verge', limba: 'en', categorie: 'ai' })];
  assert.deepEqual(filtreazaStiri(stiri, { cauta: 'DOBANDA mentine' }).length, 1);
  assert.deepEqual(filtreazaStiri(stiri, { romana: true }).map((s) => s.id), ['a1']);
  assert.deepEqual(filtreazaStiri(stiri, { categorie: 'ai', cauta: 'verge' }).map((s) => s.id), ['2']);
});

test('timpul relativ e în română', () => {
  assert.equal(acumCat('2026-12-24T11:59:50Z', ACUM), 'chiar acum');
  assert.equal(acumCat('2026-12-24T11:40:00Z', ACUM), 'acum 20 de minute');
  assert.equal(acumCat('2026-12-24T09:00:00Z', ACUM), 'acum 3 ore');
  assert.equal(acumCat('2026-12-23T10:00:00Z', ACUM), 'ieri');
  assert.equal(inCeZi('2026-12-24T01:00:00Z', ACUM), 'azi');
  assert.equal(inCeZi('2026-12-21T12:00:00Z', ACUM), 'acum 3 zile');
});

test('biblioteca: câmpurile au exemple, prompturile trec propria verificare', () => {
  assert.equal(new Set(PROMPTURI.map((p) => p.id)).size, PROMPTURI.length);
  for (const p of PROMPTURI) {
    assert.ok(CATEGORII.some((c) => c.id === p.categorie), p.id);
    assert.deepEqual(campuri(p.text).filter((c) => c !== 'profil').sort(), Object.keys(p.exemple).sort(), p.id);
    const lipsuri = verifica(cuProfil(p.text, PROFIL)).filter((v) => !v.ok && ['scop', 'format', 'lipsuri'].includes(v.id));
    assert.deepEqual(lipsuri.map((v) => v.id), [], p.id);
    assert.ok(p.titlu.length <= 45 && p.descriere.length <= 80, p.id);
  }
  for (const c of CATEGORII) assert.equal(PROMPTURI.filter((p) => p.categorie === c.id).length, 6, c.id);
});

test('atelierul construiește promptul și știe ce lipsește', () => {
  assert.equal(construieste({ scop: '  ' }), '');
  const raspunsuri = { scop: 'Scrie un email', public: 'Patroni', format: 'scurt' };
  const p = construieste(raspunsuri);
  assert.match(p, /^Scrie un email\n\nCine citește: Patroni\n\nUn rezultat bun: scurt\n\n\{\{profil\}\}\n\nDacă îți lipsește/);
  const lipsesc = verifica(p, raspunsuri).filter((v) => !v.ok).map((v) => v.id);
  assert.deepEqual(lipsesc, ['context', 'evita', 'exemplu']);
  assert.equal(construieste({ scop: 'Scrie un email. Întreabă-mă dacă nu știi.' }).match(/ntreabă-mă/g).length, 1);
});

test('verificarea înțelege și prompturi lipite în engleză', () => {
  const ok = (p) => verifica(p).filter((v) => v.ok).map((v) => v.id);
  assert.deepEqual(ok('Write a cold email for my clients. We are a small firm. Under 90 words, avoid jargon. Ask me if unsure.'),
    ['scop', 'context', 'public', 'format', 'evita', 'lipsuri']);
  assert.deepEqual(ok('marketing'), []);
  assert.deepEqual(ok('Rezumă în trei propoziții.'), ['scop', 'format']);
  assert.deepEqual(ok('Spune-mi dacă ai idei.'), ['scop']);
});

test('răspunsul rescris se curăță de ambalaj', () => {
  assert.equal(curataRaspuns('```text\nScrie {{ceva}}\n```'), 'Scrie {{ceva}}');
  assert.equal(curataRaspuns('<prompt>\nScrie\n</prompt>\n'), 'Scrie');
  assert.equal(titluDin('Vreau o ofertă.\nApoi'), 'Vreau o ofertă');
  assert.ok(titluDin('cuvânt '.repeat(30)).length <= 60);
});

test('linkurile țin de lungime și nu se strică la text ciudat', () => {
  assert.equal(linkuriAI('Salut & bună?')[1].url, 'https://chatgpt.com/?q=Salut%20%26%20bun%C4%83%3F');
  assert.equal(linkuriAI('ă'.repeat(3000))[0].url, 'https://claude.ai/new');
  assert.doesNotThrow(() => linkuriAI('rupt \ud83d'));
});

test('din știrile găsite de Claude rămân doar cele din sursele căutării', () => {
  const raspuns = `Iată lista:\n${JSON.stringify([
    { url: 'https://www.a.ro/stire/?utm=1', titlu: 'Alt titlu', categorie: 'ai', limba: 'ro', data: '2026-12-24' },
    { url: 'https://inventat.ro/x', titlu: 'Inventat', categorie: 'ai', limba: 'ro', data: '2026-12-24' },
    { url: 'https://b.ro/veche', titlu: 'Veche', categorie: 'tech', limba: 'ro', data: '2026-11-01' },
    { url: 'https://c.ro/gresit', titlu: 'Fără dată', categorie: 'tech', limba: 'ro' },
  ])}`;
  const surse = [
    { url: 'https://a.ro/stire', title: 'Titlul paginii' }, { url: 'https://b.ro/veche', title: 'V' }, { url: 'https://c.ro/gresit', title: 'C' },
  ];
  const r = stiriDinRaspuns(raspuns, surse, ACUM);
  assert.deepEqual(r.map((s) => [s.titlu, s.url, s.sursa]), [['Titlul paginii', 'https://a.ro/stire', 'a.ro']]);
  assert.ok(new Date(r[0].data) <= ACUM);
  assert.throws(() => stiriDinRaspuns('nu am găsit', surse, ACUM));
});

test('datele aduse de pe alt dispozitiv sunt verificate', () => {
  const r = citesteExport(JSON.stringify({ profil: { ton: 'Direct', altceva: 1 }, favorite: ['oferta', '../x'], prompturi: [{ titlu: 'T', text: 'X' }, { titlu: 'gol' }] }));
  assert.deepEqual(r, { profil: { ton: 'Direct' }, favorite: ['oferta'], prompturi: [{ titlu: 'T', text: 'X' }] });
  assert.throws(() => citesteExport('{}'));
  assert.throws(() => citesteExport('nu e json'));
});
