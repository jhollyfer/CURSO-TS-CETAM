# Guia de estudos: três soluções para defender

Este guia serve para vocês se prepararem para a conversa individual sobre o [trabalho prático](trabalho-pratico.md).

## Como vai ser a conversa

Vai ser um papo de um para um, comigo. Eu escolho uma das três soluções deste guia, que pode ser parecida com a sua ou não, e peço que você defenda essa solução. Quero ouvir:

- o que o código faz, trecho por trecho;
- por que ele foi escrito desse jeito, e não de outro;
- onde ele é bom e onde ele é fraco;
- como ele se compara com as outras duas soluções.

Não adianta decorar. Eu vou perguntar coisas como "e se eu apagar essa linha?" ou "por que aqui é `let` e ali é `const`?". Quem entendeu o código responde na hora. Quem decorou trava.

Não existe solução certa entre as três. Todas funcionam, passam na sequência de teste e no `pnpm typecheck`. Se eu te der a solução de que você menos gosta, está tudo bem dizer isso, desde que explique o porquê. Saber apontar o defeito de um código também conta como defesa.

## Como estudar este guia

1. Resolva o trabalho sozinho antes. Ler a resposta antes de tentar rende bem menos.
2. Para cada solução, copie o código para o seu `modulos.ts`, rode o programa e faça a sequência de teste do enunciado.
3. Faça os experimentos de cada seção. Eles mostram o que quebra quando uma decisão é desfeita, e é exatamente sobre isso que eu vou perguntar.
4. Tente responder às perguntas de cada solução em voz alta, sem olhar o guia. Depois confira o que uma boa resposta precisa mostrar.

## A base que as três soluções têm em comum

Antes de olhar as soluções, entenda estas partes. Elas aparecem nas três e podem cair em qualquer conversa.

### O tipo `ResultadoOperacao`

Em [tipos.ts](tipos.ts):

```ts
export type ResultadoOperacao = {
  saldo: number;
  operacoes: Operacao[];
};
```

As funções agora devolvem duas coisas: o saldo novo e a lista nova. Como uma função só tem um `return`, as duas vão juntas num objeto. Dar nome a esse objeto deixa a assinatura mais fácil de ler do que repetir `{ saldo: number; operacoes: Operacao[] }` em todo lugar.

### O `index.ts`

```ts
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
```

O `import { cliente }` sai do `modulos.ts` e vem para cá. O `index.ts` entrega os dados para a função, recebe o resultado e guarda de volta.

As chaves `{ }` em volta de cada `case` dão a cada um o seu próprio bloco. Sem elas, as duas variáveis `valor` estariam no mesmo bloco do `switch` e o TypeScript reclamaria que `valor` foi declarada duas vezes.

### `visualizarSaldo`

```ts
export function visualizarSaldo(saldo: number): void {
  console.log(`Saldo atual: ${formatarMoeda(saldo)}`);
}
```

### Primitivo por cópia, lista por referência

Esse é o assunto do "Ponto para pensar" e cai em toda conversa. Rode este código:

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

Quando você passa `x`, a função recebe uma cópia do número 10. Quando passa `y`, ela recebe uma referência para a mesma lista que está do lado de fora. Se a função mexe nessa lista, mexe na lista de quem chamou.

Por isso as três soluções terminam com:

```ts
return { saldo: novoSaldo, operacoes: [...operacoes, operacao] };
```

O `...` (spread) espalha os itens da lista antiga dentro de uma lista nova, e a operação nova entra no final. A lista recebida fica do jeito que chegou. O custo é copiar a lista inteira a cada operação. No extrato de uma conta isso não pesa nada, mas numa lista com milhões de itens, dentro de um laço, pesaria.

Uma resposta possível para o comentário no topo do `modulos.ts`, sem usar a palavra `cliente`:

```ts
// Ponto para pensar: number é tipo primitivo e é passado por cópia; mudar "saldo" dentro
// da função muda só a cópia local. Array é objeto e é passado por referência: "push" altera a
// mesma lista que o index.ts guarda. Devolver uma lista nova deixa explícito no index.ts o que
// mudou e evita efeito colateral escondido.
```

---

## Solução 1: seguir o original e trocar o `push` pelo `return`

### A ideia

Mexer o mínimo possível. O `sacar` original já tinha um bloco para cada situação: saldo zerado, valor maior que o saldo e sucesso. A solução mantém os mesmos blocos e só troca duas coisas. No lugar de `cliente.saldo`, usa o parâmetro `saldo`. No lugar de `cliente.operacoes.push(...)`, devolve uma lista nova.

### O código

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

### O que está acontecendo

**Retorno antecipado.** Cada `return` encerra a função. Assim que uma validação falha, a função devolve o resultado e sai. Por isso não precisa de `else`: quem chega na última parte do código já passou por todas as validações.

