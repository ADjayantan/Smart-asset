import type { Asset, IssuePriority, IssueType } from "@asset-monitor/shared";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { StatusBadge } from "../components/StatusBadge";
import { hasDemoSession } from "../session";

const ASSET_CACHE_PREFIX = "smart-asset-cache:";
const staticDemo = import.meta.env.VITE_STATIC_DEMO === "true";

function readCachedAsset(assetId: string): Asset | undefined {
  try {
    const cached = window.localStorage.getItem(`${ASSET_CACHE_PREFIX}${assetId}`);
    return cached ? JSON.parse(cached) as Asset : undefined;
  } catch {
    return undefined;
  }
}

export function PublicAssetPage() {
  const { assetId = "" } = useParams();
  const [asset, setAsset] = useState<Asset>();
  const [error, setError] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [submitted, setSubmitted] = useState(false);
  const [usingCachedAsset, setUsingCachedAsset] = useState(false);
  const [reportNotes, setReportNotes] = useState("");
  const [reportType, setReportType] = useState<IssueType>("hardware_fault");
  const [reportPriority, setReportPriority] = useState<IssuePriority>("medium");
  const [reportError, setReportError] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  useEffect(() => {
    setError("");
    setSubmitted(false);
    setReportError("");
    api.getAsset(assetId).then((system) => {
      setAsset(system);
      setUsingCachedAsset(false);
      try { window.localStorage.setItem(`${ASSET_CACHE_PREFIX}${assetId}`, JSON.stringify(system)); } catch { /* cache is best-effort */ }
    }).catch((requestError: Error) => {
      const cached = readCachedAsset(assetId);
      if (cached) {
        setAsset(cached);
        setUsingCachedAsset(true);
        return;
      }
      setError(requestError.message);
    });
  }, [assetId]);

  if (error) {
    return <main className="scan-page"><div className="scan-brand"><span><Icon name="qr" /></span><strong>Smart Asset Monitor</strong></div><section className="scan-state"><Icon name="warning" size={30} /><h1>System not found</h1><p>This QR link is invalid or the system is no longer registered.</p></section></main>;
  }

  if (!asset) {
    return <main className="scan-page"><div className="scan-brand"><span><Icon name="qr" /></span><strong>Smart Asset Monitor</strong></div><section className="scan-card scan-loading"><div /><div /><div /></section></main>;
  }

  const currentAsset = asset;
  const stale = Date.now() - new Date(asset.lastUpdatedAt).getTime() > 7 * 86_400_000;
  const adminSignedIn = hasDemoSession();

  async function submitReport() {
    const description = reportNotes.trim();
    if (!description) {
      setReportError("Describe what you observed before submitting.");
      return;
    }
    setSubmittingReport(true);
    setReportError("");
    try {
      await api.createIssueReport({
        assetId: currentAsset.id,
        type: reportType,
        description,
        priority: reportPriority,
        source: "public_qr"
      });
      setAsset((current) => current ? { ...current, openIssueCount: current.openIssueCount + 1 } : current);
      setSubmitted(true);
    } catch (requestError) {
      setReportError(requestError instanceof Error ? requestError.message : "Could not submit this report.");
    } finally {
      setSubmittingReport(false);
    }
  }

  return (
    <main className="scan-page">
      <header className="scan-brand"><span><Icon name="qr" /></span><div><strong>Smart Asset Monitor</strong><small>System record</small></div><i className={online ? "online" : "offline"}>{online ? "Online" : "Offline"}</i></header>

      {(!online || usingCachedAsset) && <div className="scan-offline"><Icon name="warning" />{online ? "Live data is unavailable. Showing the last saved copy." : "No connection. Showing saved details; this demo saves submitted reports on this device."}</div>}

      <section className={`scan-admin-access ${adminSignedIn ? "is-signed-in" : ""}`} aria-label="Administrator access">
        <div>
          <small>{adminSignedIn ? "Administrator session active" : "Administrator access"}</small>
          <strong>{adminSignedIn ? "Open the complete system record" : "Staff can sign in from this same QR"}</strong>
          <span>The public report page stays available without a login.</span>
        </div>
        <Link className="button secondary" to={`/assets/${encodeURIComponent(asset.id)}`}>
          {adminSignedIn ? "Open admin record" : "Admin sign in"}
        </Link>
      </section>

      <section className="scan-identity">
        <span className="section-kicker">{asset.id}</span>
        <h1>{asset.name}</h1>
        <div className="scan-status-line"><StatusBadge condition={asset.condition} /><span className={`freshness ${stale ? "stale" : ""}`}><i />{stale ? "Data may be stale" : "Recently updated"}</span></div>
      </section>

      <section className="scan-card scan-key-details">
        <div><span className="scan-detail-icon"><Icon name="map" /></span><p><small>Location</small><strong>{asset.department}<br />{asset.location}</strong></p></div>
        <div><span className="scan-detail-icon"><Icon name="sync" /></span><p><small>Last updated</small><strong>{new Date(asset.lastUpdatedAt).toLocaleString()}</strong></p></div>
        <div><span className="scan-detail-icon"><Icon name="calendar" /></span><p><small>Next maintenance</small><strong>{new Date(asset.nextMaintenanceDate).toLocaleDateString()}</strong></p></div>
        <div><span className="scan-detail-icon"><Icon name="report" /></span><p><small>Open issues</small><strong>{asset.openIssueCount}</strong></p></div>
      </section>

      <section className="scan-section">
        <div className="scan-section-heading"><div><span className="section-kicker">Service record</span><h2>Recent maintenance</h2></div><Icon name="history" /></div>
        <div className="scan-history">
          {asset.maintenanceHistory.length === 0
            ? <p className="scan-empty-history">No maintenance has been recorded yet.</p>
            : asset.maintenanceHistory.slice(0, 3).map((record) => <article key={record.id}><time>{new Date(record.date).toLocaleDateString()}</time><div><strong>{record.action}</strong><p>{record.notes}</p></div></article>)}
        </div>
      </section>

      <section className="scan-section report-section">
        <span className="section-kicker">Found a problem?</span>
        <h2>Report an issue</h2>
        <p>{staticDemo ? "No account is needed. This GitHub Pages demo saves the report in this browser; connect the shared API for organisation-wide alerts." : "No account is needed. Submit the problem and the administrator will see it against this system."}</p>
        {submitted ? <div className="scan-success" role="status"><Icon name="check" /><div><strong>Report submitted</strong><span>{staticDemo ? `The issue was saved against ${asset.id} in this demo browser.` : `The issue was added to ${asset.id} and an administrator alert was created.`}</span></div></div> : (
          <form onSubmit={(event) => {
            event.preventDefault();
            void submitReport();
          }}>
            {reportError && <div className="form-error-banner" role="alert"><Icon name="warning" /><span>{reportError}</span></div>}
            <label>Issue type<select disabled={submittingReport} value={reportType} onChange={(event) => setReportType(event.target.value as IssueType)}><option value="hardware_fault">Hardware fault</option><option value="performance">Performance issue</option><option value="physical_damage">Physical damage</option><option value="other">Other</option></select></label>
            <label>What did you observe?<textarea disabled={submittingReport} maxLength={600} required rows={4} value={reportNotes} onChange={(event) => { setReportNotes(event.target.value); if (reportError) setReportError(""); }} placeholder="Describe damage, unusual noise, an error message or another issue." /></label>
            <label>Urgency<select disabled={submittingReport} value={reportPriority} onChange={(event) => setReportPriority(event.target.value as IssuePriority)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
            <button className="button primary scan-submit" disabled={submittingReport} type="submit"><Icon name="report" /> {submittingReport ? "Submitting..." : "Submit issue report"}</button>
          </form>
        )}
      </section>

      <footer className="scan-footer">QR contains only the system ID and access URL</footer>
    </main>
  );
}
