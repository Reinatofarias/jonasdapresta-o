// Seguidores do Instagram por dia (lidos no Meta Business): GET · POST {registros: [{dia, novos, anuncios, total}]} · DELETE ?dia=
import { db, temBanco, logado, json, lerCorpo } from '../_lib.js';

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const INICIO = '2026-12-18'; // dia em que as campanhas da Origo começaram a rodar
const vazio = (v) => v === undefined || v === null || v === '';
const inteiro = (v) => (vazio(v) ? NaN : Number(v));
const valido = (n) => Number.isInteger(n) && n >= 0 && n <= 10000000;

export default async function handler(req, res) {
  if (!logado(req)) return json(res, 401, { erro: 'login' });
  if (!temBanco()) return json(res, 200, { inicio: INICIO, registros: [] });
  try {
    const pool = await db();
    if (req.method === 'GET') {
      const { rows } = await pool.query(
        `SELECT to_char(dia,'YYYY-MM-DD') AS dia, novos, anuncios, total FROM seguidores_ig WHERE dia >= $1 ORDER BY dia`, [INICIO]);
      return json(res, 200, { inicio: INICIO, registros: rows });
    }
    if (req.method === 'POST') {
      const { registros } = await lerCorpo(req);
      if (!Array.isArray(registros) || !registros.length || registros.length > 100) return json(res, 400, { erro: 'Nenhum dia informado.' });
      const linhas = registros.map((r) => ({ dia: String(r?.dia || ''), novos: inteiro(r?.novos), anuncios: inteiro(r?.anuncios), total: vazio(r?.total) ? null : inteiro(r.total) }));
      for (const l of linhas) {
        if (!DIA.test(l.dia) || isNaN(new Date(l.dia)) || !valido(l.novos) || !valido(l.anuncios) || (l.total !== null && !valido(l.total)))
          return json(res, 400, { erro: 'Confira a data e os números.' });
        if (l.dia < INICIO) return json(res, 400, { erro: 'A contagem começa em 18/12/2026, início das campanhas.' });
      }
      // um comando só: ou salva todos os dias, ou nenhum. Sem o total, mantém o que já estava registrado.
      await pool.query(
        `INSERT INTO seguidores_ig (dia, novos, anuncios, total)
         SELECT * FROM unnest($1::date[], $2::int[], $3::int[], $4::int[])
         ON CONFLICT (dia) DO UPDATE SET novos = EXCLUDED.novos, anuncios = EXCLUDED.anuncios,
           total = coalesce(EXCLUDED.total, seguidores_ig.total), criado = now()`,
        [linhas.map((l) => l.dia), linhas.map((l) => l.novos), linhas.map((l) => l.anuncios), linhas.map((l) => l.total)]);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      const dia = new URL(req.url, 'http://x').searchParams.get('dia') || '';
      if (!DIA.test(dia)) return json(res, 400, { erro: 'dia' });
      await pool.query('DELETE FROM seguidores_ig WHERE dia = $1', [dia]);
      return json(res, 200, { ok: true });
    }
    return json(res, 405, { erro: 'método' });
  } catch (e) {
    console.error('[seguidores]', e.message);
    return json(res, 500, { erro: 'Falha ao salvar.' });
  }
}
