# Gabarito do trabalho prático: três jeitos de resolver

Este arquivo é para estudar depois de entregar o [trabalho prático](trabalho-pratico.md). Se você ainda não tentou resolver sozinho, feche e volte mais tarde. Ler a resposta antes de quebrar a cabeça rende bem menos.

Não existe uma resposta única. Mostro três soluções que funcionam, cada uma com um estilo diferente. As três passam na sequência de teste do enunciado e no `pnpm typecheck`. O que muda é como o código está organizado, e é justamente isso que vocês vão precisar defender na exposição.

Para cada solução eu mostro o código, explico linha a linha o que importa, comento o que ela tem de bom e de ruim e no fim respondo às perguntas da defesa do jeito que eu responderia.

## Antes das soluções: o que é igual nas três

Algumas partes não mudam de uma solução para outra, porque o enunciado já diz exatamente como devem ficar.

### O tipo `ResultadoOperacao`

Em [tipos.ts](tipos.ts), acrescente no final:

```ts
export type ResultadoOperacao = {
  saldo: number;
  operacoes: Operacao[];
};
```

Esse tipo existe porque as funções agora precisam devolver duas coisas ao mesmo tempo: o saldo novo e a lista nova. Uma função em TypeScript só tem um `return`, então juntamos as duas num objeto. Dar nome a esse objeto ajuda quem lê a assinatura: `ResultadoOperacao` diz muito mais do que `{ saldo: number; operacoes: Operacao[] }` repetido em todo lugar.

### O `index.ts`

O `index.ts` passa a ser o dono do `cliente`. Ele entrega os dados para a função, recebe o resultado e guarda de volta:

```ts
import { input } from "#core/input.ts";
import { cliente } from "./constantes";
import { depositar, sacar, visualizarSaldo } from "./modulos";

let opcao: number;

do {
  console.log("========================");
  console.log("1 - Depositar");
  console.log("2 - Sacar");
  console.log("3 - Ver saldo");
  console.log("4 - Ver extrato");
  console.log("0 - Sair");
  console.log("========================");
  opcao = Number(input("Digite opção: "));

  switch (opcao) {
    case 1: {
      const valor = Number(input("Digite valor para depósito: "));
      const resultado = depositar(cliente.saldo, cliente.operacoes, valor);
      cliente.saldo = resultado.saldo;
      cliente.operacoes = resultado.operacoes;
      break;
    }
    case 2: {
      const valor = Number(input("Digite valor para saque: "));
      const resultado = sacar(cliente.saldo, cliente.operacoes, valor);
      cliente.saldo = resultado.saldo;
      cliente.operacoes = resultado.operacoes;
      break;
    }
    case 3:
      visualizarSaldo(cliente.saldo);
      break;
    default:
      console.log("Opção inválida. Tente novamente.");
  }
} while (opcao !== 0);
```

Dois detalhes que costumam passar batido:

1. **O `import { cliente }` agora mora aqui.** Antes ele estava no `modulos.ts`. Quem precisa saber que existe um cliente é o programa principal, não as funções de conta.
2. **As chaves `{ }` em volta do `case 1` e do `case 2`.** Sem elas, as duas variáveis `valor` estariam no mesmo bloco do `switch` e o TypeScript reclamaria que `valor` foi declarada duas vezes. Com as chaves, cada `case` tem o seu próprio espaço. A versão original fugia disso usando nomes diferentes (`d` e `s`), o que funciona, mas deixa o código mais difícil de ler.

Se você esquecer as linhas `cliente.saldo = resultado.saldo` e `cliente.operacoes = resultado.operacoes`, o programa roda sem erro nenhum, mas o saldo nunca muda. É o erro mais comum deste trabalho. A função fez a conta certa, só que ninguém guardou o resultado.

### `visualizarSaldo`

Essa é curta em qualquer solução:

```ts
export function visualizarSaldo(saldo: number): void {
  console.log(`Saldo atual: ${formatarMoeda(saldo)}`);
}
```

Recebe o número, formata e mostra. Não precisa saber de onde o número veio.

### A resposta do "Ponto para pensar"

