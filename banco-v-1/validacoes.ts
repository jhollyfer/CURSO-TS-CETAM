// Validações: cada função devolve o motivo da recusa, ou null se estiver tudo certo.
// Não alteram nada e não sabem de onde o dado veio (teclado, arquivo, teste...).

// Valor em reais de um saque ou depósito.
export function validarValor(valor: number): string | null {
  if (!Number.isFinite(valor)) {
    return "Digite um número, como 10 ou 10,50.";
  }

  if (valor <= 0) {
    return "O valor deve ser maior que zero.";
  }

  if (Math.round(valor * 100) / 100 !== valor) {
    return "O valor deve ter no máximo duas casas decimais.";
  }

  if (!Number.isSafeInteger(Math.round(valor * 100))) {
    return "O valor é grande demais.";
  }

  return null;
}

export function validarNome(nome: string): string | null {
  if (nome.trim().length < 3) {
    return "O nome deve ter pelo menos 3 letras.";
  }
  return null;
}

export function validarEmail(email: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "E-mail inválido. Exemplo: nome@email.com";
  }
  return null;
}

export function validarSenha(senha: string): string | null {
  if (senha.length < 6) {
    return "A senha deve ter pelo menos 6 caracteres.";
  }
  return null;
}

// Telefone já normalizado (só dígitos): DDD + 8 ou 9 dígitos.
export function validarTelefone(telefone: string): string | null {
  if (!/^\d{10,11}$/.test(telefone)) {
    return "Telefone inválido. Digite o DDD e o número, como (92) 99123-4567.";
  }
  return null;
}

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizarTelefone(telefone: string): string {
  return telefone.replace(/\D/g, "");
}
