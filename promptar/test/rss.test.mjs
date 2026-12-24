import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LIMITA_EXTRAS, adresaCanonica, aduna, categoria, citesteData, citesteFlux, decodeaza, eStire, pregateste,
  radacini, scurteaza, textSimplu,
} from '../scripts/rss.mjs';

const ACUM = new Date('2026-12-24T12:00:00Z');
const PRESA = { nume: 'Ziarul X', categorie: 'finante', limba: 'ro', presa: true };
const COMPANIE = { nume: 'OpenAI', categorie: 'ai', limba: 'en', presa: false };

const rss = (articole) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Canal</title>${articole}</channel></rss>`;
const stire = (peste) => ({
  id: 'x', titlu: 'Titlu', url: 'https://a.ro/1', sursa: 'A', categorie: 'ai', limba: 'ro',
  data: '2026-12-24T10:00:00.000Z', ...peste,
});

test('RSS 2.0 de tip WordPress: CDATA, entități, final „appeared first on”', () => {
  const [a] = citesteFlux(rss(`<item>
    <title><![CDATA[OpenAI&#8217;s new model &amp; what it <em>means</em>]]></title>
    <link>https://exemplu.com/articol/?utm_source=rss</link>
    <pubDate>Thu, 24 Dec 2026 08:30:00 +0000</pubDate>
    <description><![CDATA[<p>Primul paragraf.</p><p>The post <a href="#">X</a> appeared first on <a href="#">Y</a>.</p>]]></description>
  </item>`));
  assert.equal(a.titlu, 'OpenAI’s new model & what it means');
  assert.equal(a.url, 'https://exemplu.com/articol/?utm_source=rss');
  assert.equal(a.data.toISOString(), '2026-12-24T08:30:00.000Z');
  assert.equal(a.descriere, 'Primul paragraf.');
});

test('Atom: entități duble în titlu și linkul alternate, nu self', () => {
  const [a] = citesteFlux(`<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Canal</title><entry>
    <title type="html">Google&amp;#8217;s AI</title>
    <link rel="self" href="https://exemplu.com/api/1"/><link rel="alternate" href="https://exemplu.com/1"/>
    <published>2026-12-24T09:00:00+02:00</published><updated>2026-12-24T11:00:00+02:00</updated>
    <summary>Rezumat</summary></entry></feed>`);
  assert.equal(a.titlu, 'Google’s AI');
  assert.equal(a.url, 'https://exemplu.com/1');
  assert.equal(a.data.toISOString(), '2026-12-24T07:00:00.000Z');
});

test('RSS 1.0 (RDF) cu dc:date și guid folosit ca link', () => {
  const rdf = citesteFlux(`<rdf:RDF xmlns:rdf="r" xmlns:dc="d"><channel><title>C</title></channel>
    <item><title>Știre</title><link>https://exemplu.ro/2</link><dc:date>2026-12-24T07:00:00Z</dc:date></item></rdf:RDF>`);
  assert.equal(rdf[0].titlu, 'Știre');
  const cuGuid = citesteFlux(rss('<item><title>T</title><guid>https://exemplu.ro/3</guid><pubDate>Thu, 24 Dec 2026 07:00:00 GMT</pubDate></item>'));
  assert.equal(cuGuid[0].url, 'https://exemplu.ro/3');
});

test('articolele fără titlu, dată sau adresă web sunt ignorate', () => {
  const data = '<pubDate>Thu, 24 Dec 2026 07:00:00 GMT</pubDate>';
  const articole = citesteFlux(rss(`
    <item><title>Fără dată</title><link>https://a.ro/1</link></item>
    <item><link>https://a.ro/2</link>${data}</item>
    <item><title>Link periculos</title><link>javascript:alert(1)</link>${data}</item>
    <item><title>Bun</title><link>https://a.ro/3</link>${data}</item>`));
  assert.deepEqual(articole.map((a) => a.titlu), ['Bun']);
});

test('o pagină HTML (blocaj, 404 mascat) dă o eroare clară, nu o listă goală', () => {
  assert.throws(() => citesteFlux('<!doctype html><html><body>Just a moment...</body></html>'), /nu e RSS sau Atom/);
});

