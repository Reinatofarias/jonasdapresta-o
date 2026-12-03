// Recebe os eventos de medição do site (visualização, clique, tempo, rolagem).
// Não guarda IP nem dados pessoais: só um identificador aleatório do navegador.
import { db, temBanco, lerCorpo } from './_lib.js';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|telegrambot|discordbot|headless|lighthouse|pingdom|uptime|curl|wget|python|axios|node-fetch|go-http/i;
const TIPOS = new Set(['view', 'clique', 'tempo', 'rolagem']);
const corta = (v, n = 120) => (typeof v === 'string' && v ? v.slice(0, n) : null);

function lerUA(ua) {
  const dispositivo = /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|android|iphone/i.test(ua) ? 'Celular' : 'Computador';
  const so = /iphone|ipad|ios/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android' : /windows/i.test(ua) ? 'Windows'
    : /mac os/i.test(ua) ? 'macOS' : /linux/i.test(ua) ? 'Linux' : 'Outro';
  const app = /instagram/i.test(ua) ? 'Instagram' : /fban|fbav|fb_iab/i.test(ua) ? 'Facebook' : /musical_ly|bytedance|tiktok/i.test(ua) ? 'TikTok'
    : /whatsapp/i.test(ua) ? 'WhatsApp' : /threads/i.test(ua) ? 'Threads' : null;
  const navegador = app ? `App ${app}` : /edg\//i.test(ua) ? 'Edge' : /samsungbrowser/i.test(ua) ? 'Samsung Internet'
    : /opr\/|opera/i.test(ua) ? 'Opera' : /firefox|fxios/i.test(ua) ? 'Firefox' : /crios|chrome/i.test(ua) ? 'Chrome'
    : /safari/i.test(ua) ? 'Safari' : 'Outro';
  return { dispositivo, so, navegador, app };
}

function origemDe({ app, ref_host, utm_source }) {
  const s = (utm_source || '').toLowerCase();
  const r = (ref_host || '').toLowerCase();
  if (s) {
    if (/insta|ig/.test(s)) return 'Instagram';
    if (/face|fb/.test(s)) return 'Facebook';
    if (/whats|wa/.test(s)) return 'WhatsApp';
    if (/tiktok|tt/.test(s)) return 'TikTok';
    if (/google/.test(s)) return 'Google';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  if (app) return app;
  if (/instagram/.test(r)) return 'Instagram';
  if (/facebook|fb\.|l\.messenger/.test(r)) return 'Facebook';
  if (/whatsapp|wa\.me|l\.wl\.co/.test(r)) return 'WhatsApp';
  if (/tiktok/.test(r)) return 'TikTok';
  if (/google\./.test(r)) return 'Google';
  if (/bing\.|yahoo\.|duckduckgo/.test(r)) return 'Outros buscadores';
  if (/^t\.co$|twitter|x\.com/.test(r)) return 'X (Twitter)';
  if (/youtube/.test(r)) return 'YouTube';
  if (/beacons\.ai/.test(r)) return 'Beacons';
  if (r && !/jonasdaprestacao/.test(r)) return 'Outros sites';
  return 'Direto (link salvo, WhatsApp, digitado)';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  const ua = req.headers['user-agent'] || '';
  if (!temBanco() || !ua || BOT.test(ua)) { res.statusCode = 204; return res.end(); }

  try {
    const b = await lerCorpo(req);
    const lista = Array.isArray(b.e) ? b.e.slice(0, 20) : [b];
    const u = lerUA(ua);
    const dec = (h) => { try { return h ? decodeURIComponent(h) : null; } catch { return h || null; } };
    const geo = {
      pais: corta(req.headers['x-vercel-ip-country'], 4),
      estado: corta(req.headers['x-vercel-ip-country-region'], 8),
      cidade: corta(dec(req.headers['x-vercel-ip-city']), 80),
    };
    const pool = await db();
    for (const e of lista) {
      if (!e || !TIPOS.has(e.tipo)) continue;
      const base = {
        ref_host: corta(e.ref, 120), utm_source: corta(e.us, 60), app: u.app,
      };
      const valor = Number.isFinite(+e.valor) ? Math.max(0, Math.min(86400, Math.round(+e.valor))) : null;
      await pool.query(
        `INSERT INTO eventos (tipo, alvo, valor, visitante, sessao, novo, pagina, origem, ref_host,
          utm_source, utm_medium, utm_campaign, utm_content, dispositivo, so, navegador, app, idioma, tela,
          pais, estado, cidade, interno)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)`,
        [e.tipo, corta(e.alvo, 60), valor, corta(e.v, 40), corta(e.s, 40), e.novo === true, corta(e.p, 120),
          origemDe(base), base.ref_host, base.utm_source, corta(e.um, 60), corta(e.uc, 100), corta(e.ux, 100),
          u.dispositivo, u.so, u.navegador, u.app, corta(e.lang, 12), corta(e.tela, 12),
          geo.pais, geo.estado, geo.cidade, e.interno === true]
      );
    }
  } catch (err) {
    console.error('[t] falha ao gravar evento', err.message);
  }
  res.statusCode = 204;
  res.end();
}
