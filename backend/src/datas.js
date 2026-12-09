// Datas trabalhadas como texto 'AAAA-MM-DD' para evitar problemas de fuso horário.

const FUSO = process.env.FUSO_HORARIO || 'America/Sao_Paulo';

export function hoje() {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date());
}

function paraUTC(data) {
  const [a, m, d] = data.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
}

export function somarDias(data, dias) {
  return new Date(paraUTC(data) + dias * 86_400_000).toISOString().slice(0, 10);
}

// Quantos dias de "de" até "ate" (negativo se "ate" vier antes)
export function diferencaDias(de, ate) {
  return Math.round((paraUTC(ate) - paraUTC(de)) / 86_400_000);
}