test('decodează windows-1250 și iso-8859-2, declarate în antet sau în XML', () => {
  const octeti = Uint8Array.from([0x41, 0xe3, 0xba, 0xfe]); // „Aăşţ” în windows-1250
  assert.equal(decodeaza(octeti, 'text/xml; charset=windows-1250'), 'Aăşţ');
  const xml = Buffer.concat([Buffer.from('<?xml version="1.0" encoding="iso-8859-2"?>'), Buffer.from([0xe3])]);
  assert.ok(decodeaza(new Uint8Array(xml)).endsWith('ă'));
  assert.equal(decodeaza(new TextEncoder().encode('ș'), 'text/xml; charset=necunoscut'), 'ș');
});

test('fusurile orare românești din pubDate', () => {
  assert.equal(citesteData('Thu, 24 Dec 2026 10:00:00 EET').toISOString(), '2026-12-24T08:00:00.000Z');
  assert.equal(citesteData('Wed, 24 Jun 2026 10:00:00 EEST').toISOString(), '2026-06-24T07:00:00.000Z');
  assert.equal(citesteData('ieri'), null);
});

test('extrasul nu depășește niciodată 120 de caractere și nu rupe cuvinte', () => {
  assert.equal(LIMITA_EXTRAS, 120);
  const lung = 'Banca Națională a României a decis astăzi să mențină dobânda de politică monetară, într-o ședință urmărită atent de piețe și de firme.';
  const scurt = scurteaza(lung);
  assert.ok([...scurt].length <= 120, `${[...scurt].length} caractere`);
  assert.ok(lung.startsWith(scurt.slice(0, -1)));
  assert.ok(/\s/.test(lung[scurt.length - 1]) || /[,.]/.test(lung[scurt.length - 1]));
  assert.ok([...scurteaza('x'.repeat(500))].length <= 120);
  assert.equal(scurteaza('Scurt.'), 'Scurt.');
});

test('presa apare doar cu titlul; instituțiile și companiile și cu extras', () => {
  const articol = { titlu: 'Titlu', url: 'https://a.ro/1', data: new Date('2026-12-24T10:00:00Z'), descriere: 'd'.repeat(400) };
  const [presa] = pregateste([articol], PRESA, ACUM);
  assert.equal('extras' in presa, false);
  const [companie] = pregateste([articol], COMPANIE, ACUM);
  assert.ok([...companie.extras].length <= 120);
  const [titluLung] = pregateste([{ ...articol, titlu: 't '.repeat(200) }], PRESA, ACUM);
  assert.ok([...titluLung.titlu].length <= 120);
});

test('știrile vechi cad, iar cele „din viitor” primesc ora curentă', () => {
  const articol = (titlu, data) => ({ titlu, url: `https://a.ro/${titlu}`, data: new Date(data), descriere: '' });
  const r = pregateste([articol('veche', '2026-12-01'), articol('viitor', '2026-12-24T14:00:00Z')], PRESA, ACUM);
  assert.deepEqual(r.map((s) => [s.titlu, s.data]), [['viitor', ACUM.toISOString()]]);
  assert.equal(pregateste([articol('blog', '2026-12-12')], { ...COMPANIE, zile: 21 }, ACUM).length, 1);
});

test('reducerile, topurile și urările nu sunt știri', () => {
  for (const titlu of [
    'Aqara’s feature-rich smart thermostat is 25 percent off for today only',
    'Here are 25 thoughtful digital gifts you can still pick up before Christmas',
    'Top 5 cele mai citite ştiri din ZF în ultimele 24 de ore',
    'Video / CursDeGuvernare și Conferințele CDG vă urează Un Crăciun fericit',
  ]) assert.equal(eStire(titlu), false, titlu);
  for (const titlu of [
    'Tesla delivers first steering-wheel-less Cybercab to private buyer',
    'Alocări de 1,15 miliarde de lei din Fondul de rezervă',
    'UK inflation falls to 2.1% in November',
  ]) assert.equal(eStire(titlu), true, titlu);
});

test('știrile românești despre AI ajung la AI, celelalte rămân la locul lor', () => {
  const zf = { categorie: 'tech', limba: 'ro' };
  assert.equal(categoria('Ministrul Digitalizării: Dezvoltăm AI mai repede decât reușim să testăm', zf), 'ai');
  assert.equal(categoria('Inteligența artificială schimbă contabilitatea', zf), 'ai');
  assert.equal(categoria('Ce ai de făcut până la 25 decembrie', zf), 'tech');
  assert.equal(categoria('Weaponized AI makes cybersecurity my top play', { categorie: 'finante', limba: 'en' }), 'finante');
});

