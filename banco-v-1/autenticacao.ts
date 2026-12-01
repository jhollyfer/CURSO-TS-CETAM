// Regra de negócio do login: descobre quem está entrando e com qual papel.
import { clientes, gerentes } from "./dados";
import type { Resultado, Sessao } from "./tipos";
import { normalizarEmail } from "./validacoes";

export function entrar(email: string, senha: string): Resultado<Sessao> {
  const emailNormalizado = normalizarEmail(email);

  const gerente = gerentes.find(
    (g) => g.user.email === emailNormalizado && g.user.senha === senha,
  );
  if (gerente) {
    return { sucesso: true, dados: { papel: "GERENTE", gerente } };
  }

  const cliente = clientes.find(
    (c) => c.user.email === emailNormalizado && c.user.senha === senha,
  );
  if (cliente) {
    return { sucesso: true, dados: { papel: "CLIENTE", cliente } };
  }

  // Mesma mensagem para e-mail ou senha errados, para não revelar
  // quais e-mails existem no banco.
  return { sucesso: false, motivo: "E-mail ou senha incorretos." };
}
