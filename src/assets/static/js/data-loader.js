const statusStyles = {
  success: { label: "Success", badge: "bg-success" },
  warning: { label: "Warning", badge: "bg-warning" },
  failed: { label: "Failed", badge: "bg-danger" },
};

function renderKpis(kpis) {
  kpis.forEach(({ id, deltaId, value, delta, trend }) => {
    const valueElement = document.getElementById(id);
    const deltaElement = document.getElementById(deltaId);
    if (valueElement) valueElement.textContent = value;
    if (deltaElement) {
      deltaElement.textContent = delta;
      deltaElement.classList.remove("text-success", "text-danger", "text-muted");
      deltaElement.classList.add(trend === "up" ? "text-success" : trend === "down" ? "text-danger" : "text-muted");
    }
  });
}

function renderChart(chartData) {
  const chartElement = document.getElementById("chart-deployments");
  if (!chartElement || !window.ApexCharts) return;

  const options = {
    chart: { type: "area", height: 320, toolbar: { show: false }, fontFamily: "Nunito, sans-serif" },
    series: chartData.series,
    colors: ["#198754", "#dc3545"],
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 3 },
    fill: { type: "gradient", gradient: { opacityFrom: 0.24, opacityTo: 0.02 } },
    xaxis: { categories: chartData.categories },
    yaxis: { min: 0, labels: { formatter: (value) => Math.round(value) } },
    legend: { position: "top", horizontalAlign: "right" },
    grid: { borderColor: "#e9ecef", strokeDashArray: 4 },
    tooltip: { shared: true, intersect: false },
  };

  if (chartElement._devPulseChart) {
    chartElement._devPulseChart.updateOptions(options);
  } else {
    chartElement._devPulseChart = new ApexCharts(chartElement, options);
    chartElement._devPulseChart.render();
  }
}

function renderDeployments(deployments) {
  const tbody = document.getElementById("deployments-table-body");
  if (!tbody) return;

  tbody.replaceChildren();
  deployments.forEach((deployment) => {
    const row = document.createElement("tr");
    row.dataset.status = deployment.status;

    [deployment.service, deployment.version, deployment.branch, deployment.author, deployment.duration].forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      if (index === 0) cell.classList.add("fw-bold");
      row.append(cell);
    });

    const timestampCell = document.createElement("td");
    const timestamp = new Date(deployment.timestamp);
    timestampCell.textContent = Number.isNaN(timestamp.getTime())
      ? deployment.timestamp
      : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(timestamp);
    timestampCell.dateTime = deployment.timestamp;
    row.append(timestampCell);

    const statusCell = document.createElement("td");
    const status = statusStyles[deployment.status] ?? statusStyles.failed;
    const badge = document.createElement("span");
    badge.className = `badge status-pill ${status.badge}`;
    badge.textContent = status.label;
    statusCell.append(badge);
    row.append(statusCell);
    tbody.append(row);
  });

  const searchInput = document.getElementById("deployment-search");
  const statusFilter = document.getElementById("deployment-status-filter");
  const applyFilters = () => {
    const query = searchInput?.value.trim().toLocaleLowerCase() ?? "";
    const selectedStatus = statusFilter?.value ?? "all";
    tbody.querySelectorAll("tr").forEach((row) => {
      const matchesSearch = row.textContent.toLocaleLowerCase().includes(query);
      const matchesStatus = selectedStatus === "all" || row.dataset.status === selectedStatus;
      row.hidden = !(matchesSearch && matchesStatus);
    });
  };

  searchInput?.addEventListener("input", applyFilters);
  statusFilter?.addEventListener("change", applyFilters);
  applyFilters();
}

function renderHealth(items) {
  const list = document.getElementById("service-health-list");
  if (!list) return;

  list.replaceChildren();
  items.forEach((item) => {
    const wrapper = document.createElement("div");
    wrapper.className = "col-12 col-md-6";
    const panel = document.createElement("div");
    panel.className = "h-100 border rounded p-3";
    const heading = document.createElement("div");
    heading.className = "d-flex justify-content-between align-items-center mb-2";
    const name = document.createElement("span");
    name.className = "fw-bold";
    name.textContent = item.name;
    const badge = document.createElement("span");
    badge.className = `badge status-pill bg-${item.statusType}`;
    badge.textContent = item.status;
    heading.append(name, badge);

    const progress = Math.max(0, Math.min(100, Number(item.progress) || 0));
    const progressTrack = document.createElement("div");
    progressTrack.className = "progress progress-sm";
    progressTrack.setAttribute("role", "progressbar");
    progressTrack.setAttribute("aria-label", `${item.name} progress`);
    progressTrack.setAttribute("aria-valuenow", String(progress));
    progressTrack.setAttribute("aria-valuemin", "0");
    progressTrack.setAttribute("aria-valuemax", "100");
    const progressBar = document.createElement("div");
    progressBar.className = `progress-bar bg-${item.statusType}`;
    progressBar.style.width = `${progress}%`;
    progressTrack.append(progressBar);

    const detail = document.createElement("small");
    detail.className = "text-muted";
    detail.textContent = item.detail;
    panel.append(heading, progressTrack, detail);
    wrapper.append(panel);
    list.append(wrapper);
  });
}

