import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowUpRight, Activity, Clock3, CheckCheck } from "lucide-react";
import { api } from "../api/client";
import type { Page, Transaction, Review } from "../api/types";
import { useSession } from "../auth/Auth";
import {
  Badge,
  Card,
  Empty,
  ErrorBox,
  Heading,
  Loading,
  date,
} from "../components/UI";
export default function Dashboard() {
  const session = useSession();
  const recent = useQuery({
    queryKey: ["dashboard", "recent"],
    queryFn: () => api<Page<Transaction>>("/api/v1/transactions?size=5"),
    refetchInterval: 10000,
  });
  const open = useQuery({
    queryKey: ["dashboard", "open"],
    queryFn: () => api<Page<Review>>("/api/v1/review-cases?status=OPEN&size=1"),
    refetchInterval: 10000,
  });
  const finalized = useQuery({
    queryKey: ["dashboard", "final"],
    queryFn: () =>
      api<Page<Transaction>>("/api/v1/transactions?status=FINALIZED&size=1"),
    refetchInterval: 10000,
  });
  return (
    <>
      <Heading
        eyebrow="OPERATIONS OVERVIEW"
        title="The bigger picture."
        action={
          <span className="live-label">
            <i />
            Refreshes every 10 seconds
          </span>
        }
      >
        A shared view of automated decisions and human review.
      </Heading>
      <div className="stat-grid">
        {[
          [Activity, "Total transactions", recent],
          [Clock3, "Open reviews", open],
          [CheckCheck, "Finalized transactions", finalized],
        ].map(([Icon, label, q]) => {
          const Comp = Icon as typeof Activity;
          const query = q as typeof recent;
          return (
            <div className="stat" key={String(label)}>
              <div>
                <span>{String(label)}</span>
                <Comp size={19} />
              </div>
              <strong>
                {query.data?.totalElements.toLocaleString() ?? "—"}
              </strong>
              <small>
                {query.error
                  ? "Unable to load"
                  : query.isPending
                    ? "Loading…"
                    : "Current database total"}
              </small>
            </div>
          );
        })}
      </div>
      <div className="dashboard-grid">
        <Card
          title="Latest transactions"
          aside={
            <Link to="/transactions">
              View ledger <ArrowUpRight size={14} />
            </Link>
          }
        >
          {recent.isPending ? (
            <Loading />
          ) : recent.error ? (
            <ErrorBox error={recent.error} />
          ) : recent.data.content.length === 0 ? (
            <Empty title="Your ledger is ready">
              Transactions appear here once the platform receives an evaluation
              request.
            </Empty>
          ) : (
            <div className="activity-list">
              {recent.data.content.map((t) => (
                <Link
                  to={"/transactions/" + t.transactionId}
                  key={t.transactionId}
                >
                  <span className="activity-symbol">↗</span>
                  <div>
                    <strong>{t.transactionId}</strong>
                    <small>
                      {t.customerId} · {date(t.receivedAt)}
                    </small>
                  </div>
                  <Badge value={t.assessment?.decision || "RECEIVED"} />
                </Link>
              ))}
            </div>
          )}
        </Card>
        <section className="accent-card">
          <p className="eyebrow">THE HUMAN IN THE LOOP</p>
          <h2>
            Uncertainty deserves
            <br />a closer look.
          </h2>
          <p>
            Claim a case, inspect the assessment, and record a considered
            outcome.
          </p>
          <Link className="button light" to="/reviews">
            Open review queue <ArrowUpRight size={17} />
          </Link>
          <div className="orbit" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </section>
      </div>
      <div className="footnote">
        <span>
          Roles stay separate. Analysts resolve reviews; administrators manage
          configuration.
        </span>
        {session?.role === "ADMIN" && (
          <Link to="/simulator">Go to simulator →</Link>
        )}
      </div>
    </>
  );
}
