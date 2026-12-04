import { useState } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  CreditCard,
  BarChart2,
  HelpCircle,
  Shirt,
  Tag,
  CheckCircle,
  Users,
  QuoteIcon,
  List,
  Bell,
  Hourglass,
} from "lucide-react";
import AdminHeader from "./-components/AdminHeader";
import { Link } from "@tanstack/react-router";
import { useLocation } from "@tanstack/react-router";
import { get_user_value } from "@/store/authStore";
import { toast } from "sonner";
import { useDashboardTheme } from "@/helpers/dashboardTheme";
import RestrictPage, {
  isAccountAllowed,
  resolveAccountPortalType,
} from "@/components/RestrictPage";
interface Links {
  path: string;
  label: string;
  icon: React.ReactNode;
  type: "menu" | "submenu";
  children: Links[] | null;
}
const ICON_SIZE = 12;
const nav_links = [
  {
    path: "/tenant",
    label: "Dashboard",
    icon: <LayoutDashboard size={ICON_SIZE} />,
    type: "menu",
    children: null,
  },
  {
    path: "/tenant/users",
    label: "Users",
    icon: <Users size={ICON_SIZE} />,
    type: "submenu",
    children: [
      {
        path: "/tenant/users",
        label: "Staff",
        icon: <Users size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/users/roles",
        label: "Roles",
        icon: <Tag size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/hr",
        label: "Human Resource",
        icon: <Hourglass size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
    ],
  },
  {
    path: "/tenant/contacts",
    label: "Contacts",
    icon: <Users size={ICON_SIZE} />,
    type: "submenu",
    children: [
      {
        path: "/tenant/contacts/customers",
        label: "Customers",
        icon: <Users size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/contacts/companies",
        label: "Companies",
        icon: <Shirt size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
    ],
  },
  {
    path: "/tenant/products",
    label: "Products",
    icon: <Package size={ICON_SIZE} />,
    type: "submenu",
    children: [
      {
        path: "/tenant/products",
        label: "Products",
        icon: <Package size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/products/service",
        label: "Services",
        icon: <Package size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/products/categories",
        label: "Product Categories",
        icon: <Tag size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/products/service/categories",
        label: "Service Categories",
        icon: <Tag size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
    ],
  },
  {
    path: "/tenant/accounts",
    label: "Accounts",
    icon: <CreditCard size={ICON_SIZE} />,
    type: "submenu",
    children: [
      {
        path: "/tenant/accounts/income-expenses",
        label: "Income & Expenses",
        icon: <ReceiptText size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/accounts/income-expenses/categories",
        label: "Financial Categories",
        icon: <Tag size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/accounts/Invoices",
        label: "Invoices",
        icon: <ShoppingCart size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/accounts/quotes",
        label: "Quotes",
        icon: <QuoteIcon size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/accounts/analysis",
        label: "Analysis",
        icon: <BarChart2 size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
      {
        path: "/tenant/accounts/transactions",
        label: "Transactions",
        icon: <ReceiptText size={ICON_SIZE} />,
        type: "menu",
        children: null,
      },
    ],
  },
  {
    path: "/tenant/orders",
    label: "Orders",
    icon: <List size={ICON_SIZE} />,
    type: "menu",
    children: null,
  },
  {
    path: "/tenant/subscription",
    label: "Subscription",
    icon: <CheckCircle size={ICON_SIZE} />,
    type: "menu",
    children: null,
  },

  {
    path: "/tenant/support",
    label: "Support",
    icon: <HelpCircle size={ICON_SIZE} />,
    type: "menu",
    children: null,
  },

  {
    path: "/tenant/notifications",
    label: "Notifications",
    icon: <Bell size={ICON_SIZE} />,
    type: "menu",
    children: null,
  },
  {
    path: "/tenant/settings",
    label: "Settings",
    icon: <Settings size={ICON_SIZE} />,
    type: "menu",
    children: null,
  },
] satisfies Links[];
export const Route = createFileRoute("/tenant")({
  component: RouteComponent,
  notFoundComponent: () => (
    <div className="hero min-h-screen bg-base-200">
      <div className="hero-content text-center">
        <div className="max-w-md">
          <h1 className="text-5xl font-semibold">404 - Page Not Found</h1>
          <p className="py-6">
            Oops! The page you are looking for does not exist.
          </p>
          <Link to="/tenant" className="btn btn-primary">
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  ),
  loader: () => {
    const auth = get_user_value();
    if (!auth) {
      return redirect({
        to: "/auth/login",
      });
    }
    if (!isAccountAllowed(auth, "tenant")) {
      toast.info("wrong dashboard");
      const portalType = resolveAccountPortalType(auth);
      if (portalType === "hr") {
        return redirect({ to: "/hr" });
      }
      if (portalType === "staff") {
        return redirect({ to: "/staff" });
      }
      return redirect({
        to: "/auth/login",
      });
    }
  },
});

function RouteComponent() {
  const url = useLocation();
  const pathname = url.pathname.replace(/\/$/, "") || "/";
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [theme] = useDashboardTheme("tenant");
  const activeLinkPath = nav_links
    .flatMap((link) => link.children?.map((child) => child.path) ?? [link.path])
    .filter(
      (path) =>
        pathname === path ||
        (path !== "/tenant" && pathname.startsWith(`${path}/`)),
    )
    .sort((first, second) => second.length - first.length)[0];
  return (
    <div data-theme={theme}>
      <RestrictPage allowedTypes="tenant">
        <div className="drawer lg:drawer-open">
          <input id="tenant-drawer" type="checkbox" className="drawer-toggle" />
          <div className="drawer-content bg-base-200 isolate">
            <AdminHeader />
            <main className=" min-h-screen bg-base-300 pt-4 space-y-4 px-4">
              <Outlet />
            </main>
          </div>
          <div className="drawer-side">
            <label
              htmlFor="tenant-drawer"
              aria-label="close sidebar"
              className="drawer-overlay"
            ></label>
            <div className="min-h-full w-3xs bg-base-100 text-base-content">
              <div className="font-semibold h-18 text-lg flex  items-center px-4 border-b border-base-300/80">
                KINOVIA CRM
              </div>
              <ul className="menu  w-full space-y-2 ">
                {nav_links.map((link) => {
                  if (link.type === "submenu" && link.children) {
                    // Submenus closed by default
                    return (
                      <li key={link.path} className="mb-2">
                        <details
                          open={openMenu === link.path}
                          onToggle={(e) => {
                            if (e.currentTarget.open) setOpenMenu(link.path);
                            else
                              setOpenMenu((current) =>
                                current === link.path ? null : current,
                              );
                          }}
                        >
                          <summary className="text-md  ">
                            {link.icon}
                            {link.label}
                          </summary>
                          <ul className="py-1 space-y-1">
                            {link.children.map((childLink) => {
                              const isChildActive =
                                childLink.path === activeLinkPath;
                              return (
                                <li key={childLink.path}>
                                  <Link
                                    to={childLink.path}
                                    className={` ${isChildActive ? "bg-primary text-primary-content " : ""} text-md  py-2 rounded-box`}
                                  >
                                    {childLink.icon}
                                    {childLink.label}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </details>
                      </li>
                    );
                  }

                  const isActive = link.path === activeLinkPath;
                  return (
                    <li key={link.path} className="mb-2">
                      <Link
                        to={link.path}
                        className={` ${isActive ? "bg-primary text-primary-content " : ""} text-md  py-2 rounded-box`}
                      >
                        {link.icon}
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </RestrictPage>
    </div>
  );
}