function initSidebarNavigation() {
  const sidebar = document.querySelector(".sidebar-menu");
  if (!sidebar) return;

  const links = [...sidebar.querySelectorAll(".sidebar-link")];
  const menuItems = [...sidebar.querySelectorAll(".sidebar-item")];
  const sectionIds = ["kpi-section", "deployments-section", "analytics-section"];
  const sections = sectionIds
    .map((id) => ({ id, element: document.getElementById(id) }))
    .filter(({ element }) => element);

  const setActiveItem = (item) => {
    menuItems.forEach((menuItem) => menuItem.classList.remove("active"));
    item?.classList.add("active");
  };
  const linkForHash = (hash) => links.find((link) => link.getAttribute("href") === hash);
  const dashboardLink =
    links.find((link) => {
      try {
        return new URL(link.href, window.location.href).pathname === window.location.pathname;
      } catch {
        return false;
      }
    }) ?? links.find((link) => link.textContent.trim() === "Dashboard");

  const activateHash = () => {
    const hash = window.location.hash;
    const targetLink = hash && hash !== "#top" ? linkForHash(hash) : dashboardLink;
    setActiveItem(targetLink?.closest(".sidebar-item") ?? dashboardLink?.closest(".sidebar-item"));
  };

  let clickedSectionId = null;
  let releaseClickedSectionTimer;
  const setClickedSection = (id) => {
    clickedSectionId = id;
    window.clearTimeout(releaseClickedSectionTimer);
    releaseClickedSectionTimer = window.setTimeout(() => {
      clickedSectionId = null;
    }, 2000);
  };

  sidebar.addEventListener("click", (event) => {
    const link = event.target.closest(".sidebar-link");
    if (!link || !sidebar.contains(link)) return;
    setActiveItem(link.closest(".sidebar-item"));

    const hash = link.getAttribute("href");
    const target = hash?.startsWith("#") ? document.querySelector(hash) : null;
    if (target) {
      event.preventDefault();
      const id = target.id;
      if (id === "analytics-section") setClickedSection(id);
      if (window.location.hash !== hash) window.history.pushState(null, "", hash);
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  activateHash();
  window.addEventListener("hashchange", activateHash);
  window.addEventListener("popstate", activateHash);

  let scrollUpdatePending = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollUpdatePending) return;
      scrollUpdatePending = true;
      window.requestAnimationFrame(() => {
        const isAtPageBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        let visibleSection = isAtPageBottom ? "analytics-section" : clickedSectionId;
        if (!visibleSection) {
          const activationLine = window.innerHeight * 0.35;
          sections.forEach(({ id, element }) => {
            if (element.getBoundingClientRect().top <= activationLine) visibleSection = id;
          });
        }
        const activeLink = visibleSection ? linkForHash(`#${visibleSection}`) : dashboardLink;
        setActiveItem(activeLink?.closest(".sidebar-item") ?? dashboardLink?.closest(".sidebar-item"));
        scrollUpdatePending = false;
      });
    },
    { passive: true },
  );
}

async function loadDashboardData() {
  try {
    const response = await fetch("./assets/static/data.json");
    if (!response.ok) throw new Error(`Data request failed (${response.status})`);
    const data = await response.json();

    renderKpis(data.kpis ?? []);
    renderChart(data.chart ?? { categories: [], series: [] });
    renderDeployments(data.deployments ?? []);
    renderHealth(data.health ?? []);
  } catch (error) {
    console.error("Unable to load DevPulse dashboard data:", error);
    const targets = ["chart-deployments", "deployments-table-body", "service-health-list"];
    targets.forEach((id) => {
      const target = document.getElementById(id);
      if (target) target.textContent = "Dashboard data is temporarily unavailable.";
    });
  }
}

initSidebarNavigation();
loadDashboardData();
