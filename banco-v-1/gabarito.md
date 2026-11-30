# Guia de estudos do trabalho prático

Na conversa individual sobre o [trabalho prático](trabalho-pratico.md), eu vou pegar uma destas três soluções, que pode ser parecida com a sua ou não, e pedir para você defender. Quero entender se você sabe o que o código faz, por que foi escrito assim e onde ele é fraco.

Não precisa decorar nada. Se você entendeu, responde. E a conversa vai além do código: as soluções são só o ponto de partida para falar dos conceitos que estão por trás delas.

Resolva o trabalho sozinho antes de ler isto.

## O que é igual nas três

O `tipos.ts` ganha o tipo do retorno:

```ts
export type ResultadoOperacao = {
  saldo: number;
  operacoes: Operacao[];
};
```

O `index.ts` passa a ser o dono do `cliente`: entrega os dados para a função e guarda o que voltou.

```ts
case 1: {
  const valor = Number(input("Digite valor para depósito: "));
  const resultado = depositar(cliente.saldo, cliente.operacoes, valor);
  cliente.saldo = resultado.saldo;
  cliente.operacoes = resultado.operacoes;
  break;
}
```

O `sacar` é igual, e o `visualizarSaldo` só recebe o saldo:

```ts
export function visualizarSaldo(saldo: number): void {
  console.log(`Saldo atual: ${formatarMoeda(saldo)}`);
}
```

As três soluções devolvem uma lista nova com `[...operacoes, operacao]` em vez de usar `push`. O motivo é o assunto do "Ponto para pensar": um número vai para a função como cópia, mas uma lista vai como referência. Um `push` no parâmetro mexe na mesma lista que está no `cliente`.

## Solução 1: igual ao original, trocando `push` por `return`

Mantém os mesmos blocos do código antigo. Cada caso monta a sua operação e já devolve o resultado.

```ts
export function sacar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao {
  if (!(saldo > 0)) {
    const operacao: Operacao = {
      data: new Date().toISOString(),
      tipo: "SAQUE",
      valor: -valor,
      erro: { mensagem: "Saldo insuficiente." },
    };
    return { saldo, operacoes: [...operacoes, operacao] };
  }

  if (valor > saldo) {
    const operacao: Operacao = {
      data: new Date().toISOString(),
      tipo: "SAQUE",
      valor: -valor,
      erro: { mensagem: "Valor de saque não pode ser maior que saldo." },
    };
    return { saldo, operacoes: [...operacoes, operacao] };
  }

  const operacao: Operacao = { data: new Date().toISOString(), tipo: "SAQUE", valor: -valor };
  return { saldo: saldo - valor, operacoes: [...operacoes, operacao] };
}

export function depositar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao {
  if (!(valor > 0)) {
    const operacao: Operacao = {
      data: new Date().toISOString(),
      tipo: "DEPOSITO",
      valor,
      erro: { mensagem: "Valor de depósito inválido." },
    };
    return { saldo, operacoes: [...operacoes, operacao] };
  }

  const operacao: Operacao = { data: new Date().toISOString(), tipo: "DEPOSITO", valor };
  return { saldo: saldo + valor, operacoes: [...operacoes, operacao] };
}
```

É fácil de ler e de comparar com o código antigo. O problema é que a operação é montada três vezes no `sacar`: se ela ganhar um campo novo, você precisa lembrar de mudar em todos os lugares.

Vale reparar no `!(valor > 0)`. Com `valor <= 0`, um depósito de `abc` (que vira `NaN`) passaria, porque qualquer comparação com `NaN` dá `false`.

Para pensar: por que esta solução não precisa de `else`? O que acontece se você apagar o `return` do primeiro `if` e sacar 10 de uma conta zerada?

## Solução 2: montar a operação uma vez só

Cria a operação no começo, descobre se tem erro e, se tiver, faz uma cópia com o campo `erro`.

```ts
export function sacar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao {
  const operacao: Operacao = { data: new Date().toISOString(), tipo: "SAQUE", valor: -valor };

  let mensagem = "";
  if (!(saldo > 0)) {
    mensagem = "Saldo insuficiente.";
  } else if (valor > saldo) {
    mensagem = "Valor de saque não pode ser maior que saldo.";
  }

  if (mensagem !== "") {
    const recusada: Operacao = { ...operacao, erro: { mensagem } };
    return { saldo, operacoes: [...operacoes, recusada] };
  }

  return { saldo: saldo - valor, operacoes: [...operacoes, operacao] };
}

export function depositar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao {
  const operacao: Operacao = { data: new Date().toISOString(), tipo: "DEPOSITO", valor };

  if (!(valor > 0)) {
    const recusada: Operacao = { ...operacao, erro: { mensagem: "Valor de depósito inválido." } };
    return { saldo, operacoes: [...operacoes, recusada] };
  }

  return { saldo: saldo + valor, operacoes: [...operacoes, operacao] };
}
```

