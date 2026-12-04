# Configurando um servidor Node.js com TypeScript

## 1. Criar a pasta do projeto

```bash
# cria a pasta do projeto
mkdir todo

# entra na pasta
cd todo

# abre a pasta no editor de código (escolha o que você usa)
zed .   # Zed
code .  # VS Code
nvim .  # Neovim
```

## 2. Instalar ferramentas globais

```bash
# instala o pnpm (gerenciador de pacotes mais rápido e econômico que o npm)
npm install --global pnpm

# instala o compilador TypeScript globalmente (comando tsc disponível em qualquer lugar)
npm install --global typescript

# instala o tsx globalmente (executa arquivos .ts direto, sem compilar antes)
npm install --global tsx
```

## 3. Iniciar o projeto

```bash
# cria o package.json do projeto com os valores padrão (-y aceita tudo sem perguntar)
pnpm init -y

# cria o tsconfig.json com as configurações padrão do TypeScript
pnpm exec tsc --init
```

## 4. Instalar dependências de desenvolvimento

```bash
# instala o TypeScript como dependência de desenvolvimento
# (garante que todos usem a mesma versão do projeto, não a global)
pnpm install -D typescript

# instala o tsx como dependência de desenvolvimento
pnpm install -D tsx

# instala as tipagens do Node.js
# sem ele o TypeScript não reconhece process, Buffer, módulos nativos (fs, path...) etc.
pnpm install -D @types/node
```

## 5. Aprovar scripts de build

```bash
# o pnpm bloqueia por padrão scripts de pós-instalação dos pacotes
# esse comando lista os pacotes que precisam rodar build (ex: esbuild, usado pelo tsx)
# e deixa você aprovar quais podem executar
pnpm approve-builds
```

## 6. Instalar o Fastify

```bash
# instala o Fastify, framework web para criar o servidor HTTP
# (rápido, leve e com suporte nativo a TypeScript)
# sem o -D porque o servidor precisa dele rodando em produção
pnpm install fastify
```

## 7. Instalar o tsup

```bash
# instala o tsup como dependência de desenvolvimento
# empacota o código TypeScript em JavaScript para produção (gera a pasta dist)
# usa o esbuild por baixo, então é bem mais rápido que o tsc para build
pnpm install -D tsup
```

## 8. Criar o arquivo do servidor

```bash
# cria o arquivo server.ts, ponto de entrada da aplicação
# é aqui que o Fastify vai ser configurado e o servidor iniciado
touch server.ts
```

## 9. Escrever o servidor

Conteúdo do `server.ts`:

```ts
// importa a função que cria a instância do Fastify
import fastify from "fastify";

// cria o servidor
const server = fastify();

// configurações de onde o servidor vai escutar
const options = {
  host: "0.0.0.0", // aceita conexões de qualquer IP (não só localhost)
  port: 3333, // porta do servidor
};

// função chamada quando o servidor termina de subir (ou falha)
function handler(error: Error | null, address: string): void {
  // se deu erro ao subir, encerra o processo com código de falha
  if (error) return process.exit(1);

  // se subiu certo, mostra o endereço no terminal
  console.log("Server listen on " + address);
}

// inicia o servidor com as opções e a função de retorno
server.listen(options, handler);
```

## 10. Rodar o servidor

```bash
# executa o server.ts direto, sem precisar compilar
tsx server.ts
```

Saída no terminal:

```
Server listen on http://127.0.0.1:3333
```

O servidor está no ar, mas ainda não tem nenhuma rota. Se você acessar `http://localhost:3333` agora, o Fastify responde com erro 404 (rota não encontrada).

Para parar o servidor, use `Ctrl + C` no terminal.

## 11. Criar a primeira rota

Adicione no `server.ts`, **antes** do `server.listen(...)`:

```ts
// primeira rota: responde requisições GET na raiz "/"
server.get("/", function (request, response) {
  // mostra no terminal algumas informações da requisição
  console.log("Request ID: ", request.id); // identificador único da requisição
  console.log("Request IP: ", request.ip); // IP de quem fez a requisição
  console.log("Request Method: ", request.method); // método HTTP (GET, POST...)

  // envia a resposta para o cliente
  return response.send("Hello World!");
});
```

As rotas precisam ser registradas antes do `listen`, porque depois que o servidor sobe o Fastify não aceita mais rotas novas.

## 12. Testar a rota

```bash
# para o servidor anterior (Ctrl + C) e roda de novo para carregar a rota
tsx server.ts

# com o servidor rodando, acesse no navegador: http://localhost:3333
# ou teste pelo terminal:
curl http://localhost:3333
```

## 13. Entendendo o resultado

No navegador, ao acessar `http://localhost:3333`, aparece:

```
Hello World!
```

É o texto enviado pelo `response.send("Hello World!")` da rota `/`.

No terminal, a saída fica assim:

```
Server listen on http://127.0.0.1:3333   # servidor subiu, mensagem da função handler
Request ID:  req-1                       # o navegador fez a requisição
Request IP:  127.0.0.1
Request Method:  GET
```

O que cada linha significa:

- `Server listen on http://127.0.0.1:3333`: aparece uma vez só, quando o servidor sobe. O host é `0.0.0.0` (escuta em todas as interfaces), mas o Fastify mostra o endereço local `127.0.0.1`, que é o mesmo que `localhost`.
- `Request ID: req-1`: o Fastify gera um ID para cada requisição. O número sobe a cada acesso (`req-2`, `req-3`...). Atualize o navegador para ver isso acontecendo.
- `Request IP: 127.0.0.1`: quem fez a requisição foi a própria máquina. Se outro computador da mesma rede acessar pelo seu IP (ex: `http://192.168.0.10:3333`), aparece o IP dele aqui. Isso só funciona porque o host é `0.0.0.0`.
- `Request Method: GET`: o navegador sempre faz GET quando você digita um endereço na barra.

As linhas de `Request` aparecem a cada acesso, enquanto o `Server listen on` aparece só na inicialização.

Se aparecer um ID pulado (ex: `req-1` e depois `req-3`), é porque o navegador também pede o `/favicon.ico` sozinho. Essa requisição gasta um ID, mas não mostra nada no terminal porque essa rota não existe.

## 14. server.ts completo

```ts
// importa a função que cria a instância do Fastify
import fastify from "fastify";

// cria o servidor
const server = fastify();

// configurações de onde o servidor vai escutar
const options = {
  host: "0.0.0.0", // aceita conexões de qualquer IP (não só localhost)
  port: 3333, // porta do servidor
};

// função chamada quando o servidor termina de subir (ou falha)
function handler(error: Error | null, address: string): void {
  // se deu erro ao subir, encerra o processo com código de falha
  if (error) return process.exit(1);

  // se subiu certo, mostra o endereço no terminal
  console.log("Server listen on " + address);
}

// primeira rota: responde requisições GET na raiz "/"
server.get("/", function (request, response) {
  // mostra no terminal algumas informações da requisição
  console.log("Request ID: ", request.id); // identificador único da requisição
  console.log("Request IP: ", request.ip); // IP de quem fez a requisição
  console.log("Request Method: ", request.method); // método HTTP (GET, POST...)

  // envia a resposta para o cliente
  return response.send("Hello World!");
});

// inicia o servidor com as opções e a função de retorno
// (as rotas precisam ser registradas antes dessa linha)
server.listen(options, handler);
```
