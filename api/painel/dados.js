// Dados agregados do painel. Exige login.
import { db, temBanco, logado, json } from '../_lib.js';

const TZ = 'America/Recife';
const AGRUPA = { hora: 'hour', dia: 'day', semana: 'week', mes: 'month', ano: 'year' };

export default async function handler(req, res) {
  if (!logado(req)) return json(res, 401, { erro: 'login' });
  if (!temBanco()) return json(res, 200, { semBanco: true });

  const url = new URL(req.url, 'http://x');
  const ini = new Date(url.searchParams.get('ini'));
  const fim = new Date(url.searchParams.get('fim'));
  if (isNaN(ini) || isNaN(fim) || fim <= ini) return json(res, 400, { erro: 'período inválido' });
  const unidade = AGRUPA[url.searchParams.get('agrupar')] || 'day';
  const internos = url.searchParams.get('internos') === '1';

  const dur = fim - ini;
  // comparação: por padrão o mesmo número de dias logo antes; o relatório mensal manda o mês anterior inteiro
  const antIniP = new Date(url.searchParams.get('antIni')), antFimP = new Date(url.searchParams.get('antFim'));
  const usaAnt = !isNaN(antIniP) && !isNaN(antFimP) && antFimP > antIniP;
  const iniAnt = usaAnt ? antIniP : new Date(ini - dur);
  const fimAnt = usaAnt ? antFimP : ini;
  const W = `ts >= $1 AND ts < $2 AND (interno = false OR $3::boolean)`;
  const P = [ini.toISOString(), fim.toISOString(), internos];
  const Pant = [iniAnt.toISOString(), fimAnt.toISOString(), internos];

  const resumoSQL = `
    SELECT
      count(*) FILTER (WHERE tipo='view')                         AS visualizacoes,
      count(DISTINCT visitante) FILTER (WHERE tipo='view')        AS visitantes,
      count(DISTINCT sessao) FILTER (WHERE tipo='view')           AS visitas,
      count(*) FILTER (WHERE tipo='clique')                       AS cliques,
      count(DISTINCT visitante) FILTER (WHERE tipo='clique')      AS pessoas_clicaram,
      count(DISTINCT sessao) FILTER (WHERE tipo='clique')         AS visitas_com_clique,
      count(DISTINCT visitante) FILTER (WHERE tipo='view' AND novo) AS novos,
      (SELECT round(avg(LEAST(t, 1800))) FROM (
         SELECT max(valor) t FROM eventos WHERE tipo='tempo' AND ${W} GROUP BY sessao) x) AS tempo_medio
    FROM eventos WHERE ${W}`;

  try {
    const pool = await db();
    const q = (sql, params = P) => pool.query(sql, params).then((r) => r.rows);

    const [resumo, anterior, serie, links, linksSerie, origens, dispositivos, sistemas, navegadores,
      cidades, estados, horas, rolagem, campanhas, primeiro, linksAnt] = await Promise.all([
      q(resumoSQL),
      q(resumoSQL, Pant),
      q(`SELECT date_trunc($4, ts AT TIME ZONE '${TZ}') AS p,
                count(*) FILTER (WHERE tipo='view') AS visualizacoes,
                count(DISTINCT visitante) FILTER (WHERE tipo='view') AS visitantes,
                count(*) FILTER (WHERE tipo='clique') AS cliques
         FROM eventos WHERE ${W} GROUP BY 1 ORDER BY 1`, [...P, unidade]),
      q(`SELECT alvo, count(*) AS cliques, count(DISTINCT visitante) AS pessoas
         FROM eventos WHERE tipo='clique' AND ${W} GROUP BY alvo ORDER BY cliques DESC`),
      q(`SELECT date_trunc($4, ts AT TIME ZONE '${TZ}') AS p, alvo, count(*) AS cliques
         FROM eventos WHERE tipo='clique' AND ${W} GROUP BY 1, 2 ORDER BY 1`, [...P, unidade]),
      q(`SELECT origem, count(DISTINCT visitante) FILTER (WHERE tipo='view') AS visitantes,
                count(*) FILTER (WHERE tipo='clique') AS cliques
         FROM eventos WHERE ${W} GROUP BY origem ORDER BY visitantes DESC`),
      q(`SELECT dispositivo AS nome, count(DISTINCT visitante) AS visitantes FROM eventos
         WHERE tipo='view' AND ${W} GROUP BY 1 ORDER BY 2 DESC`),
      q(`SELECT so AS nome, count(DISTINCT visitante) AS visitantes FROM eventos
         WHERE tipo='view' AND ${W} GROUP BY 1 ORDER BY 2 DESC`),
      q(`SELECT navegador AS nome, count(DISTINCT visitante) AS visitantes FROM eventos
         WHERE tipo='view' AND ${W} GROUP BY 1 ORDER BY 2 DESC LIMIT 8`),
      q(`SELECT coalesce(cidade,'Não identificada') AS cidade, estado, count(DISTINCT visitante) AS visitantes
         FROM eventos WHERE tipo='view' AND ${W} GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 15`),
      q(`SELECT coalesce(estado,'?') AS estado, pais, count(DISTINCT visitante) AS visitantes
         FROM eventos WHERE tipo='view' AND ${W} GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 10`),
      q(`SELECT extract(dow FROM ts AT TIME ZONE '${TZ}')::int AS dia,
                extract(hour FROM ts AT TIME ZONE '${TZ}')::int AS hora, count(*) AS n
         FROM eventos WHERE tipo='view' AND ${W} GROUP BY 1, 2`),
      q(`SELECT max(valor) AS v FROM eventos WHERE tipo='rolagem' AND ${W} GROUP BY sessao`),
      q(`SELECT coalesce(utm_campaign,'(sem campanha)') AS campanha, coalesce(utm_source,'') AS fonte,
                count(DISTINCT visitante) FILTER (WHERE tipo='view') AS visitantes,
                count(*) FILTER (WHERE tipo='clique') AS cliques
         FROM eventos WHERE ${W} AND utm_campaign IS NOT NULL GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 15`),
      q(`SELECT min(ts) AS primeiro FROM eventos`, []),
      q(`SELECT alvo, count(*) AS cliques, count(DISTINCT visitante) AS pessoas
         FROM eventos WHERE tipo='clique' AND ${W} GROUP BY alvo`, Pant),
    ]);

    const faixas = { 25: 0, 50: 0, 75: 0, 100: 0 };
    for (const r of rolagem) for (const f of [25, 50, 75, 100]) if (+r.v >= f) faixas[f]++;

    return json(res, 200, {
      unidade, resumo: resumo[0], anterior: anterior[0], serie, links, linksSerie, origens,
      dispositivos, sistemas, navegadores, cidades, estados, horas,
      rolagem: { sessoes: rolagem.length, faixas }, campanhas, linksAnt, primeiroEvento: primeiro[0]?.primeiro || null,
    });
  } catch (err) {
    console.error('[painel] erro', err.message);
    return json(res, 500, { erro: 'Falha ao consultar os dados.' });
  }
}
