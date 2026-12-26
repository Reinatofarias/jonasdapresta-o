// Lê a Meta através do Origo OS. O token identifica este projeto na Vercel; não há senha guardada.
import { getVercelOidcToken } from '@vercel/oidc';

export const INICIO = '2026-12-18'; // dia em que as campanhas da Origo começaram a rodar
const ORIGEM = process.env.ORIGO_ORIGEM || 'https://os.origocompany.org/api/metricas';

export async function buscarNoOrigo(caminho) {
  const r = await fetch(`${ORIGEM}/${caminho}?desde=${INICIO}`, {
    headers: { Authorization: `Bearer ${await getVercelOidcToken()}` }, redirect: 'error', signal: AbortSignal.timeout(45000),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw new Error(d?.erro || `Origo OS respondeu ${r.status}`);
  return d;
}
