// Formatação: transformam valores em texto para exibir. Não alteram nada.

const formatoMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Recebe centavos e mostra em reais: 1050 vira "R$ 10,50".
export function formatarMoeda(centavos: number): string {
  return formatoMoeda.format(centavos / 100);
}

// "92991234567" vira "(92) 99123-4567". Sem telefone, mostra um aviso.
export function formatarTelefone(telefone: string | null | undefined): string {
  if (!telefone) {
    return "não informado";
  }
  const ddd = telefone.slice(0, 2);
  const numero = telefone.slice(2);
  const meio = numero.length - 4;
  return `(${ddd}) ${numero.slice(0, meio)}-${numero.slice(meio)}`;
}

export function formatarData(data: string): string {
  return new Date(data).toLocaleString("pt-BR", {
    dateStyle: "long",
    timeStyle: "long",
  });
}
