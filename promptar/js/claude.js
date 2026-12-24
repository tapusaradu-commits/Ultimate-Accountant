// Claude răspunde direct în pagină numai în versiunea deschisă în Claude, pe contul celui care o
// folosește. Pe site, `claude.disponibil` rămâne fals și butoanele nu apar.
export const claude = { disponibil: false, cauta: false };

let sample;
let laSchimbare = () => {};

const FARA_ACCES = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
const MESAJE = {
  rate_limited: 'Ai atins limita de mesaje Claude pentru moment. Încearcă mai târziu.',
  session_expired: 'Sesiunea Claude a expirat. Autentifică-te din nou și reîncarcă pagina.',
  refused: 'Claude a refuzat cererea asta. Reformulează promptul.',
  prompt_too_large: 'Promptul e prea lung. Scurtează textul lipit.',
  empty_completion: 'Claude n-a scris nimic. Simplifică promptul.',
};

export async function pornesteClaude(anuntaSchimbarea) {
  laSchimbare = anuntaSchimbarea;
  sample = await window.claude?.use('sample').catch(() => null);
  if (!sample) return;
  const limite = await sample.limits().catch(() => null);
  claude.disponibil = true;
  claude.cauta = Boolean(limite?.webSearch);
  laSchimbare();
}

/** Răspunsul: { text, truncated, sources? }. Eroarea are `cod`, un mesaj de arătat și textul primit până atunci. */
export async function intreaba(prompt, optiuni) {
  try {
    return await sample(prompt, optiuni);
  } catch (e) {
    const faraAcces = FARA_ACCES.includes(e.code);
    if (faraAcces) {
      claude.disponibil = false;
      laSchimbare();
    }
    const mesaj = faraAcces
      ? 'Claude nu poate rula aici fără acordul tău. Copiază promptul și deschide-l în Claude.'
      : MESAJE[e.code] ?? 'Claude n-a răspuns. Încearcă din nou.';
    throw Object.assign(new Error(mesaj), { cod: e.code, text: e.text ?? '' });
  }
}
