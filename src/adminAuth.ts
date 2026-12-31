export const ADMIN_ACCESS_CODE = '22';
export const ADMIN_CODE_LENGTH = ADMIN_ACCESS_CODE.length;

export function isValidAdminCode(input: string): boolean {
  return input.trim() === ADMIN_ACCESS_CODE;
}

export function sanitizeAdminCodeInput(input: string): string {
  return input.replace(/\D/g, '').slice(0, ADMIN_CODE_LENGTH);
}
