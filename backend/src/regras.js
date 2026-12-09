// Regras de negócio da biblioteca, em funções puras (sem banco) para facilitar os testes.
import { somarDias, diferencaDias } from './datas.js';

export const PRAZO_DIAS = 7;
export const DIAS_RENOVACAO = 7;
export const MAX_RENOVACOES = 2;
export const MAX_EMPRESTIMOS_ATIVOS = 3;
export const MULTA_POR_DIA_CENTAVOS = 100; // R$ 1,00

export function calcularDataPrevista(dataEmprestimo) {
  return somarDias(dataEmprestimo, PRAZO_DIAS);
}

export function diasDeAtraso(dataPrevista, dataReferencia) {
  return Math.max(0, diferencaDias(dataPrevista, dataReferencia));
}

export function calcularMulta(dataPrevista, dataDevolucao) {
  return diasDeAtraso(dataPrevista, dataDevolucao) * MULTA_POR_DIA_CENTAVOS;
}

export function estaAtrasado(emprestimo, dataReferencia) {
  return !emprestimo.data_devolucao && dataReferencia > emprestimo.data_prevista;
}

/**
 * Verifica se o leitor pode pegar mais um livro.
 * @returns {string|null} motivo do bloqueio, ou null se pode emprestar
 */
export function motivoBloqueioEmprestimo({ ativos, atrasados, multaAbertaCentavos }) {
  if (atrasados > 0) return 'Leitor possui empréstimo em atraso e não pode pegar novos livros.';
  if (multaAbertaCentavos > 0) return 'Leitor possui multa em aberto e não pode pegar novos livros.';
  if (ativos >= MAX_EMPRESTIMOS_ATIVOS)
    return `Leitor já possui ${MAX_EMPRESTIMOS_ATIVOS} empréstimos ativos (limite máximo).`;
  return null;
}

/**
 * Verifica se um empréstimo pode ser renovado.
 * @returns {{permitido: true, novaDataPrevista: string} | {permitido: false, motivo: string}}
 */
export function avaliarRenovacao(emprestimo, dataReferencia) {
  if (emprestimo.data_devolucao) return { permitido: false, motivo: 'Empréstimo já foi devolvido.' };
  if (estaAtrasado(emprestimo, dataReferencia))
    return { permitido: false, motivo: 'Empréstimo atrasado não pode ser renovado.' };
  if (emprestimo.renovacoes >= MAX_RENOVACOES)
    return { permitido: false, motivo: `Limite de ${MAX_RENOVACOES} renovações atingido.` };
  return { permitido: true, novaDataPrevista: somarDias(emprestimo.data_prevista, DIAS_RENOVACAO) };
}
