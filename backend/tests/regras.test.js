// Testes unitários das regras de negócio (não precisam de banco)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularDataPrevista,
  calcularMulta,
  estaAtrasado,
  motivoBloqueioEmprestimo,
  avaliarRenovacao,
} from '../src/regras.js';
import { somarDias, diferencaDias } from '../src/datas.js';

test('prazo de devolução é de 7 dias, inclusive virando o mês', () => {
  assert.equal(calcularDataPrevista('2026-12-01'), '2026-12-08');
  assert.equal(calcularDataPrevista('2026-12-28'), '2027-01-04');
});

test('multa é R$ 1,00 (100 centavos) por dia de atraso', () => {
  assert.equal(calcularMulta('2026-12-08', '2026-12-08'), 0);   // no prazo
  assert.equal(calcularMulta('2026-12-08', '2026-12-05'), 0);   // antecipado
  assert.equal(calcularMulta('2026-12-08', '2026-12-11'), 300); // 3 dias = R$ 3,00
});

test('empréstimo só está atrasado depois da data prevista e se não foi devolvido', () => {
  assert.equal(estaAtrasado({ data_prevista: '2026-12-08', data_devolucao: null }, '2026-12-08'), false);
  assert.equal(estaAtrasado({ data_prevista: '2026-12-08', data_devolucao: null }, '2026-12-09'), true);
  assert.equal(estaAtrasado({ data_prevista: '2026-12-08', data_devolucao: '2026-12-10' }, '2026-12-20'), false);
});

test('leitor com 3 empréstimos ativos não pode pegar outro', () => {
  assert.equal(motivoBloqueioEmprestimo({ ativos: 2, atrasados: 0, multaAbertaCentavos: 0 }), null);
  assert.match(motivoBloqueioEmprestimo({ ativos: 3, atrasados: 0, multaAbertaCentavos: 0 }), /3 empréstimos ativos/);
});

test('leitor com atraso não pode pegar novos livros', () => {
  assert.match(motivoBloqueioEmprestimo({ ativos: 1, atrasados: 1, multaAbertaCentavos: 0 }), /atraso/);
});

test('leitor com multa em aberto não pode pegar novos livros', () => {
  assert.match(motivoBloqueioEmprestimo({ ativos: 0, atrasados: 0, multaAbertaCentavos: 100 }), /multa/);
});

test('renovação soma 7 dias ao prazo atual', () => {
  const r = avaliarRenovacao({ data_prevista: '2026-12-08', data_devolucao: null, renovacoes: 0 }, '2026-12-05');
  assert.deepEqual(r, { permitido: true, novaDataPrevista: '2026-12-15' });
});

test('renovação é permitida no máximo 2 vezes', () => {
  const r = avaliarRenovacao({ data_prevista: '2026-12-22', data_devolucao: null, renovacoes: 2 }, '2026-12-10');
  assert.equal(r.permitido, false);
  assert.match(r.motivo, /2 renovações/);
});

test('empréstimo atrasado não pode ser renovado', () => {
  const r = avaliarRenovacao({ data_prevista: '2026-12-08', data_devolucao: null, renovacoes: 0 }, '2026-12-09');
  assert.equal(r.permitido, false);
  assert.match(r.motivo, /atrasado/);
});

test('empréstimo devolvido não pode ser renovado', () => {
  const r = avaliarRenovacao({ data_prevista: '2026-12-08', data_devolucao: '2026-12-07', renovacoes: 0 }, '2026-12-07');
  assert.equal(r.permitido, false);
});

test('funções de data lidam com anos bissextos', () => {
  assert.equal(somarDias('2028-02-27', 2), '2028-02-29');
  assert.equal(diferencaDias('2028-02-28', '2028-03-01'), 2);
});


test('um único dia de atraso gera multa de R$ 1,00', () => {
  assert.equal(calcularMulta('2026-12-08', '2026-12-09'), 100);
});

test('renovação no último dia do prazo ainda é permitida', () => {
  const r = avaliarRenovacao({ data_prevista: '2026-12-08', data_devolucao: null, renovacoes: 1 }, '2026-12-08');
  assert.deepEqual(r, { permitido: true, novaDataPrevista: '2026-12-15' });
});
