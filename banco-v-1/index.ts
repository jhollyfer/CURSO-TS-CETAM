//github.com/jhollyfer/CURSO-TS-CETAM/readme.md
// Ponto de entrada: faz o login e abre o menu de acordo com o papel.
// Os usuários de exemplo estão em dados.ts.
import { entrar } from "./autenticacao";
import { lerSenha, lerTexto } from "./entrada";
import { executarMenuCliente } from "./menu-cliente";
import { executarMenuGerente } from "./menu-gerente";

while (true) {
  console.log("======== BANCO ========");
  const email = lerTexto("E-mail (Enter para fechar o programa): ");
  if (email === "") {
    break;
  }
  const senha = lerSenha("Senha: ");

  const resultado = entrar(email, senha);
  if (!resultado.sucesso) {
    console.log(resultado.motivo);
    continue;
  }

  const sessao = resultado.dados;
  if (sessao.papel === "GERENTE") {
    executarMenuGerente(sessao.gerente);
  } else {
    executarMenuCliente(sessao.cliente);
  }
}

console.log("Até logo!");
