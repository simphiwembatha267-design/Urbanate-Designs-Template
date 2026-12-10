import { useSyncExternalStore } from "react";
import { useRouterState } from "@tanstack/react-router";

function subscribeToLocationChanges(onChange: () => void) {
  if (typeof window === "undefined") return () => {};

  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

function isAdminHashRoute() {
  if (typeof window === "undefined") return false;

  const hashPath = window.location.hash.slice(1).split(/[?#]/, 1)[0] ?? "";
  return hashPath === "/admin" || hashPath.startsWith("/admin/");
}

export function useIsAdminRoute() {
  const isMatchedAdminRoute = useRouterState({
    select: (state) =>
      state.matches.some((match) => match.routeId === "/admin") ||
      state.location.pathname === "/admin" ||
      state.location.pathname.startsWith("/admin/"),
  });
  const isHashedAdminRoute = useSyncExternalStore(
    subscribeToLocationChanges,
    isAdminHashRoute,
    () => false,
  );

  return isMatchedAdminRoute || isHashedAdminRoute;
}