// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { get_user_value, useAuth, type AuthUser } from "@/store/authStore";
import { Route } from "./route";

vi.mock("@/store/authStore", () => ({
  get_user_value: vi.fn(),
  get_profile_value: vi.fn(),
  set_user_value: vi.fn(),
  set_profile_value: vi.fn(),
  clear_user: vi.fn(),
  useAuth: vi.fn(),
  useProfile: vi.fn(),
}));

vi.mock("./-components/AdminHeader", () => ({
  default: () => <div data-testid="admin-header" />,
}));

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>(
    "@tanstack/react-router",
  );
  return {
    ...actual,
    useLocation: () => ({ pathname: "/tenant" }),
    useNavigate: () => vi.fn(),
    Outlet: () => <div data-testid="tenant-outlet" />,
    Link: ({ children, to, ...props }: any) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

const session = (userType: string, roleName?: string): AuthUser => ({
  accessToken: "test-access-token",
  refreshToken: "test-refresh-token",
  user: {
    id: "user-1",
    email: "user@example.com",
    userType,
    role: roleName ? { id: "role-1", name: roleName } : undefined,
  },
});

const loadTenantRoute = () => (Route.options.loader as () => unknown)();

describe("tenant route access", () => {
  beforeEach(() => {
    vi.mocked(get_user_value).mockReset();
    vi.mocked(useAuth).mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("allows tenant accounts", () => {
    vi.mocked(get_user_value).mockReturnValue(session("tenant"));
    expect(loadTenantRoute()).toBeUndefined();
  });

  it("redirects regular staff accounts to /staff", () => {
    vi.mocked(get_user_value).mockReturnValue(session("staff", "Staff"));
    expect(loadTenantRoute()).toMatchObject({ options: { to: "/staff" } });
  });

  it("redirects HR staff accounts to /hr", () => {
    vi.mocked(get_user_value).mockReturnValue(session("staff", "HR"));
    expect(loadTenantRoute()).toMatchObject({ options: { to: "/hr" } });
  });

  it.each(["admin", "unknown"])(
    "redirects %s accounts to /auth/login",
    (userType) => {
      vi.mocked(get_user_value).mockReturnValue(session(userType));
      expect(loadTenantRoute()).toMatchObject({
        options: { to: "/auth/login" },
      });
    },
  );

  it("redirects guests", () => {
    vi.mocked(get_user_value).mockReturnValue(null);
    expect(loadTenantRoute()).toMatchObject({ options: { to: "/auth/login" } });
  });

  it("renders tenant workspace only for tenant accounts and shows Access Restricted for non-tenant accounts", async () => {
    const TenantComponent = Route.options.component!;

    vi.mocked(useAuth).mockReturnValue([session("staff", "Staff"), vi.fn()]);
    const { rerender } = render(<TenantComponent />);
    expect(await screen.findByText("Access Restricted")).toBeTruthy();
    expect(screen.queryByTestId("tenant-outlet")).toBeNull();

    vi.mocked(useAuth).mockReturnValue([session("staff", "HR"), vi.fn()]);
    rerender(<TenantComponent />);
    expect(await screen.findByText("Access Restricted")).toBeTruthy();
    expect(screen.queryByTestId("tenant-outlet")).toBeNull();

    vi.mocked(useAuth).mockReturnValue([session("tenant"), vi.fn()]);
    rerender(<TenantComponent />);
    expect(await screen.findByTestId("tenant-outlet")).toBeTruthy();
    expect(screen.queryByText("Access Restricted")).toBeNull();
  });
});