**`{ saldo, operacoes: [...] }`.** O `{ saldo }` sozinho é um atalho para `{ saldo: saldo }`. Na recusa, o saldo volta igual ao que chegou.

**`!(valor > 0)` no lugar de `valor <= 0`.** Parece a mesma coisa, mas não é. Com `NaN`, as duas comparações dão `false`. Escrevendo "não é maior que zero", o `NaN` cai na recusa. É isso que faz o depósito de `abc` ser recusado.

**O depósito tem dois blocos, e não três.** O original testava `valor > 0` e depois `!(valor > 0)`. O segundo teste é sempre o contrário do primeiro, então se a função não saiu no primeiro, a condição contrária já é verdadeira. A solução também inverteu a ordem, recusa primeiro e sucesso depois, para ficar igual ao `sacar`.

### Onde ela é boa

- É a mais parecida com o código antigo. Dá para comparar antes e depois bloco a bloco.
- Cada situação está isolada. Para entender o "saldo insuficiente", basta ler um bloco.
- Não traz nenhum conceito novo além do spread na lista.

### Onde ela é fraca

- A operação é montada três vezes no `sacar`. Se amanhã ela ganhar um campo novo, um `id` por exemplo, é preciso lembrar de colocar nos três lugares. Uma hora alguém esquece.
- O `new Date().toISOString()` se repete do mesmo jeito.

### Experimente

1. **Apague o `return` do primeiro `if` do `sacar`** e chame `sacar(0, [], 10)`. A mensagem que aparece no extrato é `"Valor de saque não pode ser maior que saldo."`, e não `"Saldo insuficiente."`. A operação do primeiro bloco foi criada e jogada fora, porque a função seguiu adiante e caiu no segundo `if`.
2. **Troque `!(valor > 0)` por `valor <= 0` no `depositar`** e deposite `abc`. O depósito passa e o saldo vira `NaN`.

### Perguntas que podem cair

- *Por que essa solução não precisa de `else`?*
  Uma boa resposta explica que o `return` encerra a função, e que por isso o código depois do `if` só roda quando a condição foi falsa.
- *Se a operação ganhasse um campo `id`, quantos lugares você teria que mudar?*
  Três no `sacar` e dois no `depositar`. Aqui eu espero que você aponte isso como a principal fraqueza da solução.
- *Por que `!(valor > 0)` e não `valor <= 0`?*
  Por causa do `NaN`. Se você fez o experimento 2, consegue mostrar o que acontece.
- *Por que você escolheria esta solução e não a 3?*
  Uma boa resposta fala de tamanho: para três regras num arquivo pequeno, ler tudo num lugar só é mais simples do que pular entre funções.

---

## Solução 2: montar a operação uma vez e anexar o erro só quando precisar

### A ideia

Na solução 1, as três operações do `sacar` são quase iguais. A única diferença é que algumas têm o campo `erro`. Esta solução monta a operação uma vez, no começo, decide qual é a mensagem de erro (se houver) e só no fim cria a versão recusada.

### O código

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

### O que está acontecendo

**Spread em objeto.** `{ ...operacao, erro: { mensagem } }` copia os campos de `operacao` (data, tipo e valor) para um objeto novo e acrescenta o `erro`. A `operacao` original continua sem erro. É a mesma ideia da lista: em vez de alterar o que existe, cria outro.

**`if` com `else if` garante a ordem das validações.** O enunciado pede que o "saldo insuficiente" seja testado antes do "valor maior que o saldo". Com `else if`, se a primeira condição pegou, a segunda nem é testada.

**`let` e não `const`.** A variável `mensagem` começa vazia e pode ganhar um valor depois. Uma `const` não aceita isso.

**A string vazia como sinal de "deu certo".** Se `mensagem` continuar vazia depois das validações, nenhuma falhou. É uma convenção combinada no código, e nada no tipo obriga alguém a respeitá-la.

### Onde ela é boa

- A operação é montada uma vez só. Um campo novo entra num lugar.
- As regras do saque ficam juntas, em quatro linhas. Dá para ver todas de uma vez e em que ordem são testadas.
- A função tem só dois caminhos de saída: recusou ou aprovou.

### Onde ela é fraca

- Usa uma variável que muda de valor no meio da função. Quanto mais coisas mudam, mais você precisa acompanhar de cabeça enquanto lê.
- A string vazia é um combinado frágil. Se alguém um dia escrever `mensagem = ""` dentro de uma validação, o saque passa.
- O final do `sacar` e do `depositar` (cria a `recusada`, `return`, `return`) continua repetido.

### Experimente

