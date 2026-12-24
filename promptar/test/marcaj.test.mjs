import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocuri, inRand } from '../js/marcaj.js';

test('textul din rând: accente, cod și numai linkuri http', () => {
  assert.deepEqual(inRand('Un **cuvânt** și `cod`, *așa* [aici](https://a.ro/x).'), [
    { text: 'Un ' }, { fel: 'tare', text: 'cuvânt' }, { text: ' și ' }, { fel: 'cod', text: 'cod' }, { text: ', ' },
    { fel: 'inclinat', text: 'așa' }, { text: ' ' }, { fel: 'link', text: 'aici', url: 'https://a.ro/x' }, { text: '.' },
  ]);
  assert.deepEqual(inRand('[x](javascript:alert(1))'), [{ text: '[x](javascript:alert(1))' }]);
  assert.deepEqual(inRand('2 * 3 * 4 = 24'), [{ text: '2 * 3 * 4 = 24' }]);
});

test('titluri, paragrafe, liste și tabele', () => {
  const r = blocuri('## Titlu\n\nPrimul rând\nal doilea\n\n1. unu\n   continuare\n   - sub\n\n2. doi\n\n---\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\nGata');
  assert.deepEqual(r, [
    { tip: 'titlu', text: 'Titlu' },
    { tip: 'paragraf', text: 'Primul rând\nal doilea' },
    { tip: 'lista', ordonata: true, start: 1, elemente: [{ text: 'unu\ncontinuare', nivel: 0 }, { text: 'sub', nivel: 1 }, { text: 'doi', nivel: 0 }] },
    { tip: 'tabel', antet: ['A', 'B'], randuri: [['1', '2']] },
    { tip: 'paragraf', text: 'Gata' },
  ]);
});

test('listele alăturate de alt fel, codul neterminat și citatele nu blochează citirea', () => {
  assert.deepEqual(blocuri('- a\n1. b').map((b) => b.ordonata), [false, true]);
  assert.deepEqual(blocuri('```js\nlet x'), [{ tip: 'cod', text: 'let x' }]);
  assert.deepEqual(blocuri('> unu\n> doi'), [{ tip: 'citat', text: 'unu\ndoi' }]);
  assert.deepEqual(blocuri('text\n- a'), [{ tip: 'paragraf', text: 'text' }, { tip: 'lista', ordonata: false, start: 1, elemente: [{ text: 'a', nivel: 0 }] }]);
  assert.deepEqual(blocuri(''), []);
});

test('un răspuns care curge litera cu literă nu dă erori', () => {
  const text = '# T\n\n| A | B |\n|---|---|\n| **1** | `2` |\n\n1. x\n\n- y\n  - z\n\n> c\n\n```\ncod\n```\nfinal';
  for (let i = 0; i <= text.length; i++) for (const b of blocuri(text.slice(0, i))) inRand(b.text ?? '');
});