test('același articol din două fluxuri apare o singură dată, în categoria primului flux', () => {
  assert.equal(adresaCanonica('https://www.a.ro/x/?utm_source=rss&id=2#sus'), adresaCanonica('https://a.ro/x?id=2'));
  assert.notEqual(adresaCanonica('https://a.ro/x?id=2'), adresaCanonica('https://a.ro/x?id=3'));
  assert.deepEqual(aduna([stire(), stire({ categorie: 'tech' })]).map((s) => s.categorie), ['ai']);
});

// Titluri reale din 24 decembrie 2026.
const TITLURI = [
  ['BBC', 'Sale of Meta smart glasses banned in Netherlands'],
  ['The Verge', 'Meta ordered to stop selling smart glasses in the Netherlands'],
  ['Economedia', 'Veniturile Rusiei din petrol şi gaze ar urma să scadă cu 6% anul acesta și să ajungă la cel mai redus nivel din 2020'],
  ['Economica', 'Veniturile obținute de Rusia din petrol și gaze naturale ar urma să scadă cu 6% în acest an'],
  ['The Verge', 'OpenAI resumes testing model that wrote poetry and held a wedding'],
  ['The Decoder', 'OpenAI is pushing for a federal agency to oversee the world\'s most powerful AI'],
  ['ZF', 'Oracle ar putea rămâne cu mai puţin de 100.000 de angajaţi'],
  ['ZF', 'Gazele naturale din Europa s-au ieftinit cu circa 11% într-o săptămână'],
  ['Profit', 'Mii de turiști s-au dus de Crăciun la mare'],
];

test('adună sursele care scriu despre același subiect și le lasă separat pe celelalte', () => {
  // Restul zilei: cât de rar e un cuvânt se măsoară față de toate titlurile.
  const fundal = Array.from({ length: 80 }, (_, i) => ['Fundal', `Altceva${i} complet${i}`]);
  const r = aduna([...TITLURI, ...fundal].map(([sursa, titlu], i) =>
    stire({ id: `${i}`, titlu, sursa, url: `https://a.ro/${i}`, data: new Date(ACUM - i * 60_000).toISOString() })), { maximPeCategorie: 200 });
  const grupate = Object.fromEntries(r.filter((s) => s.altele).map((s) => [s.sursa, s.altele.map((a) => a.sursa)]));
  assert.deepEqual(grupate, { BBC: ['The Verge'], Economedia: ['Economica'] });
  assert.equal(r.length, TITLURI.length - 2 + fundal.length);
});

test('aceeași publicație nu contează de două ori, iar subiectele vechi nu se leagă de cele noi', () => {
  const doua = [stire({ id: '1', titlu: 'BNR menține dobânda cheie la 6,5%' }), stire({ id: '2', titlu: 'BNR menține dobânda cheie la 6,5% pe an' })];
  assert.equal(aduna(doua).length, 2);
  const vechi = [doua[0], { ...doua[1], sursa: 'B', data: '2026-12-20T10:00:00.000Z' }];
  assert.equal(aduna(vechi).length, 2);
});

test('formele românești ale aceluiași cuvânt au aceeași rădăcină', () => {
  assert.deepEqual([...radacini('Dobânzile, dobânda: BNR 2027')], ['doban', 'bnr', '2027']);
});

test('publicațiile care scriu mult nu acoperă sursele rare', () => {
  const des = Array.from({ length: 60 }, (_, i) =>
    stire({ id: `d${i}`, titlu: `Subiect${i} unic${i}`, sursa: 'Des', data: new Date(ACUM - i * 60_000).toISOString() }));
  const rar = stire({ id: 'rar', titlu: 'Decizie de politică monetară', sursa: 'BCE', data: '2026-12-15T10:00:00.000Z' });
  const r = aduna([...des, rar], { maximPeCategorie: 10 });
  assert.equal(r.length, 10);
  assert.ok(r.some((s) => s.id === 'rar'));
  assert.deepEqual(r, [...r].sort((a, b) => b.data.localeCompare(a.data)));
});

test('textSimplu lasă în pace semnele obișnuite', () => {
  assert.equal(textSimplu('AT&T: 5 < 6 & 7 > 2'), 'AT&T: 5 < 6 & 7 > 2');
  assert.equal(textSimplu('  a\n\tb&nbsp;c '), 'a b c');
});