A operação fica num lugar só, e as regras do saque ficam juntas, numa ordem fácil de ver. Em troca, ela usa uma variável que muda de valor no meio da função e um combinado frágil: string vazia quer dizer "sem erro".

Para pensar: o que muda se você trocar o `else if` por um `if` simples? Por que `mensagem` precisa ser `let`?

## Solução 3: separar quem valida de quem registra

As regras vão para funções próprias, e um `registrar` monta o resultado para os dois casos.

```ts
function validarSaque(saldo: number, valor: number): string | undefined {
  if (!(saldo > 0)) return "Saldo insuficiente.";
  if (valor > saldo) return "Valor de saque não pode ser maior que saldo.";
  return undefined;
}

function validarDeposito(valor: number): string | undefined {
  if (!(valor > 0)) return "Valor de depósito inválido.";
  return undefined;
}

function registrar(
  saldoAtual: number,
  novoSaldo: number,
  operacoes: Operacao[],
  operacao: Operacao,
  erro: string | undefined,
): ResultadoOperacao {
  if (erro !== undefined) {
    const recusada: Operacao = { ...operacao, erro: { mensagem: erro } };
    return { saldo: saldoAtual, operacoes: [...operacoes, recusada] };
  }
  return { saldo: novoSaldo, operacoes: [...operacoes, operacao] };
}

export function sacar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao {
  const operacao: Operacao = { data: new Date().toISOString(), tipo: "SAQUE", valor: -valor };
  return registrar(saldo, saldo - valor, operacoes, operacao, validarSaque(saldo, valor));
}

export function depositar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao {
  const operacao: Operacao = { data: new Date().toISOString(), tipo: "DEPOSITO", valor };
  return registrar(saldo, saldo + valor, operacoes, operacao, validarDeposito(valor));
}
```

Cada função faz uma coisa, dá para testar as regras sozinhas e um Pix entraria só com um `validarPix`. Mas, para entender um saque, você precisa pular entre três funções, e o `registrar` recebe dois números seguidos: se trocar a ordem, o TypeScript não avisa.

Para pensar: por que as validações devolvem `string | undefined` e não `boolean`? Isto é exagero para um arquivo deste tamanho? (As duas respostas valem, se você souber defender.)

## O que ainda está errado nas três

As validações de saque continuam as de antes, então:

- sacar `abc` é aprovado e o saldo vira `NaN`;
- sacar `-50` é aprovado e o saldo **sobe** para 150.

Uma linha resolve: `if (!(valor > 0))` também no saque. Se eu perguntar "qual é o problema do seu código?", essa é uma ótima resposta.

## Para estudar além das soluções

É daqui que vão sair as perguntas mais difíceis da conversa.

- **Valor e referência.** Por que `[1, 2] === [1, 2]` dá `false`? E por que dá para fazer `push` numa lista `const`? Leia [Primitivo, no MDN](https://developer.mozilla.org/pt-BR/docs/Glossary/Primitive).
- **O spread faz cópia rasa.** `{ ...operacao }` cria um objeto novo, mas o `erro` lá dentro continua sendo o mesmo objeto. Teste isso no console. Veja também o [espalhamento no MDN](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Operators/Spread_syntax).
- **Função pura.** `sacar` e `depositar` ainda não são puras: chame duas vezes com os mesmos valores e compare o campo `data`. O que precisaria mudar para elas serem?
- **`Number()` e `NaN`.** Descubra o que `Number("")`, `Number("10,50")` e `Number("abc")` devolvem. O que acontece quando alguém aperta Enter sem digitar nada? Leia sobre [NaN no MDN](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Global_Objects/NaN).
- **Dinheiro e ponto flutuante.** Deposite `0.1` e depois `0.2` e olhe o saldo sem formatar. Pesquise por que sistemas de banco guardam valores em centavos. O [Floating-Point Guide](https://floating-point-gui.de/) explica isso em poucas linhas.
- **Tipos de união.** O que o TypeScript sabe sobre `erro` dentro e fora do `if (erro !== undefined)`? Leia sobre [narrowing no Handbook](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- **Testes.** Agora que as funções recebem tudo por parâmetro, dá para testar sem abrir o menu. Tente:

  ```ts
  // banco-v-1/modulos.test.ts
  import { test } from "node:test";
  import assert from "node:assert/strict";
  import { depositar } from "./modulos";

  test("depósito de 50 numa conta com 100 deixa 150", () => {
    assert.equal(depositar(100, [], 50).saldo, 150);
  });
  ```

  Rode com `pnpm tsx --test banco-v-1/modulos.test.ts`. Depois escreva um teste que prove que `depositar` não altera a lista que recebeu.
