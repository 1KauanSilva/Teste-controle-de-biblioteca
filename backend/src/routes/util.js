// Express 4 não captura erros de funções async: este wrapper repassa para o middleware de erro
export const rota = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
