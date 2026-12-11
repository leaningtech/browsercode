import { Link, Outlet, createRootRoute } from "@tanstack/react-router";
import "../App.css";

// The layout every route renders inside. Each file in src/routes is a route,
// and TanStack Router swaps the matching one into <Outlet />.
export const Route = createRootRoute({
  component: () => (
    <>
      <nav className="nav" aria-label="Pages">
        <Link to="/" activeOptions={{ exact: true }}>
          Home
        </Link>
        <Link to="/about">About</Link>
      </nav>
      <Outlet />
    </>
  ),
});
