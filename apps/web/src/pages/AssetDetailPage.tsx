import type { Asset, IssueReport } from "@asset-monitor/shared";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { StatusBadge } from "../components/StatusBadge";

type DetailTab = "overview" | "issues" | "maintenance" | "audit";

const issueTypeLabels: Record<IssueReport["type"], string> = {
  hardware_fault: "Hardware fault",
  performance: "Performance issue",
  physical_damage: "Physical damage",
  other: "Other issue"
};

function DetailItem({ label, value }: { label: string; value: string | number }) {
  return <div className="detail-item"><span>{label}</span><strong>{value}</strong></div>;
}

function relativeFreshness(date: string) {
  const days = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000));
  if (days === 0) return "Updated today";
  if (days === 1) return "Updated yesterday";
  return `Updated ${days} days ago`;
}

function publicScanUrl(assetId: string) {
  const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin);
  return new URL(`scan/${encodeURIComponent(assetId)}`, baseUrl).toString();
}

export function AssetDetailPage() {
  const { assetId = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<Asset>();
  const [issueReports, setIssueReports] = useState<IssueReport[]>([]);
  const [qrUrl, setQrUrl] = useState("");
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [error, setError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    let cancelled = false;
    const loadRecord = async () => {
      try {
        const [system, reports] = await Promise.all([api.getAsset(assetId), api.getIssueReports(assetId)]);
        if (cancelled) return;
        setAsset(system);
        setIssueReports(reports);
        setError("");
      } catch (requestError) {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "System record unavailable");
      }
    };
    setError("");
    void loadRecord();
    const refresh = () => void loadRecord();
    window.addEventListener("smart-asset:data-changed", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("smart-asset:data-changed", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [assetId]);

  useEffect(() => {
    if (!(location.state as { created?: boolean } | null)?.created) return;
    setToast(`${assetId} was saved in this demo browser. Its QR is ready to download or print.`);
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [assetId, location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    if (!asset) return;
    const scanUrl = publicScanUrl(asset.id);
    QRCode.toDataURL(scanUrl, { width: 320, margin: 2, color: { dark: "#111827", light: "#ffffff" } })
      .then(setQrUrl)
      .catch(() => setError("Could not generate QR code"));
  }, [asset]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (error) {
    return <div className="full-state"><span className="state-icon error"><Icon name="warning" size={28} /></span><h1>System record unavailable</h1><p>{error}</p><Link className="button primary" to="/systems">Return to systems</Link></div>;
  }

  if (!asset) {
    return <div className="detail-loading"><div className="skeleton-block wide" /><div className="summary-skeleton-grid">{Array.from({ length: 4 }, (_, index) => <div className="skeleton-block" key={index} />)}</div><div className="skeleton-block tall" /></div>;
  }

  const currentAsset = asset;
  const nextMaintenance = new Date(asset.nextMaintenanceDate);
  const overdue = nextMaintenance.getTime() < Date.now();
  const scanUrl = publicScanUrl(asset.id);

  function copyScanLink() {
    navigator.clipboard?.writeText(scanUrl).then(() => setToast("Public QR link copied.")).catch(() => setToast(scanUrl));
  }

  async function submitAdminReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSubmittingReport(true);
    setReportError("");
    try {
      await api.createIssueReport({
        assetId: currentAsset.id,
        type: String(values.get("type")) as IssueReport["type"],
        description: String(values.get("description") ?? ""),
        priority: String(values.get("priority")) as IssueReport["priority"],
        source: "admin"
      });
      const [updatedAsset, reports] = await Promise.all([api.getAsset(currentAsset.id), api.getIssueReports(currentAsset.id)]);
      setAsset(updatedAsset);
      setIssueReports(reports);
      form.reset();
      setReportOpen(false);
      setActiveTab("issues");
      setToast("Issue report added to this system.");
    } catch (requestError) {
      setReportError(requestError instanceof Error ? requestError.message : "Could not add the issue report.");
    } finally {
      setSubmittingReport(false);
    }
  }

  return (
    <>
      <div className="breadcrumbs"><Link to="/systems">Systems</Link><Icon name="chevron" size={14} /><span>{asset.id}</span></div>

      <header className="asset-detail-header">
        <div className="asset-title-block">
          <div className="asset-icon"><Icon name="systems" size={24} /></div>
          <div>
            <div className="asset-title-line"><h1>{asset.name}</h1><StatusBadge condition={asset.condition} /></div>
            <p>{asset.id} · {asset.department} · {asset.location}</p>
            <span className={`freshness ${relativeFreshness(asset.lastUpdatedAt).includes("days") ? "stale" : ""}`}><i />{relativeFreshness(asset.lastUpdatedAt)}</span>
          </div>
        </div>
        <div className="heading-actions">
          <button className="button secondary" onClick={() => { setReportError(""); setReportOpen(true); }}><Icon name="report" /> Report issue</button>
          <Link className="button secondary" to={`/maintenance?assetId=${asset.id}`}><Icon name="calendar" /> Schedule maintenance</Link>
          <button className="button primary" onClick={() => setToast("Edit form is ready to connect to the Point 2 write API.")}><Icon name="edit" /> Edit system</button>
        </div>
      </header>

      <section className="asset-summary-grid">
        <article className={`asset-summary-card condition-${asset.condition}`}><span>Current condition</span><strong>{asset.condition === "healthy" ? "Operating normally" : `${asset.condition[0].toUpperCase()}${asset.condition.slice(1)}`}</strong><small>{asset.condition === "healthy" ? "No active health warnings" : "Review the latest issues and service history"}</small></article>
        <article className="asset-summary-card"><span>Open issues</span><strong>{asset.openIssueCount}</strong><small>{asset.openIssueCount ? "Requires review" : "Nothing outstanding"}</small></article>
        <article className={`asset-summary-card ${overdue ? "is-overdue" : ""}`}><span>Next maintenance</span><strong>{overdue ? "Overdue" : nextMaintenance.toLocaleDateString()}</strong><small>{overdue ? nextMaintenance.toLocaleDateString() : "Preventive service"}</small></article>
        <article className="asset-summary-card"><span>Assigned technician</span><strong>{asset.assignedTechnician}</strong><small>Primary service owner</small></article>
      </section>

      <div className="asset-workspace-grid">
        <section className="data-panel asset-tabs-panel">
          <div className="tabs" role="tablist" aria-label="System record sections">
            {(["overview", "issues", "maintenance", "audit"] as DetailTab[]).map((tab) => (
              <button aria-selected={activeTab === tab} className={activeTab === tab ? "active" : ""} key={tab} onClick={() => setActiveTab(tab)} role="tab">
                {tab === "audit" ? "Audit log" : `${tab[0].toUpperCase()}${tab.slice(1)}`}
                {tab === "issues" && asset.openIssueCount > 0 && <b>{asset.openIssueCount}</b>}
              </button>
            ))}
          </div>

          <div className="tab-content" role="tabpanel">
            {activeTab === "overview" && (
              <>
                <div className="section-title"><div><h2>System information</h2><p>Live record received from the central asset API.</p></div><span className="api-label"><i /> Live data</span></div>
                <div className="detail-grid">
                  <DetailItem label="Asset ID" value={asset.id} />
                  <DetailItem label="Serial number" value={asset.serialNumber} />
                  <DetailItem label="Category" value={asset.category} />
                  <DetailItem label="Operating system" value={asset.operatingSystem} />
                  <DetailItem label="Department" value={asset.department} />
                  <DetailItem label="Location" value={asset.location} />
                  <DetailItem label="Usage hours" value={asset.usageHours.toLocaleString()} />
                  <DetailItem label="Last service" value={new Date(asset.lastServiceDate).toLocaleDateString()} />
                  <DetailItem label="Last updated" value={new Date(asset.lastUpdatedAt).toLocaleString()} />
                  <DetailItem label="Data source" value={asset.dataSource === "browser_demo" ? "This browser (GitHub Pages demo)" : "Point 2 central system"} />
                </div>
              </>
            )}

            {activeTab === "issues" && (
              <div className="issue-tab-content">
                {asset.openIssueCount === 0 ? <div className="empty-content"><span><Icon name="check" /></span><h2>No open issues</h2><p>This system currently has no unresolved reports.</p><button className="button secondary" onClick={() => { setReportError(""); setReportOpen(true); }}>Report an issue</button></div> : (
                  <>
                    {issueReports.map((report) => (
                      <article className="issue-row issue-row-reported" key={report.id}>
                        <span className={`issue-priority priority-${report.priority}`}>{report.priority}</span>
                        <div>
                          <strong>{issueTypeLabels[report.type]}</strong>
                          <p>{report.description}</p>
                          <span className="issue-source">{report.source === "public_qr" ? "Submitted from public QR" : "Added by administrator"}</span>
                        </div>
                        <small>{new Date(report.createdAt).toLocaleString()}</small>
                      </article>
                    ))}
                    {Array.from({ length: Math.max(asset.openIssueCount - issueReports.length, 0) }, (_, index) => (
                      <article className="issue-row" key={`monitor-${index}`}><span className="issue-priority">{index === 0 ? "High" : "Medium"}</span><div><strong>{index === 0 ? "Automated health threshold warning" : "Inspection required"}</strong><p>Created from the latest condition update. Awaiting administrator acknowledgement.</p></div><small>{index + 1} day{index ? "s" : ""} ago</small></article>
                    ))}
                  </>
                )}
              </div>
            )}

            {activeTab === "maintenance" && (
              <div className="timeline">
                {asset.maintenanceHistory.map((record) => (
                  <article key={record.id}><span className="timeline-dot" /><div><small>{new Date(record.date).toLocaleDateString()}</small><h3>{record.action}</h3><p>{record.notes}</p><strong>{record.technician}</strong></div></article>
                ))}
              </div>
            )}

            {activeTab === "audit" && (
              <div className="audit-list">
                <article><span><Icon name="sync" /></span><div><strong>System data synchronised</strong><p>Condition and usage data refreshed from Point 2.</p></div><time>{new Date(asset.lastUpdatedAt).toLocaleString()}</time></article>
                {asset.maintenanceHistory.map((record) => <article key={record.id}><span><Icon name="history" /></span><div><strong>{record.action}</strong><p>Maintenance record added by {record.technician}.</p></div><time>{new Date(record.date).toLocaleDateString()}</time></article>)}
              </div>
            )}
          </div>
        </section>

        <aside className="data-panel qr-detail-card">
          <div className="section-title"><div><span className="section-kicker">Unique system tag</span><h2>QR access</h2></div></div>
          <div className="qr-image-wrap">{qrUrl ? <img src={qrUrl} alt={`QR code for ${asset.id}`} /> : <div className="qr-placeholder" />}</div>
          <strong>{asset.id}</strong>
          <p>One QR opens the public no-login report page. Signed-in administrators can continue to this full record from the same page.</p>
          <code>{scanUrl}</code>
          <div className="qr-actions">
            <a className="button primary" download={`${asset.id}-qr.png`} href={qrUrl}><Icon name="download" /> Download PNG</a>
            <button className="button secondary" onClick={() => window.print()}><Icon name="print" /> Print label</button>
            <button className="text-button" onClick={copyScanLink}>Copy public link</button>
          </div>
        </aside>
      </div>

      {reportOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => { if (!submittingReport) setReportOpen(false); }}>
          <section aria-labelledby="report-title" aria-modal="true" className="modal-card" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <div className="modal-heading"><div><span className="section-kicker">{asset.id}</span><h2 id="report-title">Report an issue</h2></div><button aria-label="Close" className="icon-button" disabled={submittingReport} onClick={() => setReportOpen(false)}><Icon name="close" /></button></div>
            <form aria-busy={submittingReport} onSubmit={(event) => void submitAdminReport(event)}>
              {reportError && <div className="form-error-banner" role="alert"><Icon name="warning" /><span>{reportError}</span></div>}
              <label>Issue type<select disabled={submittingReport} name="type" required defaultValue=""><option value="" disabled>Select issue type</option><option value="hardware_fault">Hardware fault</option><option value="performance">Performance issue</option><option value="physical_damage">Physical damage</option><option value="other">Other</option></select></label>
              <label>Description<textarea disabled={submittingReport} maxLength={600} name="description" required rows={5} placeholder="Describe what you observed and when it started." /></label>
              <label>Priority<select disabled={submittingReport} name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
              <div className="modal-actions"><button className="button secondary" disabled={submittingReport} type="button" onClick={() => setReportOpen(false)}>Cancel</button><button className="button primary" disabled={submittingReport} type="submit">{submittingReport ? "Submitting..." : "Submit report"}</button></div>
            </form>
          </section>
        </div>
      )}

      {toast && <div className="toast"><Icon name="check" /><span>{toast}</span></div>}
    </>
  );
}
