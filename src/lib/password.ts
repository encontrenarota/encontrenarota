// Password policy: min 8 chars, one uppercase, one lowercase, one special character.
export const PASSWORD_HINT = "Mínimo de 8 caracteres, com uma letra maiúscula, uma minúscula e um caractere especial.";

export function passwordError(pw: string): string | null {
  if (pw.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (!/[A-Z]/.test(pw)) return "A senha precisa ter uma letra maiúscula.";
  if (!/[a-z]/.test(pw)) return "A senha precisa ter uma letra minúscula.";
  if (!/[^A-Za-z0-9]/.test(pw)) return "A senha precisa ter um caractere especial.";
  return null;
}
