import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Route-tree wiring: the public landing keeps "/", the protected app shell
// owns every app path under it, and nothing claims a conflicting path.
const PROTECTED_PATHS = [
  "/home",
  "/planner",
  "/tasks",
  "/settings",
  "/onboarding",
  "/insights",
  "/shared",
];

describe("Protected app routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it.each(PROTECTED_PATHS)("matches a page for %s instead of falling back to not found", (path) => {
    const matches = router.matchRoutes(path);
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each(PROTECTED_PATHS)("%s renders inside the authenticated app shell", (path) => {
    const matches = router.matchRoutes(path);
    expect(matches.some((m) => m.routeId === "/_authenticated")).toBe(true);
  });
});
