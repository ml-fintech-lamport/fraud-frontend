import { NavLink, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeftRight,
  ClipboardCheck,
  FlaskConical,
  LayoutDashboard,
  ScatterChart,
  LogOut,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { RequireRole, SessionGuard, useSession } from "./auth/Auth";
import { logout } from "./api/client";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Transactions, { TransactionDetail } from "./pages/Transactions";
import Reviews from "./pages/Reviews";
import Customers from "./pages/Customers";
import Rules from "./pages/Rules";
import Simulator from "./pages/Simulator";
import System from "./pages/System";
import Projections from "./pages/Projections";
function Shell() {
  const session = useSession()!,
    navigate = useNavigate();
  return (
    <div className="workspace">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-icon">
            <ShieldCheck size={24} />
          </span>
          <span>
            Sentinel<small>FRAUD OPERATIONS</small>
          </span>
        </NavLink>
        <p className="nav-label">WORKSPACE</p>
        <nav aria-label="Main navigation">
          {[
            [LayoutDashboard, "Overview", "/"],
            [ArrowLeftRight, "Transactions", "/transactions"],
            [ClipboardCheck, "Review queue", "/reviews"],
            [SlidersHorizontal, "Decision rules", "/rules"],
            [ScatterChart, "Data projections", "/projections"],
          ].map(([Icon, label, to]) => {
            const I = Icon as typeof Activity;
            return (
              <NavLink key={String(to)} to={String(to)} end={to === "/"}>
                <I size={18} />
                {String(label)}
              </NavLink>
            );
          })}
          {session.role === "ADMIN" && (
            <>
              <p className="nav-label">ADMINISTRATION</p>
              <NavLink to="/simulator">
                <FlaskConical size={18} />
                Simulator
              </NavLink>
              <NavLink to="/customers">
                <Users size={18} />
                Customers
              </NavLink>
              <NavLink to="/system">
                <Settings2 size={18} />
                System
              </NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-badge">
            <span>{session.role === "ADMIN" ? "AD" : "AN"}</span>
            <div>
              <strong>
                {session.role === "ADMIN" ? "Administrator" : "Analyst"}
              </strong>
              <small>Account #{session.subject}</small>
            </div>
            <button
              aria-label="Sign out"
              title="Sign out"
              onClick={() =>
                void logout()
                  .catch(() => {})
                  .finally(() => navigate("/login"))
              }
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <span>
            Antifraud platform <span className="slash">/</span> Operations
            console
          </span>
          <span className="topbar-right">
            <span className="environment-tag">LOCAL WORKSPACE</span>
            <button
              className="mobile-signout"
              aria-label="Sign out"
              onClick={() =>
                void logout()
                  .catch(() => {})
                  .finally(() => navigate("/login"))
              }
            >
              <LogOut size={18} />
            </button>
            <span className="avatar">
              {session.role === "ADMIN" ? "AD" : "AN"}
            </span>
          </span>
        </header>
        <main id="main" className="content">
          <Outlet />
        </main>
        <footer className="footer">
          Sentinel / Antifraud MLOps
          <span>Human judgment. Traceable decisions.</span>
        </footer>
      </div>
    </div>
  );
}
export default function App() {
  return (
    <>
      <SessionGuard />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <RequireRole roles={["ADMIN", "ANALYST"]}>
              <Shell />
            </RequireRole>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="transactions/:id" element={<TransactionDetail />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="rules" element={<Rules />} />
          <Route path="projections" element={<Projections />} />
          <Route
            path="customers"
            element={
              <RequireRole roles={["ADMIN"]}>
                <Customers />
              </RequireRole>
            }
          />
          <Route
            path="simulator"
            element={
              <RequireRole roles={["ADMIN"]}>
                <Simulator />
              </RequireRole>
            }
          />
          <Route
            path="system"
            element={
              <RequireRole roles={["ADMIN"]}>
                <System />
              </RequireRole>
            }
          />
          <Route
            path="403"
            element={
              <div className="empty">
                <h1>Access restricted</h1>
                <p>Your role cannot access this page.</p>
                <NavLink to="/">Return to overview</NavLink>
              </div>
            }
          />
          <Route
            path="*"
            element={
              <div className="empty">
                <h1>Page not available</h1>
                <NavLink to="/">Return to overview</NavLink>
              </div>
            }
          />
        </Route>
      </Routes>
    </>
  );
}
