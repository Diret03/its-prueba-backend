/**
 * Value Object Email (DDD). Encapsula la invariante de formato:
 * un Email solo puede existir si es válido.
 */
export class Email {
  private static readonly REGEX =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  private constructor(public readonly value: string) {}

  static create(raw: string): Email {
    const normalized = (raw ?? '').trim().toLowerCase();
    if (!Email.REGEX.test(normalized)) {
      throw new Error(`Email inválido: "${raw}"`);
    }
    return new Email(normalized);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
