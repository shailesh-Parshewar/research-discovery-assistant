export const WORKSPACE_ROLES = [
  "owner",
  "researcher",
  "editor",
  "viewer",
] as const;

export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export type Permission =
  | "workspace:read"
  | "workspace:update"
  | "workspace:delete"
  | "members:manage"
  | "members:invite"
  | "papers:read"
  | "papers:add"
  | "papers:remove"
  | "collections:manage"
  | "citations:stage";

const EDITOR_PERMISSIONS: readonly Permission[] = [
  "workspace:read",
  "members:invite",
  "papers:read",
  "papers:add",
  "papers:remove",
  "collections:manage",
  "citations:stage",
];

export const ROLE_PERMISSIONS: Record<WorkspaceRole, readonly Permission[]> = {
  owner: [
    "workspace:read",
    "workspace:update",
    "workspace:delete",
    "members:manage",
    ...EDITOR_PERMISSIONS,
  ],
  researcher: EDITOR_PERMISSIONS,
  editor: EDITOR_PERMISSIONS,
  viewer: ["workspace:read", "papers:read"],
};

export function normalizeRole(role?: string | null): WorkspaceRole | null {
  if (!role) return null;
  const normalized = role.trim().toLowerCase();
  if ((WORKSPACE_ROLES as readonly string[]).includes(normalized)) {
    return normalized as WorkspaceRole;
  }
  return null;
}

/**
 * Simple permission check for deciding whether UI elements should be rendered
 * for the given workspace role.
 */
export function hasPermission(
  role: string | null | undefined,
  required: Permission | readonly Permission[]
): boolean {
  const normalized = normalizeRole(role);
  if (!normalized) return false;

  const granted = ROLE_PERMISSIONS[normalized];
  const requiredList = Array.isArray(required) ? required : [required];
  return requiredList.every((perm) => granted.includes(perm));
}
