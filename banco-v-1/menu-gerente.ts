// Menu do gerente: CRUD de clientes.
import {
  apagarCliente,
  atualizarCliente,
  buscarCliente,
  cadastrarCliente,
  listarClientes,
  TAMANHO_PAGINA_MAXIMO,
} from "./clientes";
import { lerNumero, lerNumeroOpcional, lerOpcional, lerSenha, lerTexto } from "./entrada";
import { formatarMoeda, formatarTelefone } from "./formatadores";
import type { AtualizacaoCliente, Cliente, FiltroClientes, Gerente } from "./tipos";

const TAMANHO_PAGINA_PADRAO = 5;

function exibirMenu(gerente: Gerente): void {
  console.log("========================");
  console.log(`Gerente: ${gerente.user.nome} (${gerente.matricula})`);
  console.log("1 - Cadastrar cliente");
  console.log("2 - Buscar cliente");
  console.log("3 - Atualizar cliente");
  console.log("4 - Apagar cliente");
  console.log("5 - Listar clientes");
  console.log("0 - Sair da conta");
  console.log("========================");
}

// Nunca mostra a senha.
function exibirCliente(cliente: Cliente): void {
  console.log("-".repeat(50));
  console.log(`Nome: ${cliente.user.nome}`);
  console.log(`E-mail: ${cliente.user.email}`);
  console.log(`Telefone: ${formatarTelefone(cliente.user.telefone)}`);
  console.log(`Agência: ${cliente.agencia}   Conta: ${cliente.conta}`);
  console.log(`Saldo: ${formatarMoeda(cliente.saldoEmCentavos)}`);
  console.log(`Movimentações: ${cliente.operacoes.length}`);
  console.log("-".repeat(50));
}

function lerConta(): string {
  return lerTexto("Número da conta (ex.: 11111-5): ");
}

function telaCadastrar(): void {
  console.log("--- Cadastrar cliente ---");
  const nome = lerTexto("Nome: ");
  const email = lerTexto("E-mail: ");
  const senha = lerSenha("Senha (mínimo 6 caracteres): ");
  const telefone = lerOpcional("Telefone com DDD (Enter para deixar em branco): ") ?? null;

  const resultado = cadastrarCliente({ nome, email, senha, telefone });
  if (!resultado.sucesso) {
    console.log(`Cadastro recusado: ${resultado.motivo}`);
    return;
  }

  console.log("Cliente cadastrado.");
  exibirCliente(resultado.dados);
}

function telaBuscar(): void {
  console.log("--- Buscar cliente ---");
  const resultado = buscarCliente(lerConta());
  if (!resultado.sucesso) {
    console.log(resultado.motivo);
    return;
  }
  exibirCliente(resultado.dados);
}

function telaAtualizar(): void {
  console.log("--- Atualizar cliente ---");
  const busca = buscarCliente(lerConta());
  if (!busca.sucesso) {
    console.log(busca.motivo);
    return;
  }
  const cliente = busca.dados;
  exibirCliente(cliente);
  console.log("Aperte Enter para manter o valor atual.");

  const alteracoes: AtualizacaoCliente = {
    nome: lerOpcional(`Nome [${cliente.user.nome}]: `),
    email: lerOpcional(`E-mail [${cliente.user.email}]: `),
  };

  const senha = lerSenha("Nova senha: ");
  if (senha !== "") {
    alteracoes.senha = senha;
  }

  const telefone = lerOpcional(
    `Telefone [${formatarTelefone(cliente.user.telefone)}] (digite - para apagar): `,
  );
  if (telefone !== undefined) {
    alteracoes.telefone = telefone === "-" ? null : telefone;
  }

  const resultado = atualizarCliente(cliente.conta, alteracoes);
  if (!resultado.sucesso) {
    console.log(`Atualização recusada: ${resultado.motivo}`);
    return;
  }

  console.log("Cliente atualizado.");
  exibirCliente(resultado.dados);
}

function telaApagar(): void {
  console.log("--- Apagar cliente ---");
  const busca = buscarCliente(lerConta());
  if (!busca.sucesso) {
    console.log(busca.motivo);
    return;
  }
  exibirCliente(busca.dados);

  const confirmacao = lerTexto("Digite SIM para apagar este cliente: ");
  if (confirmacao.toUpperCase() !== "SIM") {
    console.log("Nada foi apagado.");
    return;
  }

  const resultado = apagarCliente(busca.dados.conta);
  if (!resultado.sucesso) {
    console.log(`Não foi possível apagar: ${resultado.motivo}`);
    return;
  }
  console.log(`Cliente ${resultado.dados.user.nome} apagado.`);
}

function telaListar(): void {
  console.log("--- Listar clientes ---");
  console.log("Preencha os filtros ou aperte Enter para não filtrar.");
  const filtro: FiltroClientes = {
    nome: lerOpcional("Nome contém: "),
    email: lerOpcional("E-mail contém: "),
    saldoMinimo: lerNumeroOpcional("Saldo mínimo (ex.: 100): "),
    saldoMaximo: lerNumeroOpcional("Saldo máximo (ex.: 1000): "),
  };
  const tamanhoPagina =
    lerNumeroOpcional(
      `Clientes por página (1 a ${TAMANHO_PAGINA_MAXIMO}, Enter = ${TAMANHO_PAGINA_PADRAO}): `,
    ) ?? TAMANHO_PAGINA_PADRAO;

  let pagina = 1;

  while (true) {
    const resultado = listarClientes(filtro, pagina, tamanhoPagina);
    if (!resultado.sucesso) {
      console.log(`Listagem recusada: ${resultado.motivo}`);
      return;
    }
    const dados = resultado.dados;

    if (dados.totalItens === 0) {
      console.log("Nenhum cliente encontrado com esses filtros.");
      return;
    }

    console.log(`Página ${dados.pagina} de ${dados.totalPaginas} (${dados.totalItens} clientes)`);
    for (const cliente of dados.itens) {
      console.log(
        `${cliente.conta} | ${cliente.user.nome} | ${cliente.user.email} | ${formatarMoeda(cliente.saldoEmCentavos)}`,
      );
    }

    if (dados.totalPaginas === 1) {
      return;
    }

    const comando = lerTexto("P = próxima, A = anterior, Enter = voltar ao menu: ").toUpperCase();
    if (comando === "P" && pagina < dados.totalPaginas) {
      pagina++;
    } else if (comando === "A" && pagina > 1) {
      pagina--;
    } else if (comando === "") {
      return;
    } else {
      console.log("Não há página nessa direção.");
    }
  }
}

export function executarMenuGerente(gerente: Gerente): void {
  let opcao: number;

  do {
    exibirMenu(gerente);
    opcao = lerNumero("Digite a opção: ");

    switch (opcao) {
      case 1:
        telaCadastrar();
        break;
      case 2:
        telaBuscar();
        break;
      case 3:
        telaAtualizar();
        break;
      case 4:
        telaApagar();
        break;
      case 5:
        telaListar();
        break;
      case 0:
        break;
      default:
        console.log("Opção inválida. Digite um número de 0 a 5.");
    }
  } while (opcao !== 0);
}
