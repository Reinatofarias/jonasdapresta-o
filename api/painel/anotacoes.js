// Anotações no gráfico: GET ?ini=YYYY-MM-DD&fim=YYYY-MM-DD · POST {dia, texto} · DELETE ?id=
import { db, temBanco, logado, json, lerCorpo } from '../_lib.js';

const DIA = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req, res) {
  if (!logado(req)) return json(res, 401, { erro: 'login' });
  if (!temBanco()) return json(res, 200, { anotacoes: [] });
  const pool = await db();
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET') {
      const ini = url.searchParams.get('ini'), fim = url.searchParams.get('fim');
      if (!DIA.test(ini || '') || !DIA.test(fim || '')) return json(res, 400, { erro: 'período inválido' });
      const { rows } = await pool.query(
        `SELECT id, to_char(dia,'YYYY-MM-DD') AS dia, texto FROM anotacoes WHERE dia >= $1 AND dia <= $2 ORDER BY dia, id`, [ini, fim]);
      return json(res, 200, { anotacoes: rows });
    }
    if (req.method === 'POST') {
      const { dia, texto } = await lerCorpo(req);
      const t = String(texto || '').trim().slice(0, 140);
      if (!DIA.test(dia || '') || !t) return json(res, 400, { erro: 'Informe a data e o texto.' });
      const { rows } = await pool.query('INSERT INTO anotacoes (dia, texto) VALUES ($1, $2) RETURNING id', [dia, t]);
      return json(res, 200, { ok: true, id: rows[0].id });
    }
    if (req.method === 'DELETE') {
      const id = Number(url.searchParams.get('id'));
      if (!Number.isInteger(id)) return json(res, 400, { erro: 'id' });
      await pool.query('DELETE FROM anotacoes WHERE id = $1', [id]);
      return json(res, 200, { ok: true });
    }
    return json(res, 405, { erro: 'método' });
  } catch (e) {
    console.error('[anotacoes]', e.message);
    return json(res, 500, { erro: 'Falha ao salvar.' });
  }
}
