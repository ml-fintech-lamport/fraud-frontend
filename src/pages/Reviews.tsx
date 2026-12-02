import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Page, Review } from "../api/types";
import { useSession } from "../auth/Auth";
import {
  Badge,
  Card,
  Empty,
  ErrorBox,
  Heading,
  Loading,
  Pagination,
  date,
  Modal,
} from "../components/UI";
export default function Reviews() {
  const session = useSession()!,
    cache = useQueryClient();
  const [page, setPage] = useState(0),
    [status, setStatus] = useState("OPEN"),
    [selected, setSelected] = useState<Review | null>(null),
    [comment, setComment] = useState(""),
    [decision, setDecision] = useState("APPROVED");
  const query = useQuery({
    queryKey: ["reviews", page, status],
    queryFn: () =>
      api<Page<Review>>(
        `/api/v1/review-cases?status=${status}&page=${page}&size=10`,
      ),
    refetchInterval: 10000,
  });
  const action = useMutation({
    mutationFn: ({ id, close }: { id: number; close: boolean }) =>
      api<Review>(`/api/v1/review-cases/${id}${close ? "" : "/claim"}`, {
        method: close ? "PUT" : "POST",
        body: close ? { finalDecision: decision, comment } : undefined,
      }),
    onSuccess: () => {
      setSelected(null);
      setComment("");
      void cache.invalidateQueries({ queryKey: ["reviews"] });
      void cache.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  return (
    <>
      <Heading eyebrow="HUMAN OVERSIGHT" title="Review queue">
        Inspect the original assessment before recording a final outcome.
      </Heading>
      {session.role === "ADMIN" && (
        <p className="notice">
          Administrator access is read-only here. An assigned ANALYST must claim
          and close a review.
        </p>
      )}
      {action.error && <ErrorBox error={action.error} />}
      <Card
        title="Review cases"
        aside={
          <label className="inline-label">
            Status
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
            >
              <option>OPEN</option>
              <option>CLOSED</option>
            </select>
          </label>
        }
      >
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => void query.refetch()} />
        ) : !query.data.content.length ? (
          <Empty title="No cases in this queue">
            Transactions requiring human judgment will appear here.
          </Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Case / transaction</th>
                  <th>Opened</th>
                  <th>Owner</th>
                  <th>Outcome</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {query.data.content.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>#{r.id}</strong>
                      <Link
                        className="table-link"
                        to={
                          "/transactions/" + encodeURIComponent(r.transactionId)
                        }
                      >
                        {r.transactionId}
                      </Link>
                    </td>
                    <td>{date(r.openedAt)}</td>
                    <td>
                      {r.assignedAnalyst === session.subject
                        ? "You"
                        : r.assignedAnalyst || "Unassigned"}
                    </td>
                    <td>
                      <Badge value={r.finalDecision || r.status} />
                    </td>
                    <td>
                      {session.role === "ANALYST" &&
                        r.status === "OPEN" &&
                        (!r.assignedAnalyst ? (
                          <button
                            className="button secondary"
                            disabled={action.isPending}
                            onClick={() =>
                              action.mutate({ id: r.id, close: false })
                            }
                          >
                            Claim case
                          </button>
                        ) : r.assignedAnalyst === session.subject ? (
                          <button
                            className="button primary"
                            onClick={() => {
                              action.reset();
                              setSelected(r);
                            }}
                          >
                            Resolve
                          </button>
                        ) : (
                          <span className="muted">Assigned</span>
                        ))}
                    </td>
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
      {selected && (
        <Modal labelledBy="resolve-title" onClose={() => setSelected(null)}>
          <h2 id="resolve-title">Resolve case #{selected.id}</h2>
          <p>The outcome will finalize the transaction after event delivery.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                window.confirm(`Confirm ${decision} for case #${selected.id}?`)
              )
                action.mutate({ id: selected.id, close: true });
            }}
          >
            <label>
              Final decision
              <select
                value={decision}
                onChange={(e) => setDecision(e.target.value)}
              >
                <option value="APPROVED">Approve</option>
                <option value="REJECTED">Reject</option>
              </select>
            </label>
            <label>
              Approved review comment
              <textarea
                autoFocus
                required
                minLength={10}
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <small className="muted">
              Use an exact comment permitted by your server's review policy. Do
              not include personal data.
            </small>
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setSelected(null)}
              >
                Cancel
              </button>
              <button className="button primary" disabled={action.isPending}>
                Confirm outcome
              </button>
            </div>
            {action.error && <ErrorBox error={action.error} />}
          </form>
        </Modal>
      )}
    </>
  );
}
