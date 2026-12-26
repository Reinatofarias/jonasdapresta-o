// Busca os resultados das campanhas da Meta no Origo OS e grava no banco do painel.
import { db } from './_lib.js';
import { INICIO, buscarNoOrigo } from './_origo.js';

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const inteiro = (n) => Number.isInteger(n) && n >= 0;

export async function atualizarCampanhas() {
  const d = await buscarNoOrigo('campanhas');
  const alcance = Object.entries(d.alcance || {});
  const valido = DIA.test(d.de) && Array.isArray(d.conjuntos) && d.conjuntos.length && Array.isArray(d.dias) &&
    d.dias.every((l) => DIA.test(l.dia) && l.dia >= INICIO && l.investimento >= 0 && inteiro(l.impressoes) && inteiro(l.resultados) && inteiro(l.seguidores)) &&
    alcance.every(([, n]) => inteiro(n));
  if (!valido) throw new Error('Resposta inesperada do Origo OS');
  const col = (lista, c) => lista.map((l) => l[c]);
  const cliente = await (await db()).connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query('UPDATE anuncios_conjuntos SET ativo = false');
    await cliente.query(
      `INSERT INTO anuncios_conjuntos (id, nome, campanha, campanha_nome, tipo, ativo)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::boolean[])
       ON CONFLICT (id) DO UPDATE SET nome = EXCLUDED.nome, campanha = EXCLUDED.campanha, campanha_nome = EXCLUDED.campanha_nome, tipo = EXCLUDED.tipo, ativo = EXCLUDED.ativo`,
      ['id', 'nome', 'campanha', 'campanha_nome', 'tipo', 'ativo'].map((c) => col(d.conjuntos, c)));
    // os dias relidos substituem os anteriores: a Meta corrige números recentes
    await cliente.query('DELETE FROM anuncios_dia WHERE dia >= $1', [d.de]);
    await cliente.query(
      `INSERT INTO anuncios_dia (dia, conjunto, investimento, impressoes, resultados, seguidores)
       SELECT * FROM unnest($1::date[], $2::text[], $3::numeric[], $4::int[], $5::int[], $6::int[])`,
      ['dia', 'conjunto', 'investimento', 'impressoes', 'resultados', 'seguidores'].map((c) => col(d.dias, c)));
    await cliente.query('DELETE FROM anuncios_alcance');
    await cliente.query('INSERT INTO anuncios_alcance (chave, pessoas) SELECT * FROM unnest($1::text[], $2::int[])', [alcance.map(([k]) => k), alcance.map(([, n]) => n)]);
    await cliente.query('COMMIT');
  } catch (e) {
    await cliente.query('ROLLBACK');
    throw e;
  } finally {
    cliente.release();
  }
  return d.dias.length;
}
