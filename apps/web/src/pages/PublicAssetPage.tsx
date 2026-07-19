import type { Asset } from "@asset-monitor/shared";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { StatusBadge } from "../components/StatusBadge";

const ASSET_CACHE_PREFIX = "smart-asset-cache:";
const ISSUE_QUEUE_KEY = "smart-asset-issue-queue";

interface QueuedIssue {
  id: string;
  assetId: string;
  notes: string;
  createdAt: string;
}

function readCachedAsset(assetId: string): Asset | undefined {
  try {
    const cached = window.localStorage.getItem(`${ASSET_CACHE_PREFIX}${assetId}`);
    return cached ? JSON.parse(cached) as Asset : undefined;
  } catch {
    return undefined;
  }
}

function queueIssue(issue: QueuedIssue) {
  try {
    const current = JSON.parse(window.localStorage.getItem(ISSUE_QUEUE_KEY) ?? "[]") as QueuedIssue[];
    window.localStorage.setItem(ISSUE_QUEUE_KEY, JSON.stringify([...current, issue]));
  } catch {
    window.localStorage.setItem(ISSUE_QUEUE_KEY, JSON.stringify([issue]));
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

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  useEffect(() => {
    setError("");
    setSubmitted(false);
    api.getAsset(assetId).then((system) => {
      setAsset(system);
      setUsingCachedAsset(false);
      window.localStorage.setItem(`${ASSET_CACHE_PREFIX}${assetId}`, JSON.stringify(system));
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

  const stale = Date.now() - new Date(asset.lastUpdatedAt).getTime() > 7 * 86_400_000;

  return (
    <main className="scan-page">
      <header className="scan-brand"><span><Icon name="qr" /></span><div><strong>Smart Asset Monitor</strong><small>System record</small></div><i className={online ? "online" : "offline"}>{online ? "Online" : "Offline"}</i></header>

      {(!online || usingCachedAsset) && <div className="scan-offline"><Icon name="warning" />{online ? "Live data is unavailable. Showing the last saved copy." : "No connection. Showing saved details; reports stay queued on this device."}</div>}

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
          {asset.maintenanceHistory.slice(0, 3).map((record) => <article key={record.id}><time>{new Date(record.date).toLocaleDateString()}</time><div><strong>{record.action}</strong><p>{record.notes}</p></div></article>)}
        </div>
      </section>

      <section className="scan-section report-section">
        <span className="section-kicker">Found a problem?</span>
        <h2>Report an issue</h2>
        <p>Share what you observed. The report is stored in the device queue for administrator sync.</p>
        {submitted ? <div className="scan-success"><Icon name="check" /><div><strong>Report queued</strong><span>Saved on this device and ready for reporting sync.</span></div></div> : (
          <form onSubmit={(event) => {
            event.preventDefault();
            queueIssue({ id: crypto.randomUUID(), assetId: asset.id, notes: reportNotes.trim(), createdAt: new Date().toISOString() });
            setSubmitted(true);
          }}>
            <label>What did you observe?<textarea required rows={4} value={reportNotes} onChange={(event) => setReportNotes(event.target.value)} placeholder="Describe damage, unusual noise, an error message or another issue." /></label>
            <button className="button primary scan-submit" type="submit"><Icon name="report" /> Submit issue report</button>
          </form>
        )}
      </section>

      <footer className="scan-footer">QR contains only the system ID and access URL</footer>
    </main>
  );
}
