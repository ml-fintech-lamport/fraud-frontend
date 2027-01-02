import { useEffect, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getSession, subscribe, logout, getIdleMinutes } from "../api/client";
import type { Role } from "../api/types";
export function useSession() {
  return useSyncExternalStore(subscribe, getSession);
}
export function RequireRole({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const session = useSession();
  if (!session) return <Navigate to="/login" replace />;
  return roles.includes(session.role) ? (
    children
  ) : (
    <Navigate to="/403" replace />
  );
}
export function SessionGuard() {
  const session = useSession(),
    navigate = useNavigate(),
    cache = useQueryClient();
  const [warning, setWarning] = useState(false);
  useEffect(() => {
    cache.clear();
    setWarning(false);
  }, [session, cache]);
  useEffect(() => {
    const forbidden = () => navigate("/403");
    window.addEventListener("api-forbidden", forbidden);
    return () => window.removeEventListener("api-forbidden", forbidden);
  }, [navigate]);
  useEffect(() => {
    if (!session) return;
    let last = Date.now(),
      ending = false;
    const active = () => {
      last = Date.now();
      setWarning(false);
    };
    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((e) =>
      window.addEventListener(e, active, { passive: true }),
    );
    const timer = window.setInterval(() => {
      const left = getIdleMinutes() * 60000 - (Date.now() - last);
      setWarning(left < 60000);
      if (left <= 0 && !ending) {
        ending = true;
        void logout()
          .catch(() => {})
          .finally(() => navigate("/login"));
      }
    }, 1000);
    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, active));
    };
  }, [session, navigate]);
  return warning ? (
    <div className="idle-warning" role="alert">
      Your session will end soon due to inactivity. Interact with the page to
      stay signed in.
    </div>
  ) : null;
}