1. **Troque o `else if` por um `if` simples** e chame `sacar(0, [], 10)`. As duas condições são verdadeiras, a segunda mensagem sobrescreve a primeira e o extrato mostra `"Valor de saque não pode ser maior que saldo."` no lugar de `"Saldo insuficiente."`.
2. **Troque `let mensagem` por `const mensagem`** e rode `pnpm typecheck`. O TypeScript acusa `Cannot assign to 'mensagem' because it is a constant`.

### Perguntas que podem cair

- *O que muda se eu tirar o `else` do `else if`?*
  Uma boa resposta explica que as duas validações passam a ser testadas sempre, e que a mensagem da segunda apaga a da primeira. Quem fez o experimento 1 mostra o caso da conta zerada.
- *Por que `mensagem` é `let`? Daria para evitar?*
  Ela é `let` porque recebe valor depois de criada. Para evitar, dá para separar a validação numa função que devolve a mensagem, que é o caminho da solução 3.
- *O que é esse `...operacao` dentro das chaves?*
  É spread em objeto: cria uma cópia com os mesmos campos e acrescenta o `erro`. Eu espero que você diga que a `operacao` original não muda.
- *Qual é o risco de usar a string vazia como sinal?*
  É um combinado que o TypeScript não confere. Compare com o `undefined` da solução 3.

---

## Solução 3: separar quem valida de quem registra

### A ideia

Na solução 2, `sacar` e `depositar` fazem sempre os mesmos três passos: montam a operação, descobrem se tem erro e devolvem o resultado. O que muda entre eles são só as regras. Esta solução separa cada passo numa função pequena.

### O código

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

### O que está acontecendo

**`string | undefined`.** As funções de validação devolvem um texto (a mensagem de erro) ou `undefined` (nenhum erro). O `|` é uma união de tipos: o valor é uma coisa ou a outra. Diferente da string vazia da solução 2, aqui o próprio tipo avisa que "não ter erro" é uma possibilidade.

**A validação não sabe nada de operação nem de lista.** Ela recebe números e responde "pode" ou "não pode, por causa disto". Por isso dá para testar cada regra sozinha:

```ts
validarSaque(0, 10);    // "Saldo insuficiente."
validarSaque(100, 200); // "Valor de saque não pode ser maior que saldo."
validarSaque(100, 100); // undefined, pode sacar o saldo inteiro
```

**Só o que tem `export` sai do arquivo.** As validações e o `registrar` são peças internas. Quem usa o módulo continua vendo só `sacar`, `depositar`, `visualizarSaldo`, `formatarMoeda` e `visualizarExtrato`.

**`registrar` recebe os dois saldos.** Ele não sabe se a operação é saque ou depósito, então não sabe fazer a conta. Quem sabe é o `sacar` (`saldo - valor`) e o `depositar` (`saldo + valor`). O `registrar` só escolhe qual dos dois devolver.

### Onde ela é boa

- Cada função faz uma coisa. A regra mora em `validarSaque` e `validarDeposito`, e a montagem do resultado mora em `registrar`.
- Para criar uma operação nova, como o Pix das evoluções do [readme](readme.md), basta escrever um `validarPix` e reaproveitar o `registrar`.
- As regras podem ser testadas sem montar operação nem lista.

### Onde ela é fraca

- Tem mais funções para quem chega no código pela primeira vez. Para entender um saque, é preciso pular entre três lugares.
- O `registrar` tem cinco parâmetros, e dois deles são números seguidos. Trocar a ordem sem querer não gera erro de tipo, só um resultado errado.
- O `saldo - valor` é calculado mesmo quando o saque vai ser recusado. Aqui não faz diferença, mas numa conta cara seria desperdício.

### Experimente

1. **Troque a ordem dos dois saldos na chamada do `sacar`**, passando `registrar(saldo - valor, saldo, ...)`. O `pnpm typecheck` não reclama, mas agora o saque aprovado não muda o saldo e o recusado desconta. É o risco de ter dois parâmetros do mesmo tipo lado a lado.
2. **Apague o `return undefined` do `validarDeposito`** e rode `pnpm typecheck`. O TypeScript acusa `Not all code paths return a value`, porque o projeto liga a opção `noImplicitReturns`.

### Perguntas que podem cair

- *Por que as validações devolvem `string | undefined` e não `boolean`?*
  Uma boa resposta lembra que, além de saber se pode, é preciso saber o motivo. Um `boolean` diria só "não pode", e a mensagem teria que ser descoberta em outro lugar.
- *O que acontece se eu trocar a ordem dos dois saldos no `registrar`?*
  Quem fez o experimento 1 explica que o TypeScript não pega, porque os dois são `number`. Aqui eu espero que você reconheça a fraqueza.
- *Por que `validarSaque` e `registrar` não têm `export`?*
  São detalhes internos. Quem usa o módulo não precisa saber que existem, e assim elas podem mudar sem quebrar o `index.ts`.
