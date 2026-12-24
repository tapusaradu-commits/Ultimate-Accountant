// Răspunsurile lui Claude vin în Markdown. Le împărțim în blocuri simple, pe care pagina le
// desenează ca text: nimic dintr-un răspuns nu poate deveni cod sau link ascuns.

const IN_RAND = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(?<![\w*])\*(?!\s)([^*\n]+?)\*(?![\w*])/g;

/** [{ text, fel? }], unde fel e „tare”, „inclinat”, „cod” sau „link” (cu url). */
export function inRand(text) {
  const bucati = [];
  let ultimul = 0;
  for (const m of text.matchAll(IN_RAND)) {
    if (m.index > ultimul) bucati.push({ text: text.slice(ultimul, m.index) });
    if (m[1]) bucati.push({ fel: 'tare', text: m[1] });
    else if (m[2]) bucati.push({ fel: 'cod', text: m[2] });
    else if (m[3]) bucati.push({ fel: 'link', text: m[3], url: m[4] });
    else bucati.push({ fel: 'inclinat', text: m[5] });
    ultimul = m.index + m[0].length;
  }
  if (ultimul < text.length) bucati.push({ text: text.slice(ultimul) });
  return bucati;
}

const ELEMENT = /^(\s*)(?:[-*•]|(\d+)[.)])\s+(.*)$/;
const SEPARATOR_TABEL = /^\s*\|?(\s*:?-+:?\s*\|)+\s*(:?-+:?)?\s*$/;

const celule = (rand) => rand.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

/**
 * Blocurile unui răspuns: titlu { text }, paragraf { text }, citat { text }, cod { text },
 * lista { ordonata, start, elemente: [{ text, nivel }] }, tabel { antet, randuri }.
 */
export function blocuri(markdown) {
  const linii = markdown.replace(/\r/g, '').split('\n');
  const rezultat = [];
  let i = 0;
  while (i < linii.length) {
    const linie = linii[i];
    if (!linie.trim() || /^\s*([-*_])\1{2,}\s*$/.test(linie)) {
      i++;
    } else if (/^\s*```/.test(linie)) {
      const cod = [];
      for (i++; i < linii.length && !/^\s*```/.test(linii[i]); i++) cod.push(linii[i]);
      i++;
      rezultat.push({ tip: 'cod', text: cod.join('\n') });
    } else if (/^#{1,6}\s/.test(linie)) {
      rezultat.push({ tip: 'titlu', text: linie.replace(/^#+\s+/, '').replace(/\s*#*$/, '').replace(/^\*\*(.*)\*\*$/, '$1') });
      i++;
    } else if (linie.includes('|') && SEPARATOR_TABEL.test(linii[i + 1] ?? '')) {
      const randuri = [];
      const antet = celule(linie);
      for (i += 2; i < linii.length && linii[i].includes('|'); i++) randuri.push(celule(linii[i]));
      rezultat.push({ tip: 'tabel', antet, randuri });
    } else if (ELEMENT.test(linie)) {
      const [, , numar] = linie.match(ELEMENT);
      const lista = { tip: 'lista', ordonata: Boolean(numar), start: Number(numar ?? 1), elemente: [] };
      const baza = linie.match(ELEMENT)[1].length;
      while (i < linii.length) {
        const m = linii[i].match(ELEMENT);
        const urmatorul = linii[i + 1]?.match(ELEMENT);
        if (m) {
          const nivel = m[1].length > baza + 1 ? 1 : 0;
          if (nivel === 0 && Boolean(m[2]) !== lista.ordonata) break;
          lista.elemente.push({ text: m[3], nivel });
        } else if (/^\s+\S/.test(linii[i])) {
          lista.elemente.at(-1).text += `\n${linii[i].trim()}`;
        } else if (linii[i].trim() || !urmatorul) {
          break;
        }
        i++;
      }
      rezultat.push(lista);
    } else if (/^\s*>/.test(linie)) {
      const citat = [];
      for (; i < linii.length && /^\s*>/.test(linii[i]); i++) citat.push(linii[i].replace(/^\s*>\s?/, ''));
      rezultat.push({ tip: 'citat', text: citat.join('\n') });
    } else {
      const paragraf = [];
      while (i < linii.length && linii[i].trim() && !/^\s*(```|#{1,6}\s|>)/.test(linii[i]) && !(paragraf.length && ELEMENT.test(linii[i]))) {
        paragraf.push(linii[i++].trim());
      }
      rezultat.push({ tip: 'paragraf', text: paragraf.join('\n') });
    }
  }
  return rezultat;
}
