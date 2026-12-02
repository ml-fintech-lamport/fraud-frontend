import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { configure } from "./api/client";
import App from "./App";
import "./style.css";
const root = ReactDOM.createRoot(document.getElementById("root")!);
const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 10000 },
    mutations: { retry: false },
  },
});
configure()
  .then(() =>
    root.render(
      <React.StrictMode>
        <QueryClientProvider client={client}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </QueryClientProvider>
      </React.StrictMode>,
    ),
  )
  .catch(() =>
    root.render(
      <main className="empty">
        <h1>Console configuration unavailable</h1>
        <p>Check that config.json is served from this origin, then reload.</p>
      </main>,
    ),
  );
