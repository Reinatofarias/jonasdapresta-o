// Utilitários compartilhados das funções /api (arquivos com "_" não viram rota na Vercel)
import pg from 'pg';
import crypto from 'node:crypto';

const { Pool } = pg;
let pool = null;
let pronto = null;

export function temBanco() {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

function getPool() {
  if (!pool) {
    const bruto = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    const local = /localhost|127\.0\.0\.1/.test(bruto);
    let url = bruto;
    try { const u = new URL(bruto); u.searchParams.delete('sslmode'); url = u.toString(); } catch {}
    pool = new Pool({ connectionString: url, max: 3, ssl: local ? false : { rejectUnauthorized: true } });
  }
  return pool;
}

// Cria a tabela na primeira chamada (idempotente)
export async function db() {
  const p = getPool();
  if (!pronto) {
    pronto = p.query(`
      CREATE TABLE IF NOT EXISTS eventos (
        id           bigserial PRIMARY KEY,
        ts           timestamptz NOT NULL DEFAULT now(),
        tipo         text NOT NULL,          -- view | clique | tempo | rolagem
        alvo         text,                   -- link clicado (data-track)
        valor        integer,                -- segundos (tempo) ou % (rolagem)
        visitante    text,
        sessao       text,
        novo         boolean,
        pagina       text,
        origem       text,
        ref_host     text,
        utm_source   text,
        utm_medium   text,
        utm_campaign text,
        utm_content  text,
        dispositivo  text,
        so           text,
        navegador    text,
        app          text,
        idioma       text,
        tela         text,
        pais         text,
        estado       text,
        cidade       text,
        interno      boolean NOT NULL DEFAULT false
      );
      CREATE INDEX IF NOT EXISTS eventos_ts_idx   ON eventos (ts);
      CREATE INDEX IF NOT EXISTS eventos_tipo_idx ON eventos (tipo, ts);
    `).catch((e) => { pronto = null; throw e; });
  }
  await pronto;
  return p;
}

// ---------- sessão do painel (cookie assinado) ----------
const COOKIE = 'jp_painel';
const DIAS = 30;

function assinar(valor) {
  return crypto.createHmac('sha256', process.env.PAINEL_SEGREDO || 'x').update(valor).digest('base64url');
}

export function criarCookie() {
  const exp = Date.now() + DIAS * 864e5;
  const v = `${exp}.${assinar(String(exp))}`;
  return `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}`;
}

export function apagarCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function logado(req) {
  if (!process.env.PAINEL_SEGREDO) return false;
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return false;
  const [exp, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const ok = assinar(exp);
  return sig.length === ok.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(ok));
}

export function senhaConfere(tentativa) {
  const certa = process.env.PAINEL_SENHA || '';
  if (!certa || typeof tentativa !== 'string') return false;
  const a = crypto.createHash('sha256').update(tentativa).digest();
  const b = crypto.createHash('sha256').update(certa).digest();
  return crypto.timingSafeEqual(a, b);
}

export function json(res, status, corpo, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  res.end(JSON.stringify(corpo));
}

export async function lerCorpo(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
    if (Buffer.isBuffer(req.body)) { try { return JSON.parse(req.body.toString('utf8')); } catch { return {}; } }
    return req.body || {};
  }
  const partes = [];
  let total = 0;
  for await (const c of req) { total += c.length; if (total > 16384) break; partes.push(c); }
  try { return JSON.parse(Buffer.concat(partes).toString('utf8') || '{}'); } catch { return {}; }
}
