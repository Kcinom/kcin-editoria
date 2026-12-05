// Contatos do site — edite em src/data/contato.json (ou no painel /admin → Contato).
// Links vazios não aparecem no site.
import dados from '../data/contato.json';

export const EMAIL = dados.email;

const ordem = [
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
  ['pinterest', 'Pinterest'],
  ['wattpad', 'Wattpad'],
  ['amazon', 'Amazon'],
];

export const REDES = ordem
  .filter(([chave]) => dados[chave] && dados[chave].trim())
  .map(([chave, nome]) => ({ nome, url: dados[chave].trim() }));
