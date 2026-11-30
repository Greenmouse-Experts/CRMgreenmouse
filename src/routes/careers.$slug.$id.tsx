import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/careers/$slug/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/home/careers/$slug/$id",
      params: {
        slug: params.slug,
        id: params.id,
      },
      replace: true,
    });
  },
});
