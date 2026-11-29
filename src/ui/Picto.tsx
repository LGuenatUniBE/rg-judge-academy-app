import { useEffect, useState } from 'react';

/** Pictogrammes DB dessinés par Léa (non officiels), servis depuis public/pictos/. */
type PictoEntry = { file: string; label: string };
type PictoIndex = Record<string, PictoEntry[]>;

const base = `${import.meta.env.BASE_URL}pictos/`;
let cache: Promise<PictoIndex> | null = null;
const loadIndex = (): Promise<PictoIndex> => (cache ??= fetch(`${base}index.json`).then((r) => (r.ok ? (r.json() as Promise<PictoIndex>) : {})).catch(() => ({})));

export function usePictos(code: string | undefined): PictoEntry[] {
  const [list, setList] = useState<PictoEntry[]>([]);
  useEffect(() => {
    let alive = true;
    if (code) loadIndex().then((ix) => alive && setList(ix[code] ?? []));
    return () => { alive = false; };
  }, [code]);
  return list;
}

export function DbPictos({ code }: { code: string }) {
  const list = usePictos(code);
  if (!list.length) return null;
  return (
    <div className="picto-row">
      {list.map((p) => (
        <figure key={p.file} className="picto">
          <img src={base + p.file} alt={`Pictogramme ${code}${p.label ? ` : ${p.label}` : ''}`} loading="lazy" />
          {p.label && <figcaption>{p.label}</figcaption>}
        </figure>
      ))}
      <p className="picto-note"><span className="badge o-pedagogical">Dessin de Léa · non officiel</span></p>
    </div>
  );
}
