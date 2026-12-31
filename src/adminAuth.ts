export const ADMIN_ACCESS_CODE = '22';

export function isValidAdminCode(input: string): boolean {
  return input.trim() === ADMIN_ACCESS_CODE;
}
