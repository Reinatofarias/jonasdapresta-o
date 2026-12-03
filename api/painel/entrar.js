import { senhaConfere, criarCookie, json, lerCorpo, db, temBanco, hashIp, limparAntigos } from '../_lib.js';

const LIMITE = 5;        // tentativas erradas
const JANELA = '15 minutes';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { erro: 'método' });
  if (!process.env.PAINEL_SENHA || !process.env.PAINEL_SEGREDO) return json(res, 503, { erro: 'Painel ainda não configurado.' });

  const pool = temBanco() ? await db() : null;
  const ip = hashIp(req);
  if (pool) {
    const { rows } = await pool.query(
      `SELECT count(*)::int AS n FROM tentativas_login WHERE ip_hash = $1 AND ok = false AND ts > now() - interval '${JANELA}'`, [ip]);
    if (rows[0].n >= LIMITE) return json(res, 429, { erro: 'Muitas tentativas. Aguarde 15 minutos e tente de novo.' });
  }

  const { senha } = await lerCorpo(req);
  const ok = senhaConfere(senha);
  if (pool) await pool.query('INSERT INTO tentativas_login (ip_hash, ok) VALUES ($1, $2)', [ip, ok]);

  if (!ok) {
    await new Promise((r) => setTimeout(r, 900));
    return json(res, 401, { erro: 'Senha incorreta.' });
  }
  if (pool) limparAntigos(pool).catch(() => {});
  return json(res, 200, { ok: true }, { 'Set-Cookie': criarCookie() });
}
