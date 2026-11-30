# Guia de estudos: três soluções para defender

Este guia serve para vocês se prepararem para a conversa individual sobre o [trabalho prático](trabalho-pratico.md).

## Como vai ser a conversa

Vai ser um papo de um para um, comigo. Eu escolho uma das três soluções deste guia, que pode ser parecida com a sua ou não, e peço que você defenda essa solução. Quero ouvir:

- o que o código faz, trecho por trecho;
- por que ele foi escrito desse jeito, e não de outro;
- onde ele é bom e onde ele é fraco;
- como ele se compara com as outras duas soluções.

Não adianta decorar. Eu vou perguntar coisas como "e se eu apagar essa linha?" ou "por que aqui é `let` e ali é `const`?". Quem entendeu o código responde na hora. Quem decorou trava.

E a conversa não para no código das três soluções. Elas são o ponto de partida. A partir delas eu vou puxar os conceitos que estão por trás: valor e referência, cópia rasa, função pura, `NaN`, ponto flutuante, tipos de união, testes. Esses assuntos estão na seção [Além das soluções](#além-das-soluções-o-que-você-precisa-estudar), e é ela que separa quem só leu o guia de quem estudou de verdade.

Não existe solução certa entre as três. Todas funcionam, passam na sequência de teste e no `pnpm typecheck`. Se eu te der a solução de que você menos gosta, está tudo bem dizer isso, desde que explique o porquê. Saber apontar o defeito de um código também conta como defesa.

## Como estudar este guia

1. Resolva o trabalho sozinho antes. Ler a resposta antes de tentar rende bem menos.
2. Para cada solução, copie o código para o seu `modulos.ts`, rode o programa e faça a sequência de teste do enunciado.
3. Faça os experimentos de cada seção. Eles mostram o que quebra quando uma decisão é desfeita, e é exatamente sobre isso que eu vou perguntar.
4. Tente responder às perguntas de cada solução em voz alta, sem olhar o guia. Depois confira o que uma boa resposta precisa mostrar.
5. Estude os assuntos de [Além das soluções](#além-das-soluções-o-que-você-precisa-estudar): leia as páginas indicadas e faça os exercícios. Isso não é opcional.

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

## Além das soluções: o que você precisa estudar

Saber explicar as três soluções é o mínimo. Cada uma delas se apoia em conceitos que valem para qualquer programa, e é sobre eles que a conversa vai aprofundar. Para cada assunto abaixo tem o que você precisa entender, onde ler, um exercício e o tipo de pergunta que eu posso fazer.

### 1. Valor e referência

**O que entender.** Número, texto, booleano, `undefined` e `null` são primitivos: quando vão para uma variável ou para um parâmetro, vão como cópia. Objetos e arrays vão como referência, ou seja, as duas variáveis apontam para a mesma coisa na memória. Isso explica por que `push` no parâmetro altera o `cliente.operacoes` e `saldo = saldo + valor` não altera o `cliente.saldo`.

**Onde ler.** [MDN: Primitivo](https://developer.mozilla.org/pt-BR/docs/Glossary/Primitive).

**Exercício.** Sem rodar, diga o que aparece no console. Depois rode e confira.

```ts
const a = [1, 2];
const b = a;
b.push(3);
console.log(a);

let c = 5;
let d = c;
d = d + 1;
console.log(c);
```

**Pode cair.** *"Se `a === b` dá `true` no exemplo acima, o que isso diz sobre as duas variáveis?"* e *"Por que `[1, 2] === [1, 2]` dá `false`?"*

### 2. Cópia rasa (e por que o spread não copia tudo)

**O que entender.** O `...` cria uma lista ou um objeto novo, mas só no primeiro nível. Se lá dentro tiver outro objeto, a cópia guarda a referência para o mesmo objeto interno. Isso se chama cópia rasa.

```ts
const original = { tipo: "SAQUE", erro: { mensagem: "a" } };
const copia = { ...original };
copia.erro.mensagem = "x";
console.log(original.erro.mensagem); // "x", o original mudou
```

Nas três soluções isso não causa problema, porque nenhuma delas altera uma operação depois de criada. Mas é o tipo de detalhe que pega quem acha que o spread "protege tudo".

**Onde ler.** [MDN: Sintaxe de espalhamento](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Operators/Spread_syntax) e [MDN: structuredClone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone), que faz a cópia profunda.

**Exercício.** Em `[...operacoes, operacao]`, as operações dentro da lista nova são cópias ou as mesmas da lista antiga? Escreva um código que prove a sua resposta.

**Pode cair.** *"Se alguém fizer `resultado.operacoes[0].valor = 999` no `index.ts`, a lista antiga muda?"*

### 3. Função pura e efeito colateral

**O que entender.** Uma função pura sempre devolve o mesmo resultado para os mesmos parâmetros e não mexe em nada fora dela. Mexer em algo de fora (alterar uma variável global, escrever no console, gravar em arquivo) é efeito colateral. O trabalho inteiro foi um passo nessa direção: as funções pararam de alterar o `cliente`.

Só que ainda não chegamos lá. Chame `depositar(0, [], 50)` duas vezes e compare o campo `data`: o resultado é diferente, porque `new Date()` lê o relógio do computador. Então `sacar` e `depositar` **ainda não são puras**. E `visualizarSaldo` também não é, porque escreve no console.

**Exercício.** Mude a assinatura do `depositar` para receber a data por parâmetro: `depositar(saldo, operacoes, valor, data)`. Quem passaria a chamar `new Date()`? O que melhora e o que piora?

**Pode cair.** *"A sua função é pura? Prove."* e *"Por que uma função pura é mais fácil de testar?"*

### 4. `NaN` e conversão de texto em número

**O que entender.** `Number()` converte texto em número, mas tem comportamentos que surpreendem:

```ts
Number("10");    // 10
Number(" 10 ");  // 10, os espaços são ignorados
Number("");      // 0, e não NaN
Number("1e3");   // 1000
Number("10,50"); // NaN, a vírgula não é aceita
Number("abc");   // NaN
```

E o `NaN` tem duas manias: qualquer comparação com ele dá `false`, e ele não é igual nem a ele mesmo (`NaN === NaN` é `false`). Por isso o guia usa `!(valor > 0)`, e por isso o saque de `abc` passa.

**Onde ler.** [MDN: NaN](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Global_Objects/NaN) e [MDN: Number.isFinite](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).

**Exercício.** Um brasileiro digita `10,50` para depositar dez reais e cinquenta centavos. O que acontece no programa hoje? Como você faria esse valor ser aceito?

**Pode cair.** *"O que acontece se a pessoa apertar Enter sem digitar nada no depósito?"* A resposta não é "dá `NaN`". Rode e veja.

### 5. Ponto flutuante e dinheiro

**O que entender.** O JavaScript guarda números com casas decimais em binário, e alguns valores não cabem exatos. O resultado clássico é `0.1 + 0.2`, que dá `0.30000000000000004`. As três soluções têm esse problema: depositar `0.1` e depois `0.2` deixa o saldo com uma sujeira no fim. O [readme](readme.md) já pede precisão de centavos.

A saída mais comum em sistemas de dinheiro é guardar tudo em **centavos inteiros**: R$ 10,50 vira `1050`. Com inteiros a conta é exata, e só na hora de mostrar é que se divide por 100.

**Onde ler.** [The Floating-Point Guide](https://floating-point-gui.de/), em inglês, curto e direto.

**Exercício.** Chame `depositar(0, [], 0.1)` e, com o saldo devolvido, chame `depositar(saldo, [], 0.2)`. Mostre o saldo sem formatar. Depois pense: o que teria que mudar no `cliente`, no `index.ts` e no `formatarMoeda` para trabalhar em centavos?

**Pode cair.** *"Por que o `formatarMoeda` esconde esse problema na tela?"*

### 6. Tipos de união e estreitamento

**O que entender.** `string | undefined` quer dizer "ou um, ou outro". Enquanto o TypeScript não sabe qual dos dois é, ele só deixa você fazer o que vale para os dois. Depois de um `if (erro !== undefined)`, ele sabe que ali dentro `erro` é `string`. Isso se chama estreitamento (*narrowing*). O campo `tipo: "SAQUE" | "DEPOSITO"` da `Operacao` também é uma união, só que de textos fixos.

**Onde ler.** [TypeScript Handbook: tipos de união](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#union-types) e [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).

**Exercício.** Na solução 3, dentro do `if (erro !== undefined)`, passe o mouse sobre `erro` no editor e veja o tipo. Faça o mesmo fora do `if`. Depois tente escrever `tipo: "PIX"` numa operação e leia o erro que aparece.

**Pode cair.** *"Por que o TypeScript não deixa eu escrever `tipo: "PIX"`? O que eu teria que mudar?"*

### 7. Escopo de bloco, `let` e `const`

**O que entender.** `let` e `const` existem só dentro do bloco `{ }` onde foram criadas. Um `switch` inteiro é um bloco só, e é por isso que dois `const valor` em `case` diferentes, sem chaves, dão erro. `const` não deixa reatribuir a variável, mas não impede de mexer no conteúdo de um objeto ou array: `const lista = []` aceita `lista.push(1)`.

**Onde ler.** [MDN: let](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Statements/let).

**Exercício.** Escreva `const operacoes = []` e tente `operacoes.push(1)` e depois `operacoes = [1]`. Explique por que um funciona e o outro não.

**Pode cair.** *"Se `const` não deixa mudar, por que dá para fazer `push` numa lista `const`?"*

### 8. Responsabilidade de cada parte

**O que entender.** O trabalho dividiu o programa em papéis. O `index.ts` conversa com a pessoa e guarda o estado. O `modulos.ts` sabe as regras do banco. O `tipos.ts` descreve os dados. Cada solução corta esses papéis de um jeito: a solução 3 vai mais longe, separando validar de registrar. Essa ideia de cada parte ter um motivo só para mudar aparece com o nome de *princípio da responsabilidade única*.

**Exercício.** Imagine que o banco passou a cobrar uma taxa de R$ 1,00 por saque. Em qual arquivo e em qual função isso entraria em cada uma das três soluções? Em qual delas a mudança fica mais fácil?

**Pode cair.** *"Se amanhã o banco tiver uma tela web em vez do terminal, o que do seu código aproveita e o que precisa ser reescrito?"*

### 9. Testar sem rodar o menu

**O que entender.** Como as funções agora recebem tudo por parâmetro, dá para testar sem abrir o programa e digitar valores. O próprio Node tem um executor de testes embutido.

```ts
// banco-v-1/modulos.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { depositar } from "./modulos";

test("depósito de 50 numa conta com 100 deixa 150", () => {
  const resultado = depositar(100, [], 50);
  assert.equal(resultado.saldo, 150);
  assert.equal(resultado.operacoes.length, 1);
});
```

Rode com `pnpm tsx --test banco-v-1/modulos.test.ts`.

**Onde ler.** [Node.js: test runner](https://nodejs.org/api/test.html), em inglês.

**Exercício.** Escreva um teste para cada linha da tabela "Como testar" do enunciado. Depois escreva um teste que prove que `depositar` não altera a lista que recebeu.

**Pode cair.** *"Como você provaria, com um teste, que a sua função não usa `push`?"* e *"Por que era difícil testar a versão antiga, que lia `cliente` direto?"*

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
- [ ] mostrar as duas falhas que continuam nas três soluções e como corrigi-las;
- [ ] explicar por que o spread faz uma cópia rasa e quando isso vira problema;
- [ ] dizer se `sacar` e `depositar` são funções puras, e o que falta para serem;
- [ ] prever o que `Number()` devolve para `""`, `"10,50"` e `"abc"`;
- [ ] explicar o `0.1 + 0.2` e por que dinheiro costuma ser guardado em centavos;
- [ ] escrever pelo menos um teste para `sacar` ou `depositar` com o `node:test`.
