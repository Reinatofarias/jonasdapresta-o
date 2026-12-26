// Agendado em vercel.json (function privada, sem endereço público). O nome fica para não perder o histórico do agendamento.
import { handleSchedule } from '@vercel/schedules';
import { atualizarSeguidores } from './_seguidores.js';
import { atualizarCampanhas } from './_campanhas.js';

export const POST = handleSchedule(async () => {
  // um não depende do outro: se a leitura de um falhar, o outro é gravado mesmo assim
  const r = await Promise.allSettled([atualizarSeguidores(), atualizarCampanhas()]);
  console.log(`[meta] seguidores: ${r[0].value ?? r[0].reason.message} · campanhas: ${r[1].value ?? r[1].reason.message}`);
  const falha = r.find((x) => x.status === 'rejected');
  if (falha) throw falha.reason;
});
