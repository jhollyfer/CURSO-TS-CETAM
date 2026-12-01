// Menu do cliente: saque, depósito, saldo e extrato da própria conta.
import { lerNumero } from "./entrada";
import { formatarData, formatarMoeda } from "./formatadores";
import { depositar, sacar } from "./operacoes";
import type { Cliente, Operacao, Resultado } from "./tipos";

function exibirMenu(cliente: Cliente): void {
  console.log("========================");
  console.log(`Olá, ${cliente.user.nome}!`);
  console.log("1 - Depositar");
  console.log("2 - Sacar");
  console.log("3 - Ver saldo");
  console.log("4 - Ver extrato");
  console.log("0 - Sair da conta");
  console.log("========================");
}

function exibirResultado(resultado: Resultado<Operacao>): void {
  if (!resultado.sucesso) {
    console.log(`Operação recusada: ${resultado.motivo}`);
    return;
  }

  const novoSaldo = formatarMoeda(resultado.dados.saldoAposEmCentavos);
  console.log(`Operação realizada. Novo saldo: ${novoSaldo}`);
}

function exibirSaldo(cliente: Cliente): void {
  console.log(`Agência: ${cliente.agencia}`);
  console.log(`Conta: ${cliente.conta}`);
  console.log(`Saldo atual: ${formatarMoeda(cliente.saldoEmCentavos)}`);
}

// Mostra do mais recente para o mais antigo.
function exibirExtrato(operacoes: Operacao[]): void {
  if (operacoes.length === 0) {
    console.log("Extrato vazio: a conta ainda não teve movimentações.");
    return;
  }

  for (let i = operacoes.length - 1; i >= 0; i--) {
    const operacao = operacoes[i]!;
    console.log("-".repeat(50));
    console.log(`Data: ${formatarData(operacao.data)}`);
    console.log(`Tipo: ${operacao.tipo === "SAQUE" ? "Saque" : "Depósito"}`);
    console.log(`Valor: ${formatarMoeda(operacao.valorEmCentavos)}`);
    console.log(`Saldo após: ${formatarMoeda(operacao.saldoAposEmCentavos)}`);
  }
  console.log("-".repeat(50));
}

export function executarMenuCliente(cliente: Cliente): void {
  let opcao: number;

  do {
    exibirMenu(cliente);
    opcao = lerNumero("Digite a opção: ");

    switch (opcao) {
      case 1:
        exibirResultado(depositar(cliente, lerNumero("Valor do depósito (ex.: 10,50): ")));
        break;
      case 2:
        exibirResultado(sacar(cliente, lerNumero("Valor do saque (ex.: 10,50): ")));
        break;
      case 3:
        exibirSaldo(cliente);
        break;
      case 4:
        exibirExtrato(cliente.operacoes);
        break;
      case 0:
        break;
      default:
        console.log("Opção inválida. Digite um número de 0 a 4.");
    }
  } while (opcao !== 0);
}
