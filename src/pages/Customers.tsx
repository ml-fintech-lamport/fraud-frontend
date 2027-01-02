import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Page, Customer } from "../api/types";
import {
  Badge,
  Card,
  Empty,
  ErrorBox,
  Heading,
  Loading,
  Pagination,
  Modal,
} from "../components/UI";
export default function Customers() {
  const cache = useQueryClient();
  const [page, setPage] = useState(0),
    [lookup, setLookup] = useState(""),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<Customer | null>(null),
    [status, setStatus] = useState("ACTIVE");
  const query = useQuery({
    queryKey: ["customers", page, search],
    queryFn: async () =>
      search
        ? {
            content: [
              await api<Customer>(
                "/api/v1/customers/" + encodeURIComponent(search),
              ),
            ],
            page: 0,
            size: 1,
            totalElements: 1,
            totalPages: 1,
          }
        : api<Page<Customer>>(`/api/v1/customers?page=${page}&size=15`).then(
            (p) => ({ ...p, totalPages: Math.ceil(p.totalElements / p.size) }),
          ),
  });
  const update = useMutation({
    mutationFn: () =>
      api<Customer>("/api/v1/customers/" + selected!.customerId, {
        method: "PUT",
        body: {
          fullName: selected!.fullName,
          country: selected!.country,
          segment: selected!.segment,
          status,
        },
      }),
    onSuccess: () => {
      setSelected(null);
      void cache.invalidateQueries({ queryKey: ["customers"] });
    },
  });
  return (
    <>
      <Heading eyebrow="CUSTOMER DIRECTORY" title="Customers">
        Look up customer records and manage their account status.
      </Heading>
      <Card title="Registered customers">
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(lookup);
            setPage(0);
          }}
        >
          <label>
            Exact customer ID
            <input
              placeholder="C-0001"
              pattern="C-[0-9]{1,10}"
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
            />
          </label>
          <button type="submit" className="button secondary">
            Find customer
          </button>
        </form>
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} />
        ) : !query.data.content.length ? (
          <Empty title="No customers yet">
            Seed simulation customers through the supplied ADMIN CLI, or use
            your existing customer setup.
          </Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Name</th>
                  <th>Country</th>
                  <th>Segment</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {query.data.content.map((c) => (
                  <tr key={c.customerId}>
                    <td className="mono">{c.customerId}</td>
                    <td>{c.fullName}</td>
                    <td>{c.country}</td>
                    <td>{c.segment}</td>
                    <td>
                      <Badge value={c.status} />
                    </td>
                    <td>
                      <button
                        className="button secondary"
                        onClick={() => {
                          setSelected(c);
                          setStatus(c.status);
                          update.reset();
                        }}
                      >
                        Change status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {query.data && !search && (
          <Pagination
            page={page}
            pages={query.data.totalPages}
            onChange={setPage}
          />
        )}
      </Card>
      {selected && (
        <Modal labelledBy="customer-title" onClose={() => setSelected(null)}>
          <h2 id="customer-title">Update {selected.customerId}</h2>
          <label>
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {["ACTIVE", "SUSPENDED", "CLOSED"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <p className="muted">
            Customer-status effects on risk decisions are not yet integrated.
          </p>
          <div className="form-actions">
            <button
              className="button secondary"
              onClick={() => setSelected(null)}
            >
              Cancel
            </button>
            <button
              className="button primary"
              disabled={update.isPending}
              onClick={() => {
                if (window.confirm(`Set ${selected.customerId} to ${status}?`))
                  update.mutate();
              }}
            >
              Confirm change
            </button>
          </div>
          {update.error && <ErrorBox error={update.error} />}
        </Modal>
      )}
    </>
  );
}
