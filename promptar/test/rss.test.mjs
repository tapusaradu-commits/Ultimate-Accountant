import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LIMITA_EXTRAS, acelasiSubiect, adresaCanonica, aduna, citesteData, citesteFlux, cuvinteCheie,
  decodeaza, pregateste, scurteaza, textSimplu,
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

test('același articol din două fluxuri apare o singură dată', () => {
  assert.equal(adresaCanonica('https://www.a.ro/x/?utm_source=rss&id=2#sus'), adresaCanonica('https://a.ro/x?id=2'));
  assert.notEqual(adresaCanonica('https://a.ro/x?id=2'), adresaCanonica('https://a.ro/x?id=3'));
  assert.equal(aduna([stire(), stire({ categorie: 'tech' })]).length, 1);
});

test('subiectele acoperite de mai multe surse se adună sub cea mai nouă știre', () => {
  const r = aduna([
    stire({ id: '1', titlu: 'OpenAI launches GPT-6 for enterprise customers', sursa: 'TechCrunch', data: '2026-12-24T08:00:00.000Z' }),
    stire({ id: '2', titlu: 'OpenAI launches GPT-6 for all enterprise customers', sursa: 'The Verge', url: 'https://b.com/2' }),
    stire({ id: '3', titlu: 'Nvidia raises its quarterly forecast', sursa: 'CNBC', data: '2026-12-24T09:00:00.000Z' }),
  ]);
  assert.deepEqual(r.map((s) => s.id), ['2', '3']);
  assert.deepEqual(r[0].altele, [{ sursa: 'TechCrunch', url: 'https://a.ro/1' }]);
});

test('subiecte diferite despre aceeași firmă rămân separate', () => {
  const la = (t) => cuvinteCheie(t);
  assert.equal(acelasiSubiect(la('OpenAI launches GPT-5'), la('OpenAI launches GPT-6')), false);
  assert.equal(acelasiSubiect(la('BNR menține dobânda cheie'), la('BNR publică raportul asupra inflației')), false);
  assert.equal(acelasiSubiect(la('Guvernul amână majorarea TVA pentru 2027'), la('Majorarea TVA pentru 2027, amânată de Guvern')), false,
    'formele diferite ale cuvintelor nu se potrivesc: preferăm dubluri în loc de grupări greșite');
});

test('o categorie nu le poate îneca pe celelalte', () => {
  const multe = Array.from({ length: 60 }, (_, i) => stire({ id: `t${i}`, titlu: `Subiect ${i}`, categorie: 'tech' }));
  const r = aduna([...multe, stire({ id: 'f', categorie: 'finante' })], { maximPeCategorie: 40 });
  assert.equal(r.filter((s) => s.categorie === 'tech').length, 40);
  assert.equal(r.filter((s) => s.categorie === 'finante').length, 1);
});

test('textSimplu lasă în pace semnele obișnuite', () => {
  assert.equal(textSimplu('AT&T: 5 < 6 & 7 > 2'), 'AT&T: 5 < 6 & 7 > 2');
  assert.equal(textSimplu('  a\n\tb&nbsp;c '), 'a b c');
});
