import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Capabilities } from "../api/types";
import { Badge, Card, ErrorBox, Heading, Loading } from "../components/UI";
export default function System() {
  const query = useQuery({
    queryKey: ["capabilities"],
    queryFn: () => api<Capabilities>("/api/v1/simulator/capabilities"),
  });
  return (
    <>
      <Heading eyebrow="WORKSPACE CONFIGURATION" title="System readiness">
        Observed simulator configuration through the gateway.
      </Heading>
      <Card title="Simulator control">
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => void query.refetch()} />
        ) : (
          <dl className="details">
            <div>
              <dt>Control API</dt>
              <dd>
                <Badge value="AVAILABLE" />
              </dd>
            </div>
            <div>
              <dt>Held-out dataset</dt>
              <dd>
                <Badge
                  value={
                    query.data.datasetReady ? "AVAILABLE" : "NOT_CONFIGURED"
                  }
                />
              </dd>
            </div>
            <div>
              <dt>SYSTEM credentials</dt>
              <dd>
                <Badge
                  value={
                    query.data.systemConfigured
                      ? "CONFIGURED"
                      : "NOT_CONFIGURED"
                  }
                />
              </dd>
            </div>
            <div>
              <dt>Available samples</dt>
              <dd>{query.data.sampleCount}</dd>
            </div>
            <div>
              <dt>Load scenario</dt>
              <dd>{query.data.allowLoad ? "Enabled" : "Disabled"}</dd>
            </div>
            <div>
              <dt>Limits</dt>
              <dd>
                {query.data.maxRate} req/s · {query.data.maxDuration} seconds
              </dd>
            </div>
          </dl>
        )}
      </Card>
      <p className="notice">
        Service-wide health aggregation and Grafana links are not configured.
        Audit and notifications are available through the gateway.
      </p>
    </>
  );
}
