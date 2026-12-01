// Regras de negócio das operações: validam, alteram o cliente e devolvem o resultado.
// Não leem do teclado nem escrevem no console. Quem faz isso são os menus.
import type { Cliente, Operacao, Resultado } from "./tipos";
import { validarValor } from "./validacoes";

function paraCentavos(valor: number): number {
  return Math.round(valor * 100);
}

// Só é chamada para operações aprovadas: altera o saldo uma vez
// e gera exatamente um registro no extrato.
function registrar(
  cliente: Cliente,
  tipo: Operacao["tipo"],
  valorEmCentavos: number,
): Resultado<Operacao> {
  cliente.saldoEmCentavos += valorEmCentavos;

  const operacao: Operacao = {
    data: new Date().toISOString(),
    tipo,
    valorEmCentavos,
    saldoAposEmCentavos: cliente.saldoEmCentavos,
  };
  cliente.operacoes.push(operacao);

  return { sucesso: true, dados: operacao };
}

export function sacar(cliente: Cliente, valor: number): Resultado<Operacao> {
  const motivo = validarValor(valor);
  if (motivo) {
    return { sucesso: false, motivo };
  }

  const centavos = paraCentavos(valor);
  if (centavos > cliente.saldoEmCentavos) {
    return { sucesso: false, motivo: "Saldo insuficiente para este saque." };
  }

  return registrar(cliente, "SAQUE", -centavos);
}

export function depositar(cliente: Cliente, valor: number): Resultado<Operacao> {
  const motivo = validarValor(valor);
  if (motivo) {
    return { sucesso: false, motivo };
  }

  const centavos = paraCentavos(valor);
  if (!Number.isSafeInteger(cliente.saldoEmCentavos + centavos)) {
    return { sucesso: false, motivo: "O saldo ficaria grande demais." };
  }

  return registrar(cliente, "DEPOSITO", centavos);
}
