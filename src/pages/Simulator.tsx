import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Play, Square, Download, ArrowUpRight } from "lucide-react";
import { api, getSimulatorCustomerCount } from "../api/client";
import type {
  Capabilities,
  Known,
  KnownResult,
  Result,
  Run,
  Customer,
  Page,
} from "../api/types";
import {
  Badge,
  Card,
  Empty,
  ErrorBox,
  Heading,
  Loading,
  ResultCard,
} from "../components/UI";
const runSchema = z.object({
  scenario: z.enum(["normal", "spike", "load", "demo", "custom"]),
  rate: z.number().positive().max(150),
  duration: z.number().positive().max(3600),
  fraudRatio: z.number().min(0).max(1),
  duplicateRatio: z.number().min(0).max(1),
  seed: z.number().int(),
  customerCount: z.number().int().min(1).max(1000),
});
export default function Simulator() {
  const cache = useQueryClient();
  const cap = useQuery({
    queryKey: ["capabilities"],
    queryFn: () => api<Capabilities>("/api/v1/simulator/capabilities"),
  });
  const runs = useQuery({
    queryKey: ["runs"],
    queryFn: () => api<{ content: Run[] }>("/api/v1/simulator/runs"),
    refetchInterval: 2000,
  });
  const [selected, setSelected] = useState("");
  const current =
    runs.data?.content.find((r) => r.runId === selected) ||
    runs.data?.content[0];
  const [downloadError, setDownloadError] = useState<unknown>();
  const form = useForm<z.infer<typeof runSchema>>({
    resolver: zodResolver(runSchema),
    defaultValues: {
      scenario: "custom",
      rate: 5,
      duration: 60,
      fraudRatio: 0.02,
      duplicateRatio: 0.02,
      seed: 1,
      customerCount: getSimulatorCustomerCount(),
    },
  });
  const scenario = form.watch("scenario");
  const start = useMutation({
    mutationFn: (body: z.infer<typeof runSchema>) =>
      api<Run>("/api/v1/simulator/runs", { method: "POST", body }),
    onSuccess: (r) => {
      setSelected(r.runId);
      void cache.invalidateQueries({ queryKey: ["runs"] });
    },
  });
  const stop = useMutation({
    mutationFn: () =>
      api<Run>(`/api/v1/simulator/runs/${current!.runId}/stop`, {
        method: "POST",
      }),
    onSuccess: () => void cache.invalidateQueries({ queryKey: ["runs"] }),
  });
  const busy = runs.data?.content.some((r) => r.status === "RUNNING");
  const available = cap.data?.datasetReady && cap.data.systemConfigured;
  return (
    <>
      <Heading
        eyebrow="CONTROLLED EXPERIMENTS"
        title="Transaction simulator"
        action={<span className="environment-tag">SIMULATED TRAFFIC</span>}
      >
        Real held-out samples. Labels stay outside the decision platform.
      </Heading>
      {cap.error && (
        <ErrorBox error={cap.error} retry={() => void cap.refetch()} />
      )}{" "}
      {cap.data && !cap.data.datasetReady && (
        <div className="notice">
          <strong>Dataset not connected</strong>
          <p>{cap.data.datasetMessage}</p>
          <small>No fabricated samples or model outcomes are displayed.</small>
        </div>
      )}
      {cap.data && !cap.data.systemConfigured && (
        <div className="notice">
          The simulator's server-side SYSTEM credentials are not configured.
        </div>
      )}
      <div className="sim-grid">
        <Card
          title="Automatic execution"
          aside={<span className="step">01</span>}
        >
          <form
            onSubmit={form.handleSubmit((v) => {
              if (
                v.scenario !== "load" ||
                window.confirm(
                  "Start the load scenario? Gateway quotas remain enforced.",
                )
              )
                start.mutate(v);
            })}
          >
            <label>
              Scenario
              <select {...form.register("scenario")}>
                {["custom", "normal", "spike", "demo", "load"].map((s) => (
                  <option
                    key={s}
                    value={s}
                    disabled={s === "load" && !cap.data?.allowLoad}
                  >
                    {s === "custom"
                      ? "Custom traffic"
                      : s[0].toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            {scenario === "custom" && (
              <div className="form-grid">
                <label>
                  Requests / second
                  <input
                    type="number"
                    step="any"
                    min="0.1"
                    max={cap.data?.maxRate || 20}
                    {...form.register("rate", { valueAsNumber: true })}
                  />
                </label>
                <label>
                  Duration (seconds)
                  <input
                    type="number"
                    min="1"
                    max={cap.data?.maxDuration || 300}
                    {...form.register("duration", { valueAsNumber: true })}
                  />
                </label>
                <label>
                  Fraud ratio (0–1)
                  <input
                    type="number"
                    step=".01"
                    min="0"
                    max="1"
                    {...form.register("fraudRatio", { valueAsNumber: true })}
                  />
                </label>
                <label>
                  Replay ratio (0–1)
                  <input
                    type="number"
                    step=".01"
                    min="0"
                    max="1"
                    {...form.register("duplicateRatio", {
                      valueAsNumber: true,
                    })}
                  />
                </label>
              </div>
            )}
            <div className="form-grid">
              <label>
                Random seed
                <input
                  type="number"
                  {...form.register("seed", { valueAsNumber: true })}
                />
              </label>
              <label>
                Seeded customer pool
                <input
                  type="number"
                  min="1"
                  max="1000"
                  {...form.register("customerCount", { valueAsNumber: true })}
                />
              </label>
            </div>
            <p className="muted">
              Server limit: {cap.data?.maxRate ?? "—"} req/s ·{" "}
              {cap.data?.maxDuration ?? "—"} seconds. One run at a time.
            </p>
            {scenario === "demo" && (
              <p className="notice">
                The demo signals when to stop and restart ML externally. It
                never controls Docker or Kubernetes.
              </p>
            )}
            {Object.keys(form.formState.errors).length > 0 && (
              <p role="alert" className="field-error">
                Check the rate, duration, ratios and customer pool.
              </p>
            )}
            <button
              type="submit"
              className="button primary"
              disabled={!available || busy || start.isPending}
            >
              <Play size={15} />
              {start.isPending ? "Starting…" : "Start execution"}
            </button>
            {start.error && <ErrorBox error={start.error} />}
          </form>
        </Card>
        <Card
          title="Live run"
          aside={
            current ? (
              <Badge value={current.status} />
            ) : (
              <span className="step">02</span>
            )
          }
        >
          {runs.isPending ? (
            <Loading />
          ) : runs.error ? (
            <ErrorBox error={runs.error} />
          ) : !current ? (
            <Empty title="Ready when you are">
              Start an execution to see decisions, latency and ground-truth
              comparisons.
            </Empty>
          ) : (
            <>
              <label className="sr-only" htmlFor="run-history">
                Run history
              </label>
              <select
                id="run-history"
                value={current.runId}
                onChange={(e) => setSelected(e.target.value)}
              >
                {runs.data?.content.map((r) => (
                  <option key={r.runId} value={r.runId}>
                    {r.runId} · {r.status}
                  </option>
                ))}
              </select>
              <p className="run-phase">{current.phase}</p>
              {current.failure && (
                <p className="notice error">{current.failure}</p>
              )}
              <div className="mini-stats">
                <div>
                  <strong>{current.requests}</strong>
                  <span>Responses</span>
                </div>
                <div>
                  <strong>
                    {current.latencyMs.p50.toFixed(0)}
                    <small>ms</small>
                  </strong>
                  <span>p50 latency</span>
                </div>
                <div>
                  <strong>
                    {current.latencyMs.p95.toFixed(0)}
                    <small>ms</small>
                  </strong>
                  <span>p95 latency</span>
                </div>
              </div>
              <div className="decision-strip">
                {["APPROVE", "REVIEW", "BLOCK"].map((d) => (
                  <div key={d}>
                    <Badge value={d} />
                    <strong>{current.decisions[d] || 0}</strong>
                  </div>
                ))}
              </div>
              <table className="matrix">
                <caption>
                  Ground truth × platform decision · unique automatic
                  submissions
                </caption>
                <thead>
                  <tr>
                    <th>Truth</th>
                    <th>Approve</th>
                    <th>Review</th>
                    <th>Block</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>Legitimate</th>
                    <td>{current.verdicts.LEGIT_APPROVED || 0}</td>
                    <td>{current.verdicts.LEGIT_REVIEWED || 0}</td>
                    <td>{current.verdicts.LEGIT_BLOCKED || 0}</td>
                  </tr>
                  <tr>
                    <th>Fraud</th>
                    <td>{current.verdicts.FRAUD_MISSED || 0}</td>
                    <td>{current.verdicts.FRAUD_REVIEWED || 0}</td>
                    <td>{current.verdicts.FRAUD_BLOCKED || 0}</td>
                  </tr>
                </tbody>
              </table>
              <p className="muted">
                Identical replays: {current.identicalReplays}/
                {current.duplicateRequests} · Late sends:{" "}
                {current.envois_en_retard} · Dropped: {current.dropped}
              </p>
              <p className="muted">
                Fallback: {(current.fallbackRate * 100).toFixed(1)}% · HTTP
                responses:{" "}
                {Object.entries(current.httpStatuses)
                  .map(([s, n]) => `${s}: ${n}`)
                  .join(" · ") || "None yet"}
              </p>
              <div className="form-actions">
                {current.status === "RUNNING" ? (
                  <button
                    className="button danger"
                    disabled={stop.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Stop scheduling new transactions and drain in-flight requests?",
                        )
                      )
                        stop.mutate();
                    }}
                  >
                    <Square size={14} />
                    Stop run
                  </button>
                ) : (
                  <button
                    className="button secondary"
                    onClick={async () => {
                      setDownloadError(undefined);
                      try {
                        const report = await api<Run>(
                          `/api/v1/simulator/runs/${current.runId}/report`,
                        );
                        const url = URL.createObjectURL(
                          new Blob([JSON.stringify(report, null, 2)], {
                            type: "application/json",
                          }),
                        );
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = current.runId + ".json";
                        a.click();
                        URL.revokeObjectURL(url);
                      } catch (e) {
                        setDownloadError(e);
                      }
                    }}
                  >
                    <Download size={16} />
                    Download report
                  </button>
                )}
              </div>
              {stop.error && <ErrorBox error={stop.error} />}{" "}
              {downloadError && <ErrorBox error={downloadError} />}
            </>
          )}
        </Card>
      </div>
      <div className="two-col">
        <Manual available={!!available} />
        <KnownCases available={!!available} />
      </div>
    </>
  );
}
function Manual({ available }: { available: boolean }) {
  const [source, setSource] = useState("SAMPLE"),
    [customer, setCustomer] = useState(""),
    [amount, setAmount] = useState(""),
    [currency, setCurrency] = useState("EUR"),
    [profile, setProfile] = useState("LEGIT"),
    [sampleId, setSampleId] = useState(""),
    [features, setFeatures] = useState(""),
    [validation, setValidation] = useState("");
  const customers = useQuery({
    queryKey: ["manual-customers"],
    queryFn: () => api<Page<Customer>>("/api/v1/customers?size=100"),
  });
  const send = useMutation({
    mutationFn: (body: unknown) =>
      api<Result>("/api/v1/simulator/transactions", { method: "POST", body }),
  });
  return (
    <Card title="Manual transaction" aside={<span className="step">03</span>}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setValidation("");
          try {
            const body: Record<string, unknown> = {
              customerId: customer,
              currency,
              source,
            };
            if (amount) body.amount = Number(amount);
            if (source === "CUSTOM") {
              const parsed = JSON.parse(features);
              if (
                typeof parsed !== "object" ||
                parsed === null ||
                Array.isArray(parsed) ||
                !Object.keys(parsed).length ||
                Object.keys(parsed).length > 64 ||
                Object.values(parsed).some(
                  (v) => typeof v !== "number" || !Number.isFinite(v),
                )
              )
                throw new Error(
                  "Enter an object with at most 64 finite numeric features.",
                );
              body.features = parsed;
              if (!amount)
                throw new Error("A custom transaction requires an amount.");
            } else if (sampleId) body.sampleId = sampleId;
            else body.profile = profile;
            send.mutate(body);
          } catch (err) {
            setValidation(
              err instanceof Error ? err.message : "Invalid features.",
            );
          }
        }}
      >
        <label>
          Customer ID
          <input
            required
            list="customer-ids"
            pattern="C-[0-9]{1,10}"
            placeholder="Search or enter C-0001"
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
          />
          <datalist id="customer-ids">
            {customers.data?.content.map((c) => (
              <option key={c.customerId} value={c.customerId}>
                {c.fullName}
              </option>
            ))}
          </datalist>
        </label>
        {customers.error && (
          <small className="muted">
            Customer suggestions unavailable. You can enter an existing ID.
          </small>
        )}
        <div className="form-grid">
          <label>
            Amount {source === "SAMPLE" && "(optional override)"}
            <input
              type="number"
              step=".01"
              min=".01"
              required={source === "CUSTOM"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Use sample amount"
            />
          </label>
          <label>
            Currency
            <input
              required
              pattern="[A-Z]{3}"
              maxLength={3}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            />
          </label>
        </div>
        <label>
          Feature source
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="SAMPLE">Held-out sample</option>
            <option value="CUSTOM">Custom JSON · advanced</option>
          </select>
        </label>
        {source === "SAMPLE" ? (
          <div className="form-grid">
            <label>
              Profile
              <select
                value={profile}
                disabled={!!sampleId}
                onChange={(e) => setProfile(e.target.value)}
              >
                <option value="LEGIT">Legitimate</option>
                <option value="FRAUD">Fraud</option>
              </select>
            </label>
            <label>
              Specific sample ID
              <input
                value={sampleId}
                onChange={(e) => setSampleId(e.target.value)}
                placeholder="Optional"
              />
            </label>
          </div>
        ) : (
          <label>
            Numeric features
            <textarea
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
              required
              placeholder="Paste JSON matching the ML team's feature schema"
            />
          </label>
        )}
        <p className="muted">
          Manual submissions are excluded from automatic performance metrics.
          Adjusting the amount makes the ground truth unknown.
        </p>
        {validation && (
          <p className="field-error" role="alert">
            {validation}
          </p>
        )}
        <button
          type="submit"
          className="button primary"
          disabled={!available || send.isPending}
        >
          Submit transaction <ArrowUpRight size={16} />
        </button>
      </form>
      {send.error && <ErrorBox error={send.error} />}{" "}
      {send.data && <ResultCard result={send.data} />}
    </Card>
  );
}
function KnownCases({ available }: { available: boolean }) {
  const query = useQuery({
    queryKey: ["known"],
    queryFn: () =>
      api<{
        content: Known[];
        modelVersion: string | null;
        rulesVersion: number | null;
      }>("/api/v1/simulator/known-cases"),
  });
  const [results, setResults] = useState<Record<string, KnownResult>>({});
  const run = useMutation({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) {
        const result = await api<KnownResult>(
          `/api/v1/simulator/known-cases/${encodeURIComponent(id)}/run`,
          { method: "POST" },
        );
        setResults((old) => ({ ...old, [id]: result }));
      }
    },
  });
  return (
    <Card title="Known cases" aside={<span className="step">04</span>}>
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} />
      ) : !query.data.content.length ? (
        <Empty title="No known cases supplied">
          The ML team selects real rows and pins the expected model and rules
          versions. Expectations will appear here after that handoff.
        </Empty>
      ) : (
        <>
          <p className="muted">
            Model {query.data.modelVersion || "Unspecified"} · Rules{" "}
            {query.data.rulesVersion ?? "Unspecified"}. Version mismatches are
            marked UNVERIFIED.
          </p>
          <button
            className="button secondary"
            disabled={!available || run.isPending}
            onClick={() => run.mutate(query.data.content.map((c) => c.id))}
          >
            Run all cases
          </button>
          <div className="known-list">
            {query.data.content.map((c) => (
              <div key={c.id}>
                <div>
                  <strong>{c.title || c.id}</strong>
                  <small>
                    {Object.entries(c.expected)
                      .map(([k, v]) => `${k}: ${String(v)}`)
                      .join(" · ")}
                  </small>
                  {results[c.id] && (
                    <>
                      <Badge value={results[c.id].comparison} />
                      <small>
                        Observed: HTTP {results[c.id].result.httpStatus} ·{" "}
                        {results[c.id].result.decision ||
                          results[c.id].result.error}
                      </small>
                    </>
                  )}
                </div>
                <button
                  className="button secondary"
                  disabled={!available || run.isPending}
                  onClick={() => run.mutate([c.id])}
                >
                  Run
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      {run.error && <ErrorBox error={run.error} />}
    </Card>
  );
}
