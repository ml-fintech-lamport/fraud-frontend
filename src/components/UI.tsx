import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { ApiError } from "../api/client";
import type { Result } from "../api/types";
export function Badge({ value }: { value: string }) {
  return (
    <span className={"badge badge-" + value.toLowerCase()}>
      {value.replaceAll("_", " ")}
    </span>
  );
}
export function ErrorBox({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const e = error instanceof Error ? error : new Error("Request failed.");
  return (
    <div role="alert" className="notice error">
      <strong>{e.message}</strong>
      {e instanceof ApiError && (
        <>
          {e.traceId && (
            <small>
              Trace: <code>{e.traceId}</code>
            </small>
          )}
          {e.retryAfter && <small>Retry after {e.retryAfter} seconds.</small>}
        </>
      )}
      {retry && (
        <button className="button secondary" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="empty-mark">↗</span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      Loading current data…
    </div>
  );
}
export function Heading({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {children && <p className="subtitle">{children}</p>}
      </div>
      {action}
    </header>
  );
}
export function Card({
  title,
  children,
  aside,
}: {
  title: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="card">
      <div className="card-heading">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
}) {
  return (
    <div className="pagination">
      <span>
        Page {pages ? page + 1 : 0} of {pages}
      </span>
      <button disabled={page === 0} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <button disabled={page + 1 >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  );
}
export const date = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString() : "—";
export const score = (value: number | null | undefined) =>
  value == null ? "Unavailable" : (value * 100).toFixed(1) + "%";
export function ResultCard({ result }: { result: Result }) {
  return (
    <div className="result">
      <div className="result-title">
        <Badge value={result.decision || "ERROR"} />
        <code>{result.transactionId}</code>
      </div>
      <dl className="details">
        <div>
          <dt>Reason</dt>
          <dd>{result.reason || result.error}</dd>
        </div>
        <div>
          <dt>Ground truth</dt>
          <dd>{result.groundTruth}</dd>
        </div>
        <div>
          <dt>Probability</dt>
          <dd>{score(result.fraudProbability)}</dd>
        </div>
        <div>
          <dt>Uncertainty</dt>
          <dd>{score(result.uncertainty)}</dd>
        </div>
        <div>
          <dt>Latency</dt>
          <dd>{result.latencyMs.toFixed(0)} ms</dd>
        </div>
        <div>
          <dt>HTTP status</dt>
          <dd>{result.httpStatus || "Transport error"}</dd>
        </div>
      </dl>
      <p>{result.verdict.replaceAll("_", " ")}</p>
      {result.retryAfter !== undefined && (
        <p className="notice">Retry after {result.retryAfter} seconds.</p>
      )}
      {result.featuresAdjusted && (
        <p className="notice">
          Amount features were adjusted. Ground truth is unknown.
        </p>
      )}
      <small>
        Model: {result.modelVersion || "Unavailable"} · Instance:{" "}
        {result.servedBy || "Not reported"}
      </small>
      <div className="trace">
        Trace <code>{result.traceId}</code>
        <button
          onClick={() => void navigator.clipboard?.writeText(result.traceId)}
        >
          Copy
        </button>
      </div>
    </div>
  );
}

export function Modal({
  labelledBy,
  onClose,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}
