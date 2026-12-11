# DevPulse

DevPulse is a developer sprint and deployment monitor customized from the Mazer Bootstrap 5 admin dashboard. It brings sprint and build KPIs, deployment activity, build trends, and service health into one dashboard.

**Live demo:** [https://mazer-dun.vercel.app/](https://mazer-dun.vercel.app/)

## UI and UX customizations

- `src/sidebar-items.json` keeps navigation focused on Dashboard, Build Velocity, Deployments, and Service Health. Each section link jumps to its matching dashboard content; demo-page links have been removed.
- `src/index.html` replaces the social profile dashboard with four KPI cards: Active Sprints, Successful Builds, Open PRs, and Avg Deploy Time.
- An ApexCharts visualization shows successful and failed builds across 12 months.
- The recent deployments table supports live text search and status filtering, with Bootstrap 5 success, warning, and failure badges.
- A service health and sprint progress panel displays status and progress bars.

## Data-driven architecture

Dashboard content is stored in `src/assets/static/data.json`:

- `kpis`: four metrics with DOM element IDs, values, deltas, and trend direction.
- `chart`: 12 month categories and successful/failed build series for ApexCharts.
- `deployments`: eight releases with service, version, branch, author, duration, ISO timestamp, and status.
- `health`: four service health or sprint progress entries with status, progress percentage, and detail text.

`src/assets/static/js/data-loader.js` uses an ES module and `fetch()` with `async/await` and `try/catch` to load the JSON. It binds KPI values and deltas, initializes or updates the ApexCharts instance, renders deployment rows and status badges, populates service health and sprint progress, and applies live search and status dropdown filters.

## Local setup and build

1. Clone the DevPulse repository and enter the project directory:

   ```sh
   git clone https://github.com/AvinashKumarPithani/mazer.git
   cd mazer
   ```

2. Install dependencies:

   ```sh
   npm install --legacy-peer-deps --ignore-scripts
   ```

3. Start the local development server:

   ```sh
   npm run dev
   ```

   Open the local URL printed by Vite in your browser.

4. Create a production build:

   ```sh
   npm run build
   ```

The repository's `.npmrc` sets `legacy-peer-deps=true` and `ignore-scripts=true` so local installs and Vercel builds bypass the upstream `vite-plugin-static-copy` Vite 5 peer dependency conflict and the `summernote` Husky post-install script. At build time, Vite copies `src/assets/static/` into `dist/assets/static/`.

## Attribution

DevPulse is based on [zuramai/mazer](https://github.com/zuramai/mazer), an MIT-licensed Bootstrap 5 dashboard template. See [LICENSE](LICENSE) for the license.
