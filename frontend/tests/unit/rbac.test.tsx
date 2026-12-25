import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Can } from "@/components/ui/can";
import {
  PermissionDeniedError,
  hasPermission,
  normalizeRole,
  runWithPermission,
  withPermission,
} from "@/utils/rbac";

describe("normalizeRole & hasPermission", () => {
  it("normalizes role casing and rejects unknown roles", () => {
    expect(normalizeRole(" Owner ")).toBe("owner");
    expect(normalizeRole("RESEARCHER")).toBe("researcher");
    expect(normalizeRole("admin")).toBeNull();
    expect(normalizeRole(null)).toBeNull();
  });

  it("enforces role-based permissions accurately", () => {
    expect(hasPermission("owner", "members:manage")).toBe(true);
    expect(hasPermission("owner", ["workspace:update", "workspace:delete"])).toBe(
      true
    );

    expect(hasPermission("researcher", "papers:add")).toBe(true);
    expect(hasPermission("researcher", "members:manage")).toBe(false);

    expect(hasPermission("viewer", "papers:read")).toBe(true);
    expect(hasPermission("viewer", "papers:add")).toBe(false);
    expect(hasPermission(undefined, "workspace:read")).toBe(false);
  });
});

describe("withPermission & runWithPermission", () => {
  it("executes wrapped API call when role has required permissions", async () => {
    const apiCall = vi.fn().mockResolvedValue({ ok: true });
    const guarded = withPermission("editor", "papers:add", apiCall);

    const res = await guarded("paper-123");
    expect(res).toEqual({ ok: true });
    expect(apiCall).toHaveBeenCalledWith("paper-123");
  });

  it("blocks API call, calls onDenied, and throws PermissionDeniedError when unauthorized", async () => {
    const apiCall = vi.fn().mockResolvedValue({ ok: true });
    const onDenied = vi.fn();
    const guarded = withPermission("viewer", "members:manage", apiCall, {
      onDenied,
    });

    await expect(guarded()).rejects.toBeInstanceOf(PermissionDeniedError);
    expect(apiCall).not.toHaveBeenCalled();
    expect(onDenied).toHaveBeenCalledTimes(1);
    expect(onDenied.mock.calls[0]?.[0]).toMatchObject({
      role: "viewer",
      required: ["members:manage"],
    });
  });

  it("runWithPermission runs one-shot guarded calls", async () => {
    const apiCall = vi.fn().mockResolvedValue("deleted");
    await expect(
      runWithPermission("owner", "workspace:delete", apiCall)
    ).resolves.toBe("deleted");
    await expect(
      runWithPermission("researcher", "workspace:delete", apiCall)
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});

describe("<Can />", () => {
  it("renders children only when role grants permission and renders fallback otherwise", () => {
    const { rerender } = render(
      <Can role="owner" perform="members:manage" fallback={<span>Read only</span>}>
        <button type="button">Manage Members</button>
      </Can>
    );
    expect(screen.getByText("Manage Members")).toBeInTheDocument();
    expect(screen.queryByText("Read only")).not.toBeInTheDocument();

    rerender(
      <Can role="viewer" perform="members:manage" fallback={<span>Read only</span>}>
        <button type="button">Manage Members</button>
      </Can>
    );
    expect(screen.queryByText("Manage Members")).not.toBeInTheDocument();
    expect(screen.getByText("Read only")).toBeInTheDocument();
  });
});
