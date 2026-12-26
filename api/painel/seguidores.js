// Seguidores do Instagram por dia: GET lê · POST busca agora na Meta (o agendamento em api/atualizar-seguidores.js faz isso todo dia)
import { db, temBanco, logado, json } from '../_lib.js';
import { INICIO } from '../_origo.js';
import { atualizarSeguidores } from '../_seguidores.js';

export default async function handler(req, res) {
  if (!logado(req)) return json(res, 401, { erro: 'login' });
  if (!temBanco()) return json(res, 200, { inicio: INICIO, registros: [], atualizado: null });
  try {
    if (req.method === 'GET') {
      const pool = await db();
      const { rows } = await pool.query(
        `SELECT to_char(dia,'YYYY-MM-DD') AS dia, novos, anuncios, total, criado FROM seguidores_ig WHERE dia >= $1 ORDER BY dia`, [INICIO]);
      const atualizado = rows.reduce((m, r) => (!m || r.criado > m ? r.criado : m), null);
      return json(res, 200, { inicio: INICIO, registros: rows.map(({ criado, ...r }) => r), atualizado });
    }
    if (req.method === 'POST') return json(res, 200, { ok: true, dias: await atualizarSeguidores() });
    return json(res, 405, { erro: 'método' });
  } catch (e) {
    console.error('[seguidores]', e.message);
    return json(res, 502, { erro: 'Não foi possível buscar os seguidores agora. Os números anteriores continuam valendo.' });
  }
}
