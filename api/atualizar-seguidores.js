// Agendado em vercel.json (function privada, sem endereço público)
import { handleSchedule } from '@vercel/schedules';
import { atualizarSeguidores } from './_seguidores.js';

export const POST = handleSchedule(async () => {
  console.log(`[seguidores] ${await atualizarSeguidores()} dia(s) atualizados`);
});
