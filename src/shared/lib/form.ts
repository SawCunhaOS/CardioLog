/** A text field from FormData; a File (never expected here) reads as empty. */
export function field(fd: FormData, name: string): string {
  const v = fd.get(name);
  return typeof v === 'string' ? v : '';
}
