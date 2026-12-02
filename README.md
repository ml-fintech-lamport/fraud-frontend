# Fraud operations console

The P5 frontend for the FinTech antifraud project uses React, TypeScript and Vite. Analysts can inspect transactions and process reviews. Administrators can manage rules and customers and submit transactions through the simulator.

## Run the team demo

Clone the backend delivery branch and start the demo. Docker Compose, Python 3 and OpenSSL are required.

~~~bash
git clone --branch delivery/backend-v1 https://github.com/ml-fintech-lamport/fraud-backend.git
cd fraud-backend
python3 scripts/team_demo.py
~~~

Open **http://localhost:15173**. Sign in as `admin@bank.internal` using `BOOTSTRAP_ADMIN_PASSWORD` from the backend's generated `.env`. Open **Simulator → Known cases**, then select **Run** next to a case to create a transaction with the synthetic model. The backend owns the gateway, simulator control API and inference service. [Backend delivery guide](https://github.com/ml-fintech-lamport/fraud-backend/blob/delivery/backend-v1/docs/BACKEND_DELIVERY.md)

## Develop the console

With the demo running, use Node.js 24 from this repository's root.

~~~bash
npm ci
GATEWAY_URL=http://127.0.0.1:18080 npm run dev
~~~

Open the local URL printed by Vite. With the standard backend stack, `npm run dev` uses the gateway on port 8080. Run `npm test` for the session checks and `npm run build` for the production build. The available HTTP operations are listed in the [backend contract](https://github.com/ml-fintech-lamport/fraud-backend/blob/delivery/backend-v1/contracts/http/backend.v1.yaml).

## Release image

Tag the release commit `v` followed by the version in `package.json`. GitHub Actions builds the console for Linux AMD64 and ARM64, publishes the version to `ghcr.io/ml-fintech-lamport/fraud-frontend`, and attaches Docker image archives and checksums to the [GitHub release](https://github.com/ml-fintech-lamport/fraud-frontend/releases).

Nginx listens on port 8088 and forwards same-origin `/api/` requests to `api-gateway:8080`. The image includes `public/config.json`. Deployments can mount their own file read-only at `/usr/share/nginx/html/config.json`. Browser configuration is public and may contain demo customer IDs and the idle timeout.
