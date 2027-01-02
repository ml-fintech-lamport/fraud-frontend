import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Page, Transaction } from "../api/types";
import {
  Badge,
  Card,
  Empty,
  ErrorBox,
  Heading,
  Loading,
  Pagination,
  date,
  score,
} from "../components/UI";
export default function Transactions() {
  const [page, setPage] = useState(0),
    [status, setStatus] = useState(""),
    [customer, setCustomer] = useState(""),
    [input, setInput] = useState("");
  const query = useQuery({
    queryKey: ["transactions", page, status, customer],
    queryFn: () =>
      api<Page<Transaction>>(
        `/api/v1/transactions?page=${page}&size=15${status ? "&status=" + status : ""}${customer ? "&customerId=" + encodeURIComponent(customer) : ""}`,
      ),
  });
  return (
    <>
      <Heading eyebrow="PAYMENT ACTIVITY" title="Transactions">
        Every evaluation, with its original decision preserved.
      </Heading>
      <Card
        title="Transaction ledger"
        aside={
          <span className="muted">
            {query.data?.totalElements ?? "—"} records
          </span>
        }
      >
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            setCustomer(input);
            setPage(0);
          }}
        >
          <label>
            Status
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All statuses</option>
              {["RECEIVED", "EVALUATED", "PENDING_REVIEW", "FINALIZED"].map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Customer ID
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="C-0001"
              pattern="C-[0-9]{1,10}"
            />
          </label>
          <button type="submit" className="button secondary">
            Apply filter
          </button>
        </form>
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => void query.refetch()} />
        ) : query.data.content.length === 0 ? (
          <Empty title="No transactions found">
            Evaluated transactions will appear here. Adjust your filters or
            submit a simulation.
          </Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Decision</th>
                  <th>Status</th>
                  <th>Received</th>
                </tr>
              </thead>
              <tbody>
                {query.data.content.map((t) => (
                  <tr key={t.transactionId}>
                    <td>
                      <Link
                        className="table-link"
                        to={
                          "/transactions/" + encodeURIComponent(t.transactionId)
                        }
                      >
                        {t.transactionId}
                      </Link>
                      {t.transactionId.startsWith("man") && (
                        <small className="muted">Manual submission</small>
                      )}
                    </td>
                    <td>{t.customerId}</td>
                    <td className="mono">
                      {t.amount.toFixed(2)} {t.currency}
                    </td>
                    <td>
                      {t.assessment ? (
                        <Badge value={t.assessment.decision} />
                      ) : (
                        <span className="muted">Awaiting evaluation</span>
                      )}
                    </td>
                    <td>
                      <Badge value={t.status} />
                    </td>
                    <td className="muted">{date(t.receivedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {query.data && (
          <Pagination
            page={page}
            pages={query.data.totalPages}
            onChange={setPage}
          />
        )}
      </Card>
    </>
  );
}
export function TransactionDetail() {
  const { id = "" } = useParams();
  const query = useQuery({
    queryKey: ["transaction", id],
    queryFn: () =>
      api<Transaction>("/api/v1/transactions/" + encodeURIComponent(id)),
    refetchInterval: (q) =>
      q.state.data?.status === "PENDING_REVIEW" ? 3000 : false,
  });
  const t = query.data;
  return (
    <>
      <Heading
        eyebrow="TRANSACTION DETAIL"
        title={id}
        action={
          <Link className="button secondary" to="/transactions">
            Back to ledger
          </Link>
        }
      />
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} />
      ) : (
        t && (
          <>
            <Card title="Evaluation" aside={<Badge value={t.status} />}>
              <dl className="details">
                <div>
                  <dt>Customer</dt>
                  <dd>{t.customerId}</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd>
                    {t.amount.toFixed(2)} {t.currency}
                  </dd>
                </div>
                <div>
                  <dt>Original decision</dt>
                  <dd>
                    {t.assessment ? (
                      <Badge value={t.assessment.decision} />
                    ) : (
                      "Awaiting evaluation"
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Reason</dt>
                  <dd>{t.assessment?.reason || "—"}</dd>
                </div>
                <div>
                  <dt>Fraud probability</dt>
                  <dd>{score(t.assessment?.fraudProbability)}</dd>
                </div>
                <div>
                  <dt>Uncertainty</dt>
                  <dd>{score(t.assessment?.uncertainty)}</dd>
                </div>
                <div>
                  <dt>Model version</dt>
                  <dd>{t.assessment?.modelVersion || "Unavailable"}</dd>
                </div>
                <div>
                  <dt>Received</dt>
                  <dd>{date(t.receivedAt)}</dd>
                </div>
              </dl>
            </Card>
            <Card title="Human review">
              {t.review ? (
                <>
                  <Badge value={t.review.finalDecision} />
                  <p>
                    Case #{t.review.caseId} · {date(t.review.reviewedAt)}
                  </p>
                  <p className="muted">
                    The original evaluation remains unchanged for idempotent
                    replay.
                  </p>
                </>
              ) : (
                <Empty
                  title={
                    t.status === "PENDING_REVIEW"
                      ? "Awaiting analyst review"
                      : "No completed review"
                  }
                >
                  Review outcomes appear after the completion event is
                  processed.
                </Empty>
              )}
            </Card>
          </>
        )
      )}
    </>
  );
}