Vai no topo do `modulos.ts`. Atenção: o arquivo não pode ter a palavra `cliente` em lugar nenhum, nem em comentário. Por isso a resposta fala em "index.ts":

```ts
// Ponto para pensar: number é tipo primitivo e é passado por cópia; mudar "saldo" dentro
// da função muda só a cópia local. Array é objeto e é passado por referência: "push" altera a
// mesma lista que o index.ts guarda. Devolver uma lista nova deixa explícito no index.ts o que
// mudou e evita efeito colateral escondido.
```

Vale a pena entender isso de verdade, e não só copiar. Faça este teste no console:

```ts
function mudaNumero(n: number) {
  n = n + 1;
}
function mudaLista(lista: number[]) {
  lista.push(99);
}

let x = 10;
let y = [1, 2];
mudaNumero(x);
mudaLista(y);
console.log(x); // 10, não mudou
console.log(y); // [1, 2, 99], mudou
```

Quando você passa `x`, a função recebe uma cópia do 10. Quando passa `y`, ela recebe o endereço da mesma lista que está lá fora. Se a função mexe nesse endereço, mexe na lista de todo mundo.

### O truque do `[...operacoes, operacao]`

As três soluções terminam com algo assim:

```ts
return { saldo: novoSaldo, operacoes: [...operacoes, operacao] };
```

O `...` (spread) espalha os itens da lista antiga dentro de uma lista nova, e a operação nova entra no final. A lista recebida continua do jeito que chegou. Quem decide se a lista nova substitui a velha é o `index.ts`.

Compare:

```ts
operacoes.push(operacao);              // altera a lista que veio de fora
const nova = [...operacoes, operacao]; // cria outra lista, a de fora fica igual
```

O custo é que, a cada operação, a lista inteira é copiada. Para o extrato de uma conta isso não pesa nada. Para uma lista de milhões de itens, num laço, aí precisaria pensar melhor.

---

## Solução 1: seguir o original e só trocar o `push` pelo `return`

A ideia aqui é mexer o mínimo possível. O `sacar` original já tinha um bloco para cada situação (saldo zerado, valor maior que o saldo, sucesso). Mantemos os mesmos blocos e só mudamos duas coisas: no lugar de `cliente.saldo` usamos o parâmetro `saldo`, e no lugar de `cliente.operacoes.push(...)` devolvemos uma lista nova.

```ts
import type { Operacao, ResultadoOperacao } from "./tipos";

export function sacar(
  saldo: number,
  operacoes: Operacao[],
  valor: number,
): ResultadoOperacao {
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

  const operacao: Operacao = {
    data: new Date().toISOString(),
    tipo: "SAQUE",
    valor: -valor,
  };
  return { saldo: saldo - valor, operacoes: [...operacoes, operacao] };
}

export function depositar(
  saldo: number,
  operacoes: Operacao[],
  valor: number,
): ResultadoOperacao {
  if (!(valor > 0)) {
    const operacao: Operacao = {
      data: new Date().toISOString(),
      tipo: "DEPOSITO",
      valor,
      erro: { mensagem: "Valor de depósito inválido." },
    };
    return { saldo, operacoes: [...operacoes, operacao] };
  }

  const operacao: Operacao = {
    data: new Date().toISOString(),
    tipo: "DEPOSITO",
    valor,
  };
  return { saldo: saldo + valor, operacoes: [...operacoes, operacao] };
}
```

### Lendo com calma

**`if (!(saldo > 0))`, e não `if (saldo <= 0)`.** Parece a mesma coisa, mas não é. Se `saldo` for `NaN`, `saldo <= 0` dá `false` e `saldo > 0` também dá `false`. Escrevendo "não é maior que zero", o `NaN` cai na recusa. No `depositar` isso faz diferença de verdade: se o aluno digitar `abc`, o `Number("abc")` vira `NaN`, e com `!(valor > 0)` o depósito é recusado como o enunciado pede.

**`return { saldo, operacoes: [...] }`.** Esse `{ saldo }` sozinho é um atalho do JavaScript para `{ saldo: saldo }`. Na recusa devolvemos o mesmo saldo que chegou, sem mexer.

**Cada `return` encerra a função.** É o que se chama de retorno antecipado: assim que uma validação falha, a função devolve o resultado e sai. Não precisa de `else`. Quem chega na última parte do código já sabe que passou por todas as validações.

