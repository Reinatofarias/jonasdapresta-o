// Resultados das campanhas da Meta: GET lê · POST busca agora (o agendamento em api/atualizar-seguidores.js faz isso todo dia)
import { db, temBanco, logado, json } from '../_lib.js';
import { INICIO } from '../_origo.js';
import { atualizarCampanhas } from '../_campanhas.js';

export default async function handler(req, res) {
  if (!logado(req)) return json(res, 401, { erro: 'login' });
  if (!temBanco()) return json(res, 200, { inicio: INICIO, conjuntos: [], dias: [], alcance: {}, atualizado: null });
  try {
    if (req.method === 'GET') {
      const pool = await db();
      const [c, d, a] = await Promise.all([
        pool.query('SELECT id, nome, campanha, tipo, ativo FROM anuncios_conjuntos ORDER BY nome'),
        pool.query(`SELECT to_char(dia,'YYYY-MM-DD') AS dia, conjunto, investimento::float AS investimento, impressoes, resultados, seguidores
                    FROM anuncios_dia WHERE dia >= $1 ORDER BY dia`, [INICIO]),
        pool.query('SELECT chave, pessoas, criado FROM anuncios_alcance'),
      ]);
      return json(res, 200, { inicio: INICIO, conjuntos: c.rows, dias: d.rows, alcance: Object.fromEntries(a.rows.map((r) => [r.chave, r.pessoas])), atualizado: a.rows[0]?.criado || null });
    }
    if (req.method === 'POST') return json(res, 200, { ok: true, linhas: await atualizarCampanhas() });
    return json(res, 405, { erro: 'método' });
  } catch (e) {
    console.error('[campanhas]', e.message);
    return json(res, 502, { erro: 'Não foi possível buscar as campanhas agora. Os números anteriores continuam valendo.' });
  }
}
