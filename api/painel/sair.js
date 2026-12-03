import { apagarCookie, json } from '../_lib.js';

export default function handler(req, res) {
  return json(res, 200, { ok: true }, { 'Set-Cookie': apagarCookie() });
}
