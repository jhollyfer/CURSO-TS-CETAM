export type Papel = "GERENTE" | "CLIENTE";

export type User = {
  senha: string;
  email: string;
  nome: string;
  telefone?: string | null; // só dígitos, com DDD
  papel: Papel;
};

export type Gerente = {
  user: User;
  matricula: string;
};

// Valores em centavos (números inteiros) para evitar erros de ponto flutuante:
// 0.1 + 0.2 dá 0.30000000000000004, mas 10 + 20 dá exatamente 30.
export type Operacao = {
  data: string;
  tipo: "SAQUE" | "DEPOSITO";
  valorEmCentavos: number; // negativo no saque, positivo no depósito
  saldoAposEmCentavos: number;
};

export type Cliente = {
  user: User;
  agencia: number;
  conta: string;
  saldoEmCentavos: number;
  operacoes: Operacao[];
};

// Toda regra de negócio devolve um Resultado: ou deu certo e traz os dados,
// ou foi recusada e traz o motivo (sem ter alterado nada).
export type Resultado<T> =
  | { sucesso: true; dados: T }
  | { sucesso: false; motivo: string };

// O que o gerente informa para cadastrar um cliente.
export type NovoCliente = {
  nome: string;
  email: string;
  senha: string;
  telefone: string | null;
};

// Na atualização todos os campos são opcionais: o que não vier fica como está.
export type AtualizacaoCliente = Partial<NovoCliente>;

// Filtros da listagem. Campo vazio (undefined) não filtra. Saldos em reais.
export type FiltroClientes = {
  nome?: string;
  email?: string;
  saldoMinimo?: number;
  saldoMaximo?: number;
};

export type Pagina<T> = {
  itens: T[];
  pagina: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
};

// Quem entrou no sistema.
export type Sessao =
  | { papel: "GERENTE"; gerente: Gerente }
  | { papel: "CLIENTE"; cliente: Cliente };
