// Regras de negócio do CRUD de clientes (usadas pelo gerente).
// Cadastrar, buscar, atualizar, apagar e listar com filtros e paginação.
import { AGENCIA, clientes, gerentes, sequencia } from "./dados";
import type {
  AtualizacaoCliente,
  Cliente,
  FiltroClientes,
  NovoCliente,
  Pagina,
  Resultado,
} from "./tipos";
import {
  normalizarEmail,
  normalizarTelefone,
  validarEmail,
  validarNome,
  validarSenha,
  validarTelefone,
} from "./validacoes";

export const TAMANHO_PAGINA_MAXIMO = 50;

// Dígito verificador simples: soma dos dígitos, módulo 10.
function digitoVerificador(numero: number): number {
  const soma = String(numero)
    .split("")
    .reduce((total, digito) => total + Number(digito), 0);
  return soma % 10;
}

function gerarConta(): string {
  sequencia.ultimaConta += 1;
  const numero = sequencia.ultimaConta;
  return `${numero}-${digitoVerificador(numero)}`;
}

// O e-mail é o login, então não pode se repetir entre clientes nem gerentes.
function emailEmUso(email: string, contaIgnorada?: string): boolean {
  return (
    gerentes.some((g) => g.user.email === email) ||
    clientes.some((c) => c.user.email === email && c.conta !== contaIgnorada)
  );
}

// Compara sem diferenciar maiúsculas nem acentos: "jose" encontra "José".
function semAcentoMinusculo(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function cadastrarCliente(novo: NovoCliente): Resultado<Cliente> {
  const nome = novo.nome.trim();
  const email = normalizarEmail(novo.email);
  const telefone = novo.telefone ? normalizarTelefone(novo.telefone) : null;

  const motivo =
    validarNome(nome) ??
    validarEmail(email) ??
    validarSenha(novo.senha) ??
    (telefone === null ? null : validarTelefone(telefone));
  if (motivo) {
    return { sucesso: false, motivo };
  }

  if (emailEmUso(email)) {
    return { sucesso: false, motivo: "Já existe um usuário com este e-mail." };
  }

  const cliente: Cliente = {
    agencia: AGENCIA,
    conta: gerarConta(),
    saldoEmCentavos: 0,
    operacoes: [],
    user: { nome, email, senha: novo.senha, telefone, papel: "CLIENTE" },
  };
  clientes.push(cliente);

  return { sucesso: true, dados: cliente };
}

export function buscarCliente(conta: string): Resultado<Cliente> {
  const cliente = clientes.find((c) => c.conta === conta.trim());
  if (!cliente) {
    return { sucesso: false, motivo: `Nenhum cliente com a conta "${conta.trim()}".` };
  }
  return { sucesso: true, dados: cliente };
}

// Valida tudo antes de alterar: se um campo for recusado, nenhum muda.
// Saldo, conta e extrato não mudam por aqui, só por operações.
export function atualizarCliente(
  conta: string,
  alteracoes: AtualizacaoCliente,
): Resultado<Cliente> {
  const busca = buscarCliente(conta);
  if (!busca.sucesso) {
    return busca;
  }
  const cliente = busca.dados;

  const nome = alteracoes.nome?.trim();
  const email = alteracoes.email === undefined ? undefined : normalizarEmail(alteracoes.email);
  const telefone =
    alteracoes.telefone === undefined || alteracoes.telefone === null
      ? alteracoes.telefone
      : normalizarTelefone(alteracoes.telefone);

  const motivo =
    (nome === undefined ? null : validarNome(nome)) ??
    (email === undefined ? null : validarEmail(email)) ??
    (alteracoes.senha === undefined ? null : validarSenha(alteracoes.senha)) ??
    (telefone === undefined || telefone === null ? null : validarTelefone(telefone));
  if (motivo) {
    return { sucesso: false, motivo };
  }

  if (email !== undefined && emailEmUso(email, cliente.conta)) {
    return { sucesso: false, motivo: "Já existe um usuário com este e-mail." };
  }

  if (nome !== undefined) cliente.user.nome = nome;
  if (email !== undefined) cliente.user.email = email;
  if (alteracoes.senha !== undefined) cliente.user.senha = alteracoes.senha;
  if (telefone !== undefined) cliente.user.telefone = telefone;

  return { sucesso: true, dados: cliente };
}

// Só apaga conta zerada, para o dinheiro do cliente não sumir junto.
export function apagarCliente(conta: string): Resultado<Cliente> {
  const busca = buscarCliente(conta);
  if (!busca.sucesso) {
    return busca;
  }
  const cliente = busca.dados;

  if (cliente.saldoEmCentavos !== 0) {
    return {
      sucesso: false,
      motivo: "A conta ainda tem saldo. O cliente precisa sacar tudo antes de ser apagado.",
    };
  }

  clientes.splice(clientes.indexOf(cliente), 1);
  return { sucesso: true, dados: cliente };
}

export function listarClientes(
  filtro: FiltroClientes,
  pagina: number,
  tamanhoPagina: number,
): Resultado<Pagina<Cliente>> {
  if (!Number.isInteger(tamanhoPagina) || tamanhoPagina < 1 || tamanhoPagina > TAMANHO_PAGINA_MAXIMO) {
    return {
      sucesso: false,
      motivo: `O tamanho da página deve ser um número inteiro de 1 a ${TAMANHO_PAGINA_MAXIMO}.`,
    };
  }

  const { saldoMinimo, saldoMaximo } = filtro;
  for (const saldo of [saldoMinimo, saldoMaximo]) {
    if (saldo !== undefined && !Number.isFinite(saldo)) {
      return { sucesso: false, motivo: "Saldo do filtro inválido. Digite um número, como 100 ou 99,90." };
    }
  }
  if (saldoMinimo !== undefined && saldoMaximo !== undefined && saldoMinimo > saldoMaximo) {
    return { sucesso: false, motivo: "O saldo mínimo não pode ser maior que o saldo máximo." };
  }

  const nome = filtro.nome === undefined ? undefined : semAcentoMinusculo(filtro.nome);
  const email = filtro.email === undefined ? undefined : normalizarEmail(filtro.email);
  const minimoEmCentavos = saldoMinimo === undefined ? undefined : Math.round(saldoMinimo * 100);
  const maximoEmCentavos = saldoMaximo === undefined ? undefined : Math.round(saldoMaximo * 100);

  const encontrados = clientes
    .filter((c) => nome === undefined || semAcentoMinusculo(c.user.nome).includes(nome))
    .filter((c) => email === undefined || c.user.email.includes(email))
    .filter((c) => minimoEmCentavos === undefined || c.saldoEmCentavos >= minimoEmCentavos)
    .filter((c) => maximoEmCentavos === undefined || c.saldoEmCentavos <= maximoEmCentavos)
    .sort((a, b) => a.user.nome.localeCompare(b.user.nome, "pt-BR"));

  const totalItens = encontrados.length;
  const totalPaginas = Math.max(1, Math.ceil(totalItens / tamanhoPagina));

  if (!Number.isInteger(pagina) || pagina < 1 || pagina > totalPaginas) {
    return { sucesso: false, motivo: `A página deve ser um número inteiro de 1 a ${totalPaginas}.` };
  }

  const inicio = (pagina - 1) * tamanhoPagina;
  return {
    sucesso: true,
    dados: {
      itens: encontrados.slice(inicio, inicio + tamanhoPagina),
      pagina,
      tamanhoPagina,
      totalItens,
      totalPaginas,
    },
  };
}