**O depósito ficou com dois blocos, e não três.** O original tinha `if (valor > 0)` e depois `if (!(valor > 0))`. O segundo `if` é sempre o contrário do primeiro, então ele não é necessário: se a função não saiu no primeiro, a condição contrária já é verdadeira. Aqui invertemos a ordem (primeiro a recusa, depois o sucesso) para ficar igual ao `sacar`.

### Pontos fortes

- É a mais parecida com o código que já existia. Quem revisar consegue comparar antes e depois bloco a bloco.
- Cada situação fica isolada. Para entender o caso "saldo insuficiente", basta ler um bloco.
- Não tem nenhum conceito novo além do spread.

### Pontos fracos

- O objeto da operação é montado três vezes no `sacar`. Se amanhã a operação ganhar um campo novo (um `id`, por exemplo), vai ser preciso lembrar de acrescentar nos três lugares. Esquecer um é questão de tempo.
- O `new Date().toISOString()` também se repete. Não é grave, mas é o tipo de repetição que cresce.

---

## Solução 2: montar a operação uma vez e só anexar o erro quando precisar

Olhando a solução 1, dá para perceber que as três operações do `sacar` são quase iguais. A única diferença é que algumas têm o campo `erro`. Então montamos a operação uma vez só, no começo, decidimos qual é a mensagem de erro (se houver) e, no fim, criamos a versão recusada ou não.

```ts
import type { Operacao, ResultadoOperacao } from "./tipos";

export function sacar(
  saldo: number,
  operacoes: Operacao[],
  valor: number,
): ResultadoOperacao {
  const operacao: Operacao = {
    data: new Date().toISOString(),
    tipo: "SAQUE",
    valor: -valor,
  };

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

export function depositar(
  saldo: number,
  operacoes: Operacao[],
  valor: number,
): ResultadoOperacao {
  const operacao: Operacao = {
    data: new Date().toISOString(),
    tipo: "DEPOSITO",
    valor,
  };

  if (!(valor > 0)) {
    const recusada: Operacao = {
      ...operacao,
      erro: { mensagem: "Valor de depósito inválido." },
    };
    return { saldo, operacoes: [...operacoes, recusada] };
  }

  return { saldo: saldo + valor, operacoes: [...operacoes, operacao] };
}
```

### Lendo com calma

**O spread também funciona com objetos.** `{ ...operacao, erro: { mensagem } }` copia todos os campos de `operacao` (data, tipo, valor) para um objeto novo e acrescenta o `erro`. A `operacao` original continua sem erro. É a mesma ideia da lista: não alteramos o que já existe, criamos outro.

**`erro: { mensagem }`** é de novo o atalho, igual a `erro: { mensagem: mensagem }`.

**`if` e `else if` deixam a ordem das validações escrita no código.** O enunciado pede que o "saldo insuficiente" seja verificado antes do "valor maior que o saldo". Com `else if`, se a primeira condição já pegou, a segunda nem é testada. Experimente trocar o `else if` por um `if` simples e sacar de uma conta zerada: as duas condições seriam verdadeiras e a segunda mensagem sobrescreveria a primeira. A mensagem certa seria perdida.

**A string vazia como sinal de "deu tudo certo".** A variável `mensagem` começa vazia. Se continuar vazia depois das validações, nenhuma falhou. Funciona, mas é uma convenção que você precisa lembrar. Se alguém um dia escrever `mensagem = ""` por engano numa validação, o saque passa.

### Pontos fortes

- A operação é montada uma vez. Um campo novo entra num lugar só.
- As regras do saque ficam juntas, num trecho de quatro linhas. Fica fácil ver todas de uma vez e a ordem em que são testadas.
- A função tem só dois caminhos de saída: recusou ou aprovou.

### Pontos fracos

- Usa `let`, uma variável que muda de valor no meio da função. Quanto mais variáveis mudam, mais coisas você precisa acompanhar na cabeça enquanto lê.
- A string vazia funciona como um sinal combinado, mas nada no tipo obriga ninguém a respeitar isso.
- O `sacar` e o `depositar` continuam com o mesmo final (`recusada`, `return`, `return`) repetido.

