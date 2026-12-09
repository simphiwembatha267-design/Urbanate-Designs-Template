import { useRouterState } from "@tanstack/react-router";

export function useIsAdminRoute() {
  return useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === "/admin"),
  });
}