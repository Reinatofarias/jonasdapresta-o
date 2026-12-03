import { senhaConfere, criarCookie, json, lerCorpo } from '../_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { erro: 'método' });
  if (!process.env.PAINEL_SENHA || !process.env.PAINEL_SEGREDO) return json(res, 503, { erro: 'Painel ainda não configurado.' });
  const { senha } = await lerCorpo(req);
  if (!senhaConfere(senha)) {
    await new Promise((r) => setTimeout(r, 900)); // dificulta tentativa e erro
    return json(res, 401, { erro: 'Senha incorreta.' });
  }
  return json(res, 200, { ok: true }, { 'Set-Cookie': criarCookie() });
}
