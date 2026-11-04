"use client";

import { FullPageStatus } from "@nebutra/ui/layout";
import { toast } from "@nebutra/ui/primitives";

export interface ExceptionPageProps {
  /** The status the request ended on. In an app, each lives in its own boundary file. */
  code?: "404" | "403" | "500";
}

/** Not found, forbidden and server error inside the app, each with the one action that helps. */
export function ExceptionPage({ code = "404" }: ExceptionPageProps) {
  if (code === "403") {
    return (
      <FullPageStatus
        code="Error 403"
        description="Billing is open to Owners and Billing admins. Jonas Weber is an Owner and can give you access."
        primaryAction={{
          label: "Ask Jonas for access",
          onClick: () =>
            toast.success("Request sent", { description: "Jonas Weber will get an email." }),
        }}
        secondaryAction={{ label: "Back to home", href: "/" }}
        title="You can't see billing yet"
        variant="section"
      />
    );
  }

  if (code === "500") {
    return (
      <FullPageStatus
        code="Error 500"
        description="The request failed on our side before it reached your project. It has been reported. Trying again in a minute usually works."
        meta={{ errorId: "err_01JC9V2M4Q", statusUrl: "status.acme.com" }}
        primaryAction={{
          label: "Try again",
          onClick: () =>
            toast("Still failing", { description: "Quote the error ID if you contact support." }),
        }}
        secondaryAction={{ label: "Back to home", href: "/" }}
        title="Something broke on our side"
        variant="section"
      />
    );
  }

  return (
    <FullPageStatus
      code="Error 404"
      description="The link may be old, or the project was renamed or deleted. Start from your projects, or search with the bar above."
      primaryAction={{ label: "Go to projects", href: "/projects" }}
      secondaryAction={{ label: "Back to home", href: "/" }}
      title="This page isn't in Acme Robotics"
      variant="section"
    />
  );
}
