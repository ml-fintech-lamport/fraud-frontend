import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Rules as RulePage } from "../api/types";
import { useSession } from "../auth/Auth";
import {
  Card,
  Empty,
  ErrorBox,
  Heading,
  Loading,
  Pagination,
  score,
} from "../components/UI";
export default function Rules() {
  const session = useSession(),
    cache = useQueryClient();
  const [page, setPage] = useState(0),
    [probability, setProbability] = useState(""),
    [uncertainty, setUncertainty] = useState("");
  const query = useQuery({
    queryKey: ["rules", page],
    queryFn: () => api<RulePage>(`/api/v1/decision-rules?page=${page}&size=10`),
  });
  const change = useMutation({
    mutationFn: () =>
      api("/api/v1/decision-rules", {
        method: "PUT",
        body: {
          probabilityThreshold: Number(probability),
          uncertaintyThreshold: Number(uncertainty),
        },
      }),
    onSuccess: () => {
      setProbability("");
      setUncertainty("");
      void cache.invalidateQueries({ queryKey: ["rules"] });
    },
  });
  return (
    <>
      <Heading eyebrow="DECISION POLICY" title="Decision rules">
        Versioned thresholds. Existing assessments retain their original rule
        snapshot.
      </Heading>
      <div className="two-col">
        <Card title="Active policy">
          {query.isPending ? (
            <Loading />
          ) : query.error ? (
            <ErrorBox error={query.error} />
          ) : query.data.active ? (
            <dl className="details">
              <div>
                <dt>Version</dt>
                <dd>v{query.data.active.version}</dd>
              </div>
              <div>
                <dt>Probability threshold</dt>
                <dd>{score(query.data.active.probabilityThreshold)}</dd>
              </div>
              <div>
                <dt>Uncertainty threshold</dt>
                <dd>{score(query.data.active.uncertaintyThreshold)}</dd>
              </div>
            </dl>
          ) : (
            <Empty title="No active rules">
              An administrator must configure agreed thresholds before
              evaluation can succeed.
            </Empty>
          )}
        </Card>
        {session?.role === "ADMIN" && (
          <Card title="Publish a new version">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  window.confirm(
                    "Publish these thresholds for future assessments?",
                  )
                )
                  change.mutate();
              }}
            >
              <label>
                Fraud probability threshold
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="any"
                  required
                  value={probability}
                  onChange={(e) => setProbability(e.target.value)}
                />
              </label>
              <label>
                Uncertainty threshold
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="any"
                  required
                  value={uncertainty}
                  onChange={(e) => setUncertainty(e.target.value)}
                />
              </label>
              <p className="muted">
                Use values agreed with the ML team. No calibrated defaults are
                assumed.
              </p>
              <button
                type="submit"
                className="button primary"
                disabled={change.isPending}
              >
                Publish rules
              </button>
              {change.error && <ErrorBox error={change.error} />}
            </form>
          </Card>
        )}
      </div>
      {query.data && (
        <Card title="Version history">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Probability</th>
                  <th>Uncertainty</th>
                </tr>
              </thead>
              <tbody>
                {query.data.content.map((rule) => (
                  <tr key={rule.version}>
                    <td>v{rule.version}</td>
                    <td>{score(rule.probabilityThreshold)}</td>
                    <td>{score(rule.uncertaintyThreshold)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pages={query.data.totalPages}
            onChange={setPage}
          />
        </Card>
      )}
    </>
  );
}