- *Como você colocaria um Pix nesta solução?*
  Escrevendo um `validarPix` com as regras do Pix e reaproveitando o `registrar`. Uma resposta ainda melhor nota que o tipo `Operacao` também precisaria de um `"PIX"` no campo `tipo`.
- *Esta solução não é exagero para um arquivo tão pequeno?*
  Defenda o que você pensa. As duas respostas valem, desde que você explique em que momento a separação começa a compensar.

---

## As três lado a lado

| | Solução 1 | Solução 2 | Solução 3 |
|---|---|---|---|
| Parecida com o original | muito | média | pouco |
| Onde a operação é montada | uma vez por caso | uma vez | uma vez |
| Onde estão as regras | espalhadas nos `if` | juntas, num `if / else if` | numa função própria |
| Variável que muda de valor | nenhuma | `mensagem` | nenhuma |
| Dá para testar a regra sozinha | não | não | sim |
| Fácil de ler para quem está começando | sim | sim | dá mais trabalho |

Na conversa, é provável que eu peça para você comparar a solução que te dei com uma das outras. Ter esta tabela na cabeça ajuda bastante.

## Perguntas que valem para qualquer solução

São as perguntas da defesa do enunciado. Abaixo está o que eu espero ouvir em cada uma, mas responda com as suas palavras.

**1. Por que a ordem dos parâmetros ficou essa?**
Primeiro vem o estado da conta (`saldo`, `operacoes`) e depois o que o usuário digitou (`valor`). As funções sempre começam pelo saldo, então quem chama não precisa decorar uma ordem diferente para cada uma.

**2. Por que o saldo e a lista voltam pelo `return`?**
Para a função não depender de nada que esteja fora dela. Ela recebe valores e devolve valores. Dá para chamar `depositar(0, [], 50)` em qualquer lugar e saber o que vai sair. Quem decide guardar o resultado é o `index.ts`.

**3. Por que criar uma lista nova em vez de usar `push`? Qual é o custo?**
O `push` altera a lista de quem chamou, mesmo que essa pessoa não guarde o retorno. Com a lista nova, o extrato só muda quando o `index.ts` faz `cliente.operacoes = resultado.operacoes`. O custo é copiar a lista inteira a cada operação.

**4. Por que as validações ficaram dentro de `sacar` e `depositar`, e não no `index.ts`?**
Porque a regra é do saque, não do menu. Se ela ficasse no `index.ts`, qualquer outro lugar que chamasse `sacar` (um teste, uma tela nova, um Pix) poderia passar um valor inválido sem ninguém perceber.

**5. Que outra solução você considerou e por que desistiu?**
Aqui as outras duas soluções deste guia servem de resposta. Mostre que você conhece pelo menos uma alternativa e explique por que não ficou com ela. Outras que também valem: manter o `push` e devolver só o saldo, ou devolver um array `[saldo, operacoes]` em vez de um objeto (`resultado[0]` não diz o que é, `resultado.saldo` diz).

## Duas falhas que continuam nas três soluções

O enunciado pediu para manter as validações de saque que já existiam, e com isso duas situações ainda passam:

- **Sacar `abc`.** `Number("abc")` vira `NaN`, e `NaN > saldo` dá `false`. O saque é aprovado e o saldo vira `NaN`.
- **Sacar `-50`.** `-50 > 100` dá `false`, então o saque é aprovado. Só que `100 - (-50)` dá `150`: o saque fez o saldo subir.

Uma linha a mais no saque resolve as duas:

```ts
if (!(valor > 0)) return "Valor de saque inválido.";
```

Se eu perguntar "qual problema o seu código ainda tem?", esta é uma ótima resposta. Ela mostra que tirar o `cliente` de dentro das funções não corrige sozinho os erros de regra que já existiam.

## Erros que mais aparecem

- Esquecer de guardar o retorno no `index.ts`. O programa roda, mas o saldo nunca muda.
- Deixar a palavra `cliente` num comentário do `modulos.ts`. O requisito diz "nenhuma ocorrência", e comentário conta.
- Fazer `operacoes.push(operacao)` e depois `return { saldo, operacoes }`. O retorno parece certo, mas a lista recebida foi alterada do mesmo jeito.
- Registrar o saque com valor positivo. O enunciado pede `-50` para um saque de `50`.
- Escrever `valor <= 0` no depósito. Com `abc`, o depósito de `NaN` é aprovado.

## Antes da conversa, confira se você consegue

- [ ] explicar, sem olhar, a diferença entre passar um número e passar uma lista para uma função;
- [ ] dizer o que o `...` faz numa lista e num objeto;
- [ ] apontar uma vantagem e uma fraqueza de cada uma das três soluções;
- [ ] dizer o que quebra em cada experimento deste guia, e por quê;
- [ ] mostrar as duas falhas que continuam nas três soluções e como corrigi-las.
