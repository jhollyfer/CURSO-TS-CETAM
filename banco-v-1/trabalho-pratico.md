# Trabalho prático: funções que não dependem de `cliente`

## Contexto

Hoje as funções `sacar`, `depositar` e `visualizarSaldo`, em [modulos.ts](modulos.ts), leem e alteram direto a constante `cliente`, que vem de [constantes.ts](constantes.ts). Por isso elas só funcionam para essa conta, e testar qualquer uma delas sem mexer no cliente de verdade fica complicado.

A `visualizarExtrato` já faz diferente. Ela não importa nada de `cliente`: recebe as operações por parâmetro e trabalha só com o que recebeu.

```ts
export function visualizarExtrato(operacoes: Operacao[]) {
  // usa apenas o que chegou em "operacoes"
}
```

## Objetivo

A ideia é levar `sacar`, `depositar` e `visualizarSaldo` para o mesmo modelo da `visualizarExtrato`. Tudo o que a função usa entra por parâmetro, e tudo o que ela muda sai pelo retorno. Quem pega os dados do `cliente` e entrega para as funções passa a ser o [index.ts](index.ts).

No fim, o `modulos.ts` não pode ter nenhum `import { cliente }`.

## O que precisa ser feito

### `visualizarSaldo`

É a mais simples, então vale começar por ela. A função passa a receber só o saldo, `saldo: number`, e não toca em `cliente`. Ela formata o valor com `formatarMoeda` e mostra no terminal uma mensagem como `Saldo atual: R$ 100,00`. Não devolve nada.

### `depositar`

A função recebe três parâmetros, nesta ordem: o saldo atual da conta (`saldo: number`), o extrato atual (`operacoes: Operacao[]`) e o valor que a pessoa digitou (`valor: number`). Ela não lê nem altera `cliente`, e também não pode alterar a lista `operacoes` que recebeu. Nada de `push`, `splice`, `pop` ou atribuição em posições do array.

Todo depósito, aprovado ou não, gera uma operação com a data e hora atual (`new Date().toISOString()`), o tipo `"DEPOSITO"` e o valor do depósito, positivo.

O depósito é recusado quando o valor não é maior que zero. Isso inclui zero, número negativo e texto, que vira `NaN` ao passar pelo `Number`. Nesse caso a operação ganha o campo `erro` com a mensagem `"Valor de depósito inválido."`, o saldo volta igual ao que chegou e a operação recusada entra no fim de uma lista nova, junto com todas as que já existiam.

Se o valor for maior que zero, o depósito é aprovado: a função devolve o saldo somado ao valor e uma lista nova com a operação no fim, sem o campo `erro`.

Nos dois casos o retorno é um `ResultadoOperacao`.

### `sacar`

Os parâmetros são os mesmos do depósito e na mesma ordem: `saldo`, `operacoes` e `valor`. Valem as mesmas restrições: não mexer em `cliente` e não alterar a lista recebida.

A operação de saque leva a data e hora atual, o tipo `"SAQUE"` e o valor **negativo**. Um saque de `50` fica registrado como `-50`.

As validações continuam as de hoje, na mesma ordem. Primeiro, se o saldo não for maior que zero, o saque é recusado com `"Saldo insuficiente."`. Depois, se o valor for maior que o saldo, é recusado com `"Valor de saque não pode ser maior que saldo."`. Quando o saque é recusado, a operação ganha o campo `erro` com a mensagem do caso, o saldo volta igual e a operação recusada entra no fim de uma lista nova.

Se passar pelas duas validações, a função devolve o saldo menos o valor e uma lista nova com a operação no fim, sem `erro`. Sacar o saldo inteiro é permitido e deixa a conta zerada.

O retorno também é sempre um `ResultadoOperacao`.

### `tipos.ts`

Crie e exporte o tipo `ResultadoOperacao`, com os campos `saldo: number` e `operacoes: Operacao[]`. Os tipos `Operacao` e `Cliente` ficam como estão.

### `index.ts`

O `index.ts` passa a ser o único lugar, fora o `constantes.ts`, que usa `cliente`.

