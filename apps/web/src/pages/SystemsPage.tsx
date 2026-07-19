import type { Asset, AssetCondition, AssetListResponse, CreateAssetInput } from "@asset-monitor/shared";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { StatusBadge } from "../components/StatusBadge";

const emptyResponse: AssetListResponse = { items: [], page: 1, pageSize: 25, total: 0, totalPages: 1 };

function isStale(date: string) {
  return Date.now() - new Date(date).getTime() > 7 * 24 * 60 * 60 * 1000;
}

function downloadCsv(assets: Asset[]) {
  const rows = [
    ["System ID", "Name", "Department", "Location", "Condition", "Open issues", "Next maintenance"],
    ...assets.map((asset) => [
      asset.id,
      asset.name,
      asset.department,
      asset.location,
      asset.condition,
      String(asset.openIssueCount),
      asset.nextMaintenanceDate
    ])
  ];
  const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "smart-assets-export.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function SystemsPage() {
  const [urlParams] = useSearchParams();
  const navigate = useNavigate();
  const [assetList, setAssetList] = useState(emptyResponse);
  const [departments, setDepartments] = useState<string[]>([]);
  const [search, setSearch] = useState(urlParams.get("search") ?? "");
  const [condition, setCondition] = useState<AssetCondition | "">((urlParams.get("condition") as AssetCondition | null) ?? "");
  const [department, setDepartment] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [addingSystem, setAddingSystem] = useState(false);
  const [addError, setAddError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const requestedCondition = urlParams.get("condition");
    const validCondition = ["healthy", "warning", "critical", "maintenance"].includes(requestedCondition ?? "")
      ? requestedCondition as AssetCondition
      : "";
    setSearch(urlParams.get("search") ?? "");
    setCondition(validCondition);
    setDepartment(urlParams.get("department") ?? "");
    setPage(1);
  }, [urlParams]);

  const requestParams = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: "25" });
    if (search.trim()) params.set("search", search.trim());
    if (condition) params.set("condition", condition);
    if (department) params.set("department", department);
    return params;
  }, [search, condition, department, page]);

  useEffect(() => {
    api.getDepartments().then(setDepartments).catch(() => undefined);
  }, []);

  useEffect(() => {
    const refresh = () => setRefreshVersion((value) => value + 1);
    window.addEventListener("smart-asset:data-changed", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("smart-asset:data-changed", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    const timer = window.setTimeout(() => {
      api.getAssets(requestParams)
        .then(setAssetList)
        .catch((requestError: Error) => setError(requestError.message))
        .finally(() => setLoading(false));
    }, 160);
    return () => window.clearTimeout(timer);
  }, [requestParams, refreshVersion]);

  const allPageSelected = assetList.items.length > 0 && assetList.items.every((asset) => selected.has(asset.id));

  function togglePage() {
    setSelected((current) => {
      const next = new Set(current);
      assetList.items.forEach((asset) => allPageSelected ? next.delete(asset.id) : next.add(asset.id));
      return next;
    });
  }

  function toggleAsset(assetId: string) {
    setSelected((current) => {
      const next = new Set(current);
      next.has(assetId) ? next.delete(assetId) : next.add(assetId);
      return next;
    });
  }

  function resetFilters() {
    setSearch("");
    setCondition("");
    setDepartment("");
    setPage(1);
  }

  function openQrManager() {
    const query = selected.size ? `?ids=${encodeURIComponent([...selected].join(","))}` : "";
    navigate(`/qr-tags${query}`);
  }

  async function handleAddSystem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddingSystem(true);
    setAddError("");
    const form = event.currentTarget;
    const values = new FormData(form);
    const input: CreateAssetInput = {
      name: String(values.get("name") ?? ""),
      category: String(values.get("category") ?? ""),
      department: String(values.get("department") ?? ""),
      location: String(values.get("location") ?? ""),
      serialNumber: String(values.get("serialNumber") ?? ""),
      operatingSystem: String(values.get("operatingSystem") ?? ""),
      condition: String(values.get("condition") ?? "healthy") as AssetCondition,
      assignedTechnician: String(values.get("assignedTechnician") ?? "")
    };

    try {
      const created = await api.createAsset(input);
      form.reset();
      setShowAddPanel(false);
      navigate(`/assets/${created.id}`, { state: { created: true } });
    } catch (requestError) {
      setAddError(requestError instanceof Error ? requestError.message : "Could not add this system.");
    } finally {
      setAddingSystem(false);
    }
  }

  const firstRecord = assetList.total === 0 ? 0 : (assetList.page - 1) * assetList.pageSize + 1;
  const lastRecord = Math.min(assetList.page * assetList.pageSize, assetList.total);

  return (
    <>
      <header className="page-heading systems-heading">
        <div>
          <span className="section-kicker">Asset inventory</span>
          <h1>All systems</h1>
          <p>Search, filter and manage every registered system across the organisation.</p>
        </div>
        <div className="heading-actions">
          <button className="button secondary" onClick={() => downloadCsv(assetList.items)}><Icon name="download" /> Export page</button>
          <button className="button secondary" onClick={openQrManager}><Icon name="qr" /> {selected.size ? `QR for ${selected.size}` : "Bulk QR"}</button>
          <button className="button primary" onClick={() => { setAddError(""); setShowAddPanel(true); }}><Icon name="plus" /> Add system</button>
        </div>
      </header>

      <section className="filter-panel" aria-label="System filters">
        <label className="search-control">
          <Icon name="search" />
          <input
            aria-label="Search systems"
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Search ID, name, serial number or location"
            value={search}
          />
        </label>
        <select aria-label="Filter by condition" value={condition} onChange={(event) => { setCondition(event.target.value as AssetCondition | ""); setPage(1); }}>
          <option value="">All conditions</option>
          <option value="healthy">Healthy</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
          <option value="maintenance">Maintenance</option>
        </select>
        <select aria-label="Filter by department" value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1); }}>
          <option value="">All departments</option>
          {departments.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        {(search || condition || department) && <button className="text-button" onClick={resetFilters}>Clear filters</button>}
      </section>

      {error && <div className="inline-state error"><Icon name="warning" /><div><strong>Systems could not be loaded</strong><span>{error}</span></div></div>}

      <section className="data-panel systems-panel">
        <div className="data-panel-header">
          <div><strong>{assetList.total.toLocaleString()} systems</strong><span>{selected.size ? `${selected.size} selected` : "Select rows for bulk actions"}</span></div>
          <span className="table-range">{firstRecord}-{lastRecord} of {assetList.total.toLocaleString()}</span>
        </div>
        <div className="table-scroll">
          <table className="asset-table">
            <thead>
              <tr>
                <th className="selection-cell"><input aria-label="Select current page" checked={allPageSelected} onChange={togglePage} type="checkbox" /></th>
                <th>System</th>
                <th>Department / location</th>
                <th>Condition</th>
                <th>Last updated</th>
                <th>Issues</th>
                <th>Next maintenance</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 7 }, (_, index) => (
                <tr className="skeleton-row" key={index}><td colSpan={8}><span /></td></tr>
              )) : assetList.items.length === 0 ? (
                <tr><td colSpan={8}><div className="empty-table"><Icon name="search" size={26} /><strong>No matching systems</strong><span>Try removing a filter or searching with a different ID.</span></div></td></tr>
              ) : assetList.items.map((asset) => (
                <tr className={selected.has(asset.id) ? "selected" : ""} key={asset.id}>
                  <td className="selection-cell"><input aria-label={`Select ${asset.id}`} checked={selected.has(asset.id)} onChange={() => toggleAsset(asset.id)} type="checkbox" /></td>
                  <td><Link className="asset-name" to={`/assets/${asset.id}`}><strong>{asset.name}</strong><small>{asset.id} · {asset.serialNumber}</small></Link></td>
                  <td><span className="cell-stack"><strong>{asset.department}</strong><small>{asset.location}</small></span></td>
                  <td><StatusBadge condition={asset.condition} /></td>
                  <td><span className={`freshness ${isStale(asset.lastUpdatedAt) ? "stale" : ""}`}><i />{isStale(asset.lastUpdatedAt) ? "Stale" : new Date(asset.lastUpdatedAt).toLocaleDateString()}</span></td>
                  <td>{asset.openIssueCount ? <span className="issue-count">{asset.openIssueCount} open</span> : <span className="muted-value">None</span>}</td>
                  <td>{new Date(asset.nextMaintenanceDate).toLocaleDateString()}</td>
                  <td><Link className="row-action" aria-label={`Open ${asset.id}`} to={`/assets/${asset.id}`}><Icon name="chevron" /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>25 rows per page</span>
          <div className="pagination compact">
            <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
            <span>Page {assetList.page} of {assetList.totalPages}</span>
            <button aria-label="Next page" disabled={page >= assetList.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button>
          </div>
        </div>
      </section>

      {showAddPanel && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => { if (!addingSystem) setShowAddPanel(false); }}>
          <section aria-labelledby="add-system-title" aria-modal="true" className="modal-card side-modal" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <div className="modal-heading"><div><span className="section-kicker">Asset registration</span><h2 id="add-system-title">Add a system</h2><p>Create the record and QR now. The GitHub Pages demo saves it in this browser; connect the Point 2 API for organisation-wide sync.</p></div><button className="icon-button" aria-label="Close" disabled={addingSystem} onClick={() => setShowAddPanel(false)}><Icon name="close" /></button></div>
            <form aria-busy={addingSystem} onSubmit={(event) => void handleAddSystem(event)}>
              {addError && <div className="form-error-banner" role="alert"><Icon name="warning" /><span>{addError}</span></div>}
              <label>System name<input autoFocus disabled={addingSystem} name="name" required placeholder="Example: Lab Desktop 24" /></label>
              <label>Category<select disabled={addingSystem} name="category" required defaultValue=""><option value="" disabled>Select category</option><option>Desktop</option><option>Laptop</option><option>Server</option><option>Printer</option><option>Network Device</option><option>Other</option></select></label>
              <label>Department<select disabled={addingSystem} name="department" required defaultValue=""><option value="" disabled>Select department</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>Location<input disabled={addingSystem} name="location" required placeholder="Example: Lab A, Desk 24" /></label>
              <label>Serial number<input disabled={addingSystem} name="serialNumber" required placeholder="Manufacturer serial number" /></label>
              <label>Operating system<input disabled={addingSystem} name="operatingSystem" placeholder="Example: Windows 11 Education" /></label>
              <label>Current condition<select disabled={addingSystem} name="condition" defaultValue="healthy"><option value="healthy">Healthy</option><option value="warning">Warning</option><option value="critical">Critical</option><option value="maintenance">Maintenance</option></select></label>
              <label>Assigned technician<input disabled={addingSystem} name="assignedTechnician" placeholder="Optional" /></label>
              <div className="modal-actions"><button className="button secondary" disabled={addingSystem} type="button" onClick={() => setShowAddPanel(false)}>Cancel</button><button className="button primary" disabled={addingSystem} type="submit">{addingSystem ? "Adding system..." : "Add system & create QR"}</button></div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
