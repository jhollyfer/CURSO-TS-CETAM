// Dados em memória: o estado do banco enquanto o programa está aberto.
// Os usuários abaixo são de exemplo, para conseguir entrar no sistema.
import type { Cliente, Gerente } from "./tipos";

export const AGENCIA = 3740;

export const gerentes: Gerente[] = [
  {
    matricula: "G0001",
    user: {
      nome: "Gerente Exemplo",
      email: "gerente@banco.com",
      senha: "123456",
      papel: "GERENTE",
    },
  },
];

export const clientes: Cliente[] = [
  {
    agencia: AGENCIA,
    conta: "11111-5",
    saldoEmCentavos: 10000, // R$ 100,00
    operacoes: [],
    user: {
      nome: "Ana Souza",
      email: "ana@email.com",
      senha: "123456",
      telefone: "92991234567",
      papel: "CLIENTE",
    },
  },
  {
    agencia: AGENCIA,
    conta: "11112-6",
    saldoEmCentavos: 0,
    operacoes: [],
    user: {
      nome: "Bruno Lima",
      email: "bruno@email.com",
      senha: "123456",
      telefone: null,
      papel: "CLIENTE",
    },
  },
  {
    agencia: AGENCIA,
    conta: "11113-7",
    saldoEmCentavos: 250050, // R$ 2.500,50
    operacoes: [],
    user: {
      nome: "Carla Mendes",
      email: "carla@email.com",
      senha: "123456",
      telefone: "9233334444",
      papel: "CLIENTE",
    },
  },
];

// Último número de conta usado. Só cresce, para uma conta apagada
// nunca ter o número reaproveitado por outro cliente.
export const sequencia = { ultimaConta: 11113 };
