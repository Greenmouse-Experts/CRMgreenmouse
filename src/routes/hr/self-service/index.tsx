import { createFileRoute } from "@tanstack/react-router";
import SelfServicePortal from "@/components/self-service/SelfServicePortal";

export const Route = createFileRoute("/hr/self-service/")({
  component: RouteComponent,
});

function RouteComponent() {
  return <SelfServicePortal basePath="/hr" />;
}