---

## Solução 3: separar quem valida de quem registra

Agora repare que `sacar` e `depositar`, na solução 2, fazem sempre as mesmas três coisas: montam a operação, descobrem se tem erro e devolvem o resultado. A única coisa que muda entre eles são as regras. Então separamos cada parte numa função pequena.

```ts
import type { Operacao, ResultadoOperacao } from "./tipos";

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

export function sacar(
  saldo: number,
  operacoes: Operacao[],
  valor: number,
): ResultadoOperacao {
  const operacao: Operacao = {
    data: new Date().toISOString(),
    tipo: "SAQUE",
    valor: -valor,
  };
  return registrar(
    saldo,
    saldo - valor,
    operacoes,
    operacao,
    validarSaque(saldo, valor),
  );
}

export function depositar(
  saldo: number,
  operacoes: Operacao[],
  valor: number,
): ResultadoOperacao {
  const operacao: Operacao = {
    data: new Date().toISOString(),
    tipo: "DEPOSITO",
    valor,
  };
  return registrar(
    saldo,
    saldo + valor,
    operacoes,
    operacao,
    validarDeposito(valor),
  );
}
```

### Lendo com calma

**`string | undefined`.** O retorno de `validarSaque` pode ser um texto (a mensagem de erro) ou `undefined` (nenhum erro). Esse `|` é uma união de tipos: o valor é uma coisa ou outra. É mais honesto que a string vazia da solução 2, porque o próprio tipo diz que "não ter erro" é uma possibilidade, e o TypeScript obriga a tratar os dois casos.

**As funções de validação não sabem nada de operação nem de lista.** Elas recebem números e respondem "pode" ou "não pode, por causa disso". Com isso dá para testar as regras sozinhas:

```ts
validarSaque(0, 10);   // "Saldo insuficiente."
validarSaque(100, 200); // "Valor de saque não pode ser maior que saldo."
validarSaque(100, 100); // undefined, pode sacar o saldo inteiro
```

**As validações não têm `export`.** Só `sacar`, `depositar`, `visualizarSaldo`, `formatarMoeda` e `visualizarExtrato` saem do arquivo. As outras são peças internas. Quem usa o módulo não precisa saber que elas existem.

**`registrar` recebe o saldo atual e o novo.** Ele não sabe se a operação é saque ou depósito, e por isso não sabe fazer a conta. Quem sabe é o `sacar` (que passa `saldo - valor`) e o `depositar` (que passa `saldo + valor`). O `registrar` só escolhe qual dos dois saldos devolver.

### Pontos fortes

- Cada função faz uma coisa só. A regra de negócio fica em `validarSaque` e `validarDeposito`, a montagem do resultado fica em `registrar`.
- Para criar uma operação nova (um Pix, por exemplo, que está nas evoluções do [readme](readme.md)), basta escrever um `validarPix` e reaproveitar o `registrar`.
- As regras podem ser testadas sem montar operação nem lista.

### Pontos fracos

- São mais funções para quem chega no código pela primeira vez. Para entender um saque, é preciso pular entre três lugares.
- `registrar` tem cinco parâmetros, e dois deles são números seguidos (`saldoAtual`, `novoSaldo`). Trocar a ordem sem querer não dá erro de tipo, só dá um resultado errado.
- O `saldo - valor` é calculado mesmo quando o saque vai ser recusado. Aqui não faz mal, porque o valor é jogado fora, mas em uma operação cara seria um desperdício.

---

## Comparando as três lado a lado

| | Solução 1 | Solução 2 | Solução 3 |
|---|---|---|---|
| Parecida com o original | muito | média | pouco |
| Onde a operação é montada | uma vez por caso | uma vez | uma vez |
| Onde estão as regras | espalhadas nos `if` | juntas, num `if / else if` | numa função própria |
| Variável que muda de valor | nenhuma | `mensagem` | nenhuma |
| Fácil de testar a regra sozinha | não | não | sim |
| Fácil de ler para quem está começando | sim | sim | dá mais trabalho |

