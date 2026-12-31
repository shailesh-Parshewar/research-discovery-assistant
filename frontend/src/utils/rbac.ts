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

export class PermissionDeniedError extends Error {
  readonly role: string | null | undefined;
  readonly required: readonly Permission[];

  constructor(
    role: string | null | undefined,
    required: Permission | readonly Permission[]
  ) {
    const requiredList = Array.isArray(required) ? required : [required];
    super(
      `Permission denied: role "${role ?? "none"}" lacks [${requiredList.join(", ")}]`
    );
    this.name = "PermissionDeniedError";
    this.role = role;
    this.required = requiredList;
  }
}

export type WithPermissionOptions = {
  onDenied?: (error: PermissionDeniedError) => void;
};

/**
 * Wraps an async API call so it checks the user's role permissions before
 * executing. Throws `PermissionDeniedError` (and skips `fn`) when unauthorized.
 */
export function withPermission<TArgs extends unknown[], TResult>(
  role: string | null | undefined,
  required: Permission | readonly Permission[],
  fn: (...args: TArgs) => Promise<TResult>,
  options?: WithPermissionOptions
): (...args: TArgs) => Promise<TResult> {
  return async (...args: TArgs): Promise<TResult> => {
    if (!hasPermission(role, required)) {
      const error = new PermissionDeniedError(role, required);
      options?.onDenied?.(error);
      throw error;
    }
    return await fn(...args);
  };
}

/**
 * One-shot helper that checks permissions before running an API call.
 */
export async function runWithPermission<TResult>(
  role: string | null | undefined,
  required: Permission | readonly Permission[],
  fn: () => Promise<TResult>,
  options?: WithPermissionOptions
): Promise<TResult> {
  return await withPermission(role, required, fn, options)();
}
