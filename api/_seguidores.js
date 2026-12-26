// Busca os seguidores do Instagram no Origo OS (que lê a Meta) e grava no banco do painel.
import { db } from './_lib.js';
import { INICIO, buscarNoOrigo } from './_origo.js';

const valido = (n) => Number.isInteger(n) && n >= 0;

export async function atualizarSeguidores() {
  const d = await buscarNoOrigo('seguidores');
  if (!Array.isArray(d.registros)) throw new Error('Resposta inesperada do Origo OS');
  const linhas = d.registros.filter((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.dia) && l.dia >= INICIO && valido(l.novos) && valido(l.anuncios));
  const pool = await db();
  if (!linhas.length) return 0;
  await pool.query(
    `INSERT INTO seguidores_ig (dia, novos, anuncios, total)
     SELECT * FROM unnest($1::date[], $2::int[], $3::int[], $4::int[])
     ON CONFLICT (dia) DO UPDATE SET novos = EXCLUDED.novos, anuncios = EXCLUDED.anuncios,
       total = coalesce(EXCLUDED.total, seguidores_ig.total), criado = now()`,
    [linhas.map((l) => l.dia), linhas.map((l) => l.novos), linhas.map((l) => l.anuncios), linhas.map((l) => (valido(l.total) ? l.total : null))]);
  // dias depois do último devolvido ainda não fecharam na Meta
  await pool.query('DELETE FROM seguidores_ig WHERE dia > $1', [linhas.map((l) => l.dia).sort().at(-1)]);
  return linhas.length;
}
