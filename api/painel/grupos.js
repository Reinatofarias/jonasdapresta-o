// Membros dos grupos de WhatsApp (informado à mão): GET · POST {grupo, dia, membros} · DELETE ?id=
import { db, temBanco, logado, json, lerCorpo } from '../_lib.js';

const GRUPOS = new Set(['grupo_time_do_jonas', 'grupo_jonas_pelos_pets']);
const DIA = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req, res) {
  if (!logado(req)) return json(res, 401, { erro: 'login' });
  if (!temBanco()) return json(res, 200, { registros: [] });
  const pool = await db();
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET') {
      const { rows } = await pool.query(
        `SELECT id, grupo, to_char(dia,'YYYY-MM-DD') AS dia, membros FROM grupos_membros ORDER BY dia, grupo`);
      return json(res, 200, { registros: rows });
    }
    if (req.method === 'POST') {
      const { grupo, dia, membros } = await lerCorpo(req);
      const n = Math.round(Number(membros));
      if (!GRUPOS.has(grupo) || !DIA.test(dia || '') || !Number.isFinite(n) || n < 0 || n > 100000)
        return json(res, 400, { erro: 'Confira o grupo, a data e o número de membros.' });
      await pool.query(
        `INSERT INTO grupos_membros (grupo, dia, membros) VALUES ($1, $2, $3)
         ON CONFLICT (grupo, dia) DO UPDATE SET membros = EXCLUDED.membros, criado = now()`, [grupo, dia, n]);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      const id = Number(url.searchParams.get('id'));
      if (!Number.isInteger(id)) return json(res, 400, { erro: 'id' });
      await pool.query('DELETE FROM grupos_membros WHERE id = $1', [id]);
      return json(res, 200, { ok: true });
    }
    return json(res, 405, { erro: 'método' });
  } catch (e) {
    console.error('[grupos]', e.message);
    return json(res, 500, { erro: 'Falha ao salvar.' });
  }
}
