export type User = {
  senha: string;
  email: string;
  nome: string;
  telefone?: string | null
  papel: 'GERENTE' | 'CLIENTE'
}

export type Gerente = {
  user: User
  matricula: string
}

export type Operacao = {
  data: string;
  tipo: "SAQUE" | "DEPOSITO";
  valor: number;
  erro?: {
    mensagem: string;
  };
};

export type Cliente = {
  user: User;
  agencia: number;
  conta: string;
  saldo: number;
  operacoes: Operacao[];
};
