// Entrada: tudo que lê do teclado. Só converte o texto digitado;
// quem decide se o dado é válido são as regras de negócio.
import { input } from "#core/input.ts";

function encerrar(): never {
  console.log("\nAté logo!");
  process.exit(0);
}

// Texto sem espaços nas pontas. Ctrl+C encerra o programa.
export function lerTexto(mensagem: string): string {
  const texto: string | null = input(mensagem);
  if (texto === null) {
    encerrar();
  }
  return texto.trim();
}

// Igual a lerTexto, mas mostra * no lugar do que é digitado.
export function lerSenha(mensagem: string): string {
  const texto: string | null = input(mensagem, { echo: "*" });
  if (texto === null) {
    encerrar();
  }
  return texto;
}

// Enter sem digitar nada devolve undefined ("não informado").
export function lerOpcional(mensagem: string): string | undefined {
  const texto = lerTexto(mensagem);
  return texto === "" ? undefined : texto;
}

// Aceita "10", "10,50" ou "10.50". Qualquer outra coisa (vazio, "abc",
// "1e3", "0x10") vira NaN, para ser recusada em vez de virar outro número.
function converterNumero(texto: string): number {
  if (!/^-?\d+([.,]\d+)?$/.test(texto)) {
    return NaN;
  }
  return Number(texto.replace(",", "."));
}

export function lerNumero(mensagem: string): number {
  return converterNumero(lerTexto(mensagem));
}

export function lerNumeroOpcional(mensagem: string): number | undefined {
  const texto = lerOpcional(mensagem);
  return texto === undefined ? undefined : converterNumero(texto);
}