Nenhuma é a "certa". Para um arquivo deste tamanho, a solução 1 resolve bem. Quando o sistema cresce e aparecem Pix, TED e financiamento, a solução 3 começa a compensar. A solução 2 fica no meio do caminho.

## Respondendo às perguntas da defesa

As respostas abaixo servem de referência. Na exposição, use exemplos do seu próprio código.

**1. Por que a ordem dos parâmetros ficou essa?**
Primeiro vem o estado da conta (`saldo`, `operacoes`) e depois o que o usuário digitou (`valor`). As três funções começam pelo saldo, então quem chama não precisa decorar uma ordem diferente para cada uma. Repare também em `visualizarSaldo(saldo)`: o saldo continua sendo o primeiro.

**2. Por que o saldo e a lista voltam pelo `return`?**
Porque assim a função não depende de nada que esteja fora dela. Ela recebe valores e devolve valores. Você consegue chamar `depositar(0, [], 50)` em qualquer lugar e sabe o que vai sair, sem precisar de um `cliente` existindo. E quem decide se o resultado vale é o `index.ts`, que fica responsável por guardar.

**3. Por que criar uma lista nova em vez de usar `push`? Qual é o custo?**
O `push` altera a lista de quem chamou, mesmo que essa pessoa não tenha guardado o retorno. Isso faz a função ter um efeito escondido. Com a lista nova, a única forma de o extrato mudar é o `index.ts` fazer `cliente.operacoes = resultado.operacoes`. O custo é copiar a lista inteira a cada operação, o que gasta mais memória e tempo. Para o extrato de uma conta, é irrelevante.

**4. Por que as validações ficaram dentro de `sacar` e `depositar`, e não no `index.ts`?**
Porque a regra pertence ao saque, não ao menu. Se a validação estivesse no `index.ts`, qualquer outro lugar que chamasse `sacar` (um teste, uma tela nova, um Pix que saca da conta) poderia passar um valor inválido sem ninguém perceber. Do jeito que está, não tem como chamar `sacar` sem passar pelas regras.

**5. Que outra solução foi considerada e por que foi descartada?**
Aqui cada um responde com o próprio caminho. Exemplos que servem: "pensei em manter o `push` e só devolver o saldo, mas aí a lista continuaria sendo alterada por fora"; "pensei em separar as validações numa função como na solução 3, mas para três regras achei que a leitura ficaria mais difícil"; "pensei em devolver um array `[saldo, operacoes]` em vez de um objeto, mas `resultado[0]` não diz o que é, e `resultado.saldo` diz".

## Desvantagens que continuam nas três soluções

O enunciado pediu para manter as validações que já existiam no saque. Com isso, duas situações ainda passam:

- **Sacar `abc`.** `Number("abc")` vira `NaN`. O teste `valor > saldo` com `NaN` dá `false`, então o saque é aprovado e o saldo vira `NaN`. Depois disso, toda conta com esse saldo vira `NaN` também.
- **Sacar `-50`.** `-50 > 100` é `false`, então o saque é aprovado. Só que `100 - (-50)` dá `150`. O saque fez o saldo subir.

Os dois problemas se resolvem com uma linha a mais no saque, igual à do depósito:

```ts
if (!(valor > 0)) return "Valor de saque inválido.";
```

Não fizemos isso no trabalho porque o enunciado pedia para manter as validações de hoje. Mas é um ótimo exemplo para a parte de desvantagens da defesa: mostra que separar a função de `cliente` não corrige sozinho os erros de regra que já existiam.

## Erros que mais aparecem

- Esquecer de guardar o retorno no `index.ts`. O programa não quebra, só não muda o saldo.
- Deixar a palavra `cliente` num comentário do `modulos.ts`. O requisito diz "nenhuma ocorrência", e comentário conta.
- Usar `operacoes.push(operacao)` e depois `return { saldo, operacoes }`. O retorno está certo, mas a lista recebida foi alterada do mesmo jeito.
- Registrar o saque com valor positivo. O enunciado pede `-50` para um saque de `50`.
- Trocar o `else if` por dois `if` na solução 2, o que faz a segunda mensagem sobrescrever a primeira.
- Escrever `valor <= 0` no depósito. Com `abc`, o `NaN <= 0` dá `false` e o depósito de `NaN` é aprovado.
