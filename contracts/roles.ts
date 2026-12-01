/** From least to most access. Each role can do everything the previous one can. */
export const roles = ['user', 'admin', 'super_admin'] as const;

export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, string> = {
  user: 'User',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (roles as readonly string[]).includes(value);
}

/** True when `role` has at least the access of `minimum`. */
export function hasRole(role: Role | undefined, minimum: Role): boolean {
  return role !== undefined && roles.indexOf(role) >= roles.indexOf(minimum);
}
