import { z } from 'zod';
import { HttpError } from './erros.js';

// Middleware: valida req.body / req.query / req.params com um schema zod
export const validar = (schema, origem = 'body') => (req, _res, next) => {
  const resultado = schema.safeParse(req[origem]);
  if (!resultado.success) {
    const detalhes = resultado.error.issues.map((i) => ({
      campo: i.path.join('.') || origem,
      mensagem: i.message,
    }));
    return next(new HttpError(400, 'Dados inválidos.', detalhes));
  }
  req.validado = { ...(req.validado || {}), [origem]: resultado.data };
  next();
};

const texto = (max) => z.string({ required_error: 'Campo obrigatório.' }).trim().min(1, 'Campo obrigatório.').max(max);

export const isbn = z
  .string({ required_error: 'ISBN é obrigatório.' })
  .transform((v) => v.replace(/[-\s]/g, '').toUpperCase())
  .refine((v) => /^(\d{9}[\dX]|\d{13})$/.test(v), 'ISBN deve ter 10 ou 13 dígitos.');

export const idParam = z.object({ id: z.coerce.number().int().positive('ID inválido.') });

export const loginSchema = z.object({
  email: z.string({ required_error: 'E-mail é obrigatório.' }).trim().toLowerCase().email('E-mail inválido.'),
  senha: z.string({ required_error: 'Senha é obrigatória.' }).min(1, 'Senha é obrigatória.'),
});

export const registroSchema = z.object({
  nome: texto(120),
  email: z.string({ required_error: 'E-mail é obrigatório.' }).trim().toLowerCase().email('E-mail inválido.'),
  senha: z.string({ required_error: 'Senha é obrigatória.' }).min(6, 'A senha deve ter pelo menos 6 caracteres.'),
});

export const livroSchema = z.object({
  isbn,
  titulo: texto(255),
  autores: texto(255),
  editora: z.string().trim().max(120).optional().nullable().transform((v) => v || null),
  ano: z.coerce
    .number({ invalid_type_error: 'Ano deve ser um número.' })
    .int('Ano deve ser inteiro.')
    .min(1450, 'Ano inválido.')
    .max(new Date().getFullYear() + 1, 'Ano não pode estar no futuro.')
    .optional()
    .nullable(),
});

export const exemplarSchema = z.object({
  codigo: texto(40),
});

export const exemplarAtualizacaoSchema = z
  .object({ codigo: texto(40).optional(), ativo: z.boolean().optional() })
  .refine((v) => v.codigo !== undefined || v.ativo !== undefined, 'Informe codigo e/ou ativo.');

export const emprestimoSchema = z.object({
  leitor_id: z.coerce.number({ required_error: 'Leitor é obrigatório.' }).int().positive('Leitor inválido.'),
  exemplar_id: z.coerce.number({ required_error: 'Exemplar é obrigatório.' }).int().positive('Exemplar inválido.'),
});

export const filtroEmprestimosSchema = z.object({
  status: z.enum(['ativos', 'atrasados', 'devolvidos', 'todos']).default('ativos'),
  leitor_id: z.coerce.number().int().positive().optional(),
});
