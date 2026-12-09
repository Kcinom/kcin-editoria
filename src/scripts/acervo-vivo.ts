// Atualiza as fileiras na hora com os livros do painel (sem precisar publicar o site de novo).
import { SUPABASE_URL, SUPABASE_KEY } from '../lib/atelier-config.js';

const GEN: Record<string, string> = {
  romantasy: 'Dark Romantasy', 'fantasy-eastern': 'Fantasia Oriental', scifi: 'Ficção Científica',
  steampunk: 'Steampunk', romance: 'Romance', nonfiction: 'Não-ficção', fanfic: 'Fanfics',
};
const svg = (d: string, s = 18) => `<svg class="icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  read: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 14),
  pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', 13),
  left: svg('<path d="m15 6-6 6 6 6"/>'),
  right: svg('<path d="m9 6 6 6-6 6"/>'),
  layers: svg('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', 13),
};
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export type L = {
  title: string; subtitle?: string; cover: string; slug: string; genre: string; series?: string; volume?: number;
  wattpadLink?: string; amazonLink?: string; synopsis?: string; status?: string; leituras?: number; lancadoEm?: string;
};
const doBanco = (r: any): L => ({
  title: r.title, subtitle: r.subtitle ?? undefined, cover: r.cover, slug: r.slug, genre: r.genre,
  series: r.series ?? undefined, volume: r.volume ?? undefined, wattpadLink: r.wattpad_link ?? undefined,
  amazonLink: r.amazon_link ?? undefined, synopsis: r.synopsis ?? undefined,
  status: r.status === 'revisao' ? 'revisao' : 'publicado', leituras: r.leituras ?? 0, lancadoEm: r.lancado_em ?? undefined,
});
export const assinatura = (ls: L[]) => JSON.stringify(ls.map(l => [l.slug, l.title, l.subtitle, l.cover, l.genre, l.series, l.volume,
  l.wattpadLink, l.amazonLink, l.synopsis, l.status ?? 'publicado', l.leituras ?? 0, l.lancadoEm]));

const ordemW = (l: L) => Number(l.wattpadLink?.match(/story\/(\d+)/)?.[1] ?? 0);
const dataL = (l: L) => (l.lancadoEm ? Date.parse(l.lancadoEm) : 0);
const paraLer = (ls: L[]) => ls.filter(l => l.wattpadLink && l.status !== 'revisao');

export type Serie = { nome: string; slug: string; genre: string; volumes: L[] };
export type Item = { livro: L } | { serie: Serie };
export type Fileira = { title: string; itens: Item[]; big?: boolean };

/** "Crônicas de Etéria" -> "cronicas-de-eteria" */
export const slugSerie = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Séries com 2 ou mais volumes (série de 1 livro só aparece como livro normal) */
export function series(ls: L[]) {
  const m = new Map<string, Serie>();
  for (const l of ls) {
    if (!l.series) continue;
    const k = slugSerie(l.series);
    if (!m.has(k)) m.set(k, { nome: l.series, slug: k, genre: l.genre, volumes: [] });
    m.get(k)!.volumes.push(l);
  }
  for (const [k, s] of m) {
    if (s.volumes.length < 2) m.delete(k);
    else s.volumes.sort((x, y) => (x.volume ?? 0) - (y.volume ?? 0));
  }
  return m;
}
const serieDe = (l: L, ss: Map<string, Serie>) => (l.series ? ss.get(slugSerie(l.series)) : undefined);

/** Troca os volumes de uma série por um card só (na posição do primeiro que aparecer) */
function agrupar(books: L[], ss: Map<string, Serie>, soSerieInteira = false): Item[] {
  const out: Item[] = []; const vistas = new Set<string>();
  for (const l of books) {
    const s = serieDe(l, ss);
    const inteira = s && (!soSerieInteira || s.volumes.every(v => books.includes(v)));
    if (!s || !inteira) { out.push({ livro: l }); continue; }
    if (vistas.has(s.slug)) continue;
    vistas.add(s.slug); out.push({ serie: s });
  }
  return out;
}

export function fileiras(ls: L[]): Fileira[] {
  const ss = series(ls);
  const out: Fileira[] = [];
  out.push({ title: 'Novos para ler', big: true, itens: agrupar([...paraLer(ls)].sort((a, b) => (dataL(b) - dataL(a)) || (ordemW(b) - ordemW(a))), ss) });
  out.push({ title: 'Mais lidos', big: true, itens: agrupar([...paraLer(ls)].sort((a, b) => (b.leituras ?? 0) - (a.leituras ?? 0)), ss) });
  // série toda em revisão vira um card; se só alguns volumes estão em revisão, eles aparecem soltos
  out.push({ title: 'Em breve · em revisão', itens: agrupar(ls.filter(l => l.status === 'revisao'), ss, true) });
  out.push({ title: 'Séries', big: true, itens: [...ss.values()].map(serie => ({ serie })) });
  for (const [id, label] of Object.entries(GEN)) {
    const b = ls.filter(l => !serieDe(l, ss) && l.genre === id);
    if (b.length) out.push({ title: label, itens: b.map(livro => ({ livro })) });
  }
  return out.filter(r => r.itens.length);
}
/** Grade da busca/filtro: séries como um card só + livros avulsos */
export function resultados(ls: L[]): Item[] {
  return agrupar(ls, series(ls));
}
export function destaque(ls: L[]) {
  const novos = [...paraLer(ls)].sort((a, b) => (dataL(b) - dataL(a)) || (ordemW(b) - ordemW(a)));
  const novo = novos[0];
  if (novo?.series && (novo.volume ?? 1) > 1) {
    const v1 = paraLer(ls).find(l => l.series === novo.series && l.volume === 1);
    if (v1) return v1;
  }
  return novo ?? ls[0];
}
/** Série do livro (só se tiver 2+ volumes) */
export const serieDoLivro = (l: L, ls: L[]) => serieDe(l, series(ls));

export function poster(l: L) {
  const nome = (l.subtitle ? `${l.title} – ${l.subtitle}` : l.title) + (l.status === 'revisao' ? ' (em revisão)' : '');
  return `<button class="poster" type="button" data-slug="${esc(l.slug)}" data-title="${esc(`${l.title} ${l.subtitle ?? ''} ${l.series ?? ''}`.toLowerCase())}" data-genre="${esc(l.genre)}" title="${esc(nome)}" aria-label="${esc(nome)}">`
    + `<img src="${esc(l.cover)}" alt="" loading="lazy" decoding="async" />`
    + (l.volume ? `<span class="poster-vol" aria-hidden="true">${l.volume}</span>` : '')
    + (l.status === 'revisao' ? `<span class="poster-status" aria-hidden="true" title="Em revisão">${I.pen}</span>` : '')
    + (l.wattpadLink && l.status !== 'revisao' ? `<span class="poster-read" aria-hidden="true">${I.read}</span>` : '')
    + `</button>`;
}
/** Card da série: capa do 1º volume, "lombadas" atrás e a contagem de volumes */
export function cartaoSerie(s: Serie) {
  const n = s.volumes.length;
  const revisao = s.volumes.every(v => v.status === 'revisao');
  const daPraLer = s.volumes.some(v => v.wattpadLink && v.status !== 'revisao');
  const busca = [s.nome, ...s.volumes.map(v => `${v.title} ${v.subtitle ?? ''}`)].join(' ').toLowerCase();
  const nome = `${s.nome}, série com ${n} volumes` + (revisao ? ' (em revisão)' : '');
  return `<button class="poster poster-serie" type="button" data-serie="${esc(s.slug)}" data-title="${esc(busca)}" data-genre="${esc(s.genre)}" title="${esc(s.nome)}" aria-label="${esc(nome)}">`
    + `<img src="${esc(s.volumes[0].cover)}" alt="" loading="lazy" decoding="async" />`
    + `<span class="poster-serie-tag" aria-hidden="true"><span class="poster-serie-nome">${esc(s.nome)}</span><span class="poster-serie-n">${I.layers} ${n} volumes</span></span>`
    + (revisao ? `<span class="poster-status" aria-hidden="true" title="Em revisão">${I.pen}</span>` : '')
    + (daPraLer ? `<span class="poster-read poster-read-top" aria-hidden="true">${I.read}</span>` : '')
    + `</button>`;
}
export const cartao = (it: Item) => ('serie' in it ? cartaoSerie(it.serie) : poster(it.livro));

export function fileira(r: Fileira) {
  return `<section class="row${r.big ? ' row-big' : ''}" aria-label="${esc(r.title)}"><div class="row-head"><h2 class="row-title">${esc(r.title)}</h2>`
    + `<div class="row-arrows"><button type="button" class="row-arrow" data-dir="-1" aria-label="Voltar">${I.left}</button><button type="button" class="row-arrow" data-dir="1" aria-label="Avançar">${I.right}</button></div></div>`
    + `<div class="row-track">${r.itens.map(cartao).join('')}</div></section>`;
}

/** Busca os livros do painel; se mudaram desde a publicação, redesenha a página */
export async function atualizar(aplicar: (ls: L[]) => void) {
  try {
    const embutido: L[] = JSON.parse(document.getElementById('livros-data')?.textContent || '[]');
    const r = await fetch(`${SUPABASE_URL}/rest/v1/livros?select=*&status=neq.oculto&order=ordem.asc`, { headers: { apikey: SUPABASE_KEY }, cache: 'no-store' });
    if (!r.ok) return;
    const ls: L[] = (await r.json()).map(doBanco);
    if (!ls.length || assinatura(ls) === assinatura(embutido)) return;
    (window as any).kcinSetLivros?.(ls.map(l => ({ ...l, genreLabel: GEN[l.genre] ?? '' })));
    aplicar(ls);
  } catch { /* sem internet: fica com o que já está na página */ }
}
