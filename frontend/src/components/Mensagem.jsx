// Exibe erro (com detalhes de validação por campo) ou mensagem de sucesso
export default function Mensagem({ erro, sucesso, aoFechar }) {
  if (!erro && !sucesso) return null;
  const tipo = erro ? 'erro' : 'sucesso';
  return (
    <div className={`alerta alerta-${tipo}`} role={erro ? 'alert' : 'status'}>
      <div>
        <strong>{erro ? erro.message || String(erro) : sucesso}</strong>
        {erro?.detalhes?.length > 0 && (
          <ul>
            {erro.detalhes.map((d, i) => (
              <li key={i}>
                <code>{d.campo}</code>: {d.mensagem}
              </li>
            ))}
          </ul>
        )}
      </div>
      {aoFechar && (
        <button className="fechar" onClick={aoFechar} aria-label="Fechar">
          ×
        </button>
      )}
    </div>
  );
}