Na opção **1 - Depositar**, ele chama `depositar` com `cliente.saldo`, `cliente.operacoes` e o valor digitado, e guarda o resultado de volta: o `saldo` devolvido vai para `cliente.saldo` e as `operacoes` devolvidas vão para `cliente.operacoes`. A opção **2 - Sacar** funciona do mesmo jeito, chamando `sacar`. Na opção **3 - Ver saldo**, basta chamar `visualizarSaldo(cliente.saldo)`.

### `modulos.ts`

O `import { cliente } from "./constantes"` sai, e entra o import de `ResultadoOperacao` de `./tipos`. A palavra `cliente` não pode aparecer em nenhum lugar do arquivo, nem em comentário. `formatarMoeda` e `visualizarExtrato` ficam como estão.

### `constantes.ts`

Não mexa neste arquivo. A conta continua começando com R$ 100,00 de saldo e o extrato vazio.

## Assinaturas esperadas

```ts
// tipos.ts
export type ResultadoOperacao = {
  saldo: number;
  operacoes: Operacao[];
};

// modulos.ts
export function visualizarSaldo(saldo: number): void
export function depositar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao
export function sacar(saldo: number, operacoes: Operacao[], valor: number): ResultadoOperacao
```

O retorno de `sacar` e `depositar` segue este formato:

```ts
return { saldo: novoSaldo, operacoes: [...operacoes, operacao] };
```

## Ponto para pensar

Se `depositar` fizesse `operacoes.push(operacao)` no parâmetro, o `cliente.operacoes` mudaria mesmo sem o `index.ts` guardar o retorno. Já `saldo = saldo + valor` no parâmetro não muda o `cliente.saldo`. Por que essa diferença existe? E por que é melhor devolver uma lista nova do que usar `push`?

Responda em duas ou três linhas, num comentário no topo do `modulos.ts`.

## Como testar

Rode o programa e siga a sequência abaixo, começando com o saldo inicial de R$ 100,00.

| Passo | Ação | Saldo esperado |
|---|---|---|
| 1 | Ver saldo | R$ 100,00 |
| 2 | Depositar `50` | R$ 150,00 |
| 3 | Sacar `200` (recusado) | R$ 150,00 |
| 4 | Sacar `150` | R$ 0,00 |
| 5 | Depositar `abc` (recusado) | R$ 0,00 |
| 6 | Ver saldo | R$ 0,00 |

Depois rode `pnpm typecheck` e confira se não aparece erro nos arquivos do `banco-v-1`.

## Defesa

Além do código, cada um vai apresentar as mudanças em sala, mostrando o próprio código. São 5 minutos por pessoa, e no final a turma pode fazer perguntas.

A apresentação passa por três partes:

1. **O que mudou.** Para cada função alterada, mostre a assinatura antes e depois e explique o que mudou no comportamento.
2. **Vantagens e desvantagens.** Compare a versão que lia `cliente` direto com a que recebe tudo por parâmetro. Traga pelo menos três vantagens e duas desvantagens, cada uma com um exemplo tirado do seu código.
3. **Por que você decidiu assim.** Explique as escolhas que fez durante o trabalho. Estas perguntas ajudam a guiar:
   1. Por que a ordem dos parâmetros ficou essa?
   2. Por que o saldo e a lista voltam pelo `return`, em vez de serem alterados dentro da função?
   3. Por que criar uma lista nova em vez de usar `push`? Quanto custa essa escolha?
   4. Por que as validações ficaram dentro de `sacar` e `depositar`, e não no `index.ts`?
   5. Que outra solução você chegou a considerar, e por que desistiu dela?

## Critérios de avaliação

| Critério | Peso |
|---|---|
| `modulos.ts` sem nenhuma referência a `cliente` | 20% |
| `sacar` e `depositar` devolvem o saldo e a lista nova certos em todos os casos, sem alterar a lista recebida | 20% |
| `index.ts` atualiza `cliente.saldo` e `cliente.operacoes` com o retorno das funções | 15% |
| Sequência de teste com os saldos esperados | 10% |
| Resposta do "Ponto para pensar" | 5% |
| Defesa: vantagens e desvantagens com exemplos do código | 15% |
| Defesa: justificativa das decisões | 15% |
