import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/staff/self-service/$payslip/")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/staff/self-service/$payslip/"!</div>;
}
