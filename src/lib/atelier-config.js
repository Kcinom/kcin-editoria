// Configuração do Atelier KCIN.
// Estes valores são PÚBLICOS (vão para o navegador) — a segurança fica nas regras do banco.
// NUNCA coloque aqui a chave "service_role" / "secret" do Supabase.

export const SUPABASE_URL = 'https://qnlbwleegtscjmqzqmfp.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_vwKqlDwanXD6RegXYS3wvg_LggBbqdy';

// Formspree: só para te avisar por e-mail que chegou ficha nova.
// Troque YOUR_FORM_ID pelo ID real. Se deixar assim, a ficha é salva no painel do mesmo jeito.
export const FORMSPREE_URL = 'https://formspree.io/f/YOUR_FORM_ID';

// Seu e-mail de contato do Atelier (aparece nos modelos de resposta do painel).
import { EMAIL } from './contato.js';
export const EMAIL_ATELIER = EMAIL;
