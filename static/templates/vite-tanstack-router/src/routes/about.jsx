import { Link, createFileRoute, useLocation } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  component: About,
});

function About() {
  const pathname = useLocation({ select: (location) => location.pathname });

  return (
    <section id="center">
      <div>
        <h1>About</h1>
        <p>
          This page is a client-side route. TanStack Router rendered it for{" "}
          <code>{pathname}</code> without reloading the page.
        </p>
        <p>
          Add a route by creating a file in <code>src/routes</code>.
        </p>
      </div>
      <Link className="counter" to="/">
        Back home
      </Link>
    </section>
  );
}
