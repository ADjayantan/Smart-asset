import type { Asset, AssetCondition, AssetListResponse } from "@asset-monitor/shared";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { StatusBadge } from "../components/StatusBadge";

const emptyAssets: AssetListResponse = {
  items: [],
  page: 1,
  pageSize: 20,
  total: 0,
  totalPages: 1
};

function assetUrl(assetId: string) {
  const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin);
  return new URL(`scan/${encodeURIComponent(assetId)}`, baseUrl).toString();
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function createLabelSheet(assets: Asset[]) {
  const labels = await Promise.all(assets.map(async (asset) => {
    const publicUrl = assetUrl(asset.id);
    const qr = await QRCode.toString(publicUrl, {
      type: "svg",
      width: 180,
      margin: 1,
      color: { dark: "#111827", light: "#ffffff" }
    });
    return `
      <article class="label">
        <div class="qr">${qr}</div>
        <div class="content">
          <strong>${escapeHtml(asset.id)}</strong>
          <h2>${escapeHtml(asset.name)}</h2>
          <p>${escapeHtml(asset.department)} · ${escapeHtml(asset.location)}</p>
          <small>Scan to view or report · admins use the same QR</small>
        </div>
      </article>`;
  }));

  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Smart Asset Monitor QR labels</title>
        <style>
          *{box-sizing:border-box} body{margin:0;padding:12mm;font:12px Arial,sans-serif;color:#111827}
          .sheet{display:grid;grid-template-columns:repeat(2,1fr);gap:8mm}
          .label{min-height:55mm;display:grid;grid-template-columns:42mm 1fr;align-items:center;gap:6mm;padding:5mm;border:1px dashed #94a3b8;border-radius:3mm;break-inside:avoid}
          .qr svg{display:block;width:100%;height:auto}.content strong{font-size:11px;letter-spacing:.08em;color:#2563eb}.content h2{margin:2mm 0;font-size:16px}.content p,.content small{margin:0;color:#64748b}.content small{display:block;margin-top:4mm}
          @media print{@page{size:A4;margin:10mm}body{padding:0}}
          @media(max-width:700px){.sheet{grid-template-columns:1fr}}
        </style>
      </head>
      <body><main class="sheet">${labels.join("")}</main></body>
    </html>`;
}

function triggerDownload(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

export function QRTagsPage() {
  const [urlParams] = useSearchParams();
  const initialIds = urlParams.get("ids") ?? "";
  const [assetList, setAssetList] = useState<AssetListResponse>(emptyAssets);
  const [departments, setDepartments] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [condition, setCondition] = useState<AssetCondition | "">("");
  const [department, setDepartment] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Map<string, Asset>>(new Map());
  const [previewAsset, setPreviewAsset] = useState<Asset>();
  const [previewQr, setPreviewQr] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const selectPageRef = useRef<HTMLInputElement>(null);

  const params = useMemo(() => {
    const query = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (search.trim()) query.set("search", search.trim());
    if (condition) query.set("condition", condition);
    if (department) query.set("department", department);
    return query;
  }, [condition, department, page, search]);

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
    const requestedIds = initialIds.split(",").map((id) => id.trim()).filter(Boolean);
    const ids = requestedIds.slice(0, 100);
    if (!ids.length) return;
    if (requestedIds.length > ids.length) {
      setNotice(`Loaded the first ${ids.length} selected systems. Create additional sheets in smaller batches.`);
    }
    Promise.all(ids.map((id) => api.getAsset(id)))
      .then((assets) => {
        setSelected(new Map(assets.map((asset) => [asset.id, asset])));
        setPreviewAsset((current) => current ?? assets[0]);
      })
      .catch(() => setNotice("Some selected systems could not be loaded."));
  }, [initialIds]);

  useEffect(() => {
    setLoading(true);
    setError("");
    let cancelled = false;
    const timer = window.setTimeout(() => {
      api.getAssets(params)
        .then((data) => {
          if (cancelled) return;
          setAssetList(data);
          setPreviewAsset((current) => current ?? data.items[0]);
        })
        .catch((requestError: Error) => { if (!cancelled) setError(requestError.message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [params, refreshVersion]);

  useEffect(() => {
    if (!previewAsset) {
      setPreviewQr("");
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(assetUrl(previewAsset.id), {
      width: 300,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#111827", light: "#ffffff" }
    }).then((dataUrl) => { if (!cancelled) setPreviewQr(dataUrl); })
      .catch(() => { if (!cancelled) setError("Could not generate the QR preview."); });
    return () => { cancelled = true; };
  }, [previewAsset]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3_500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectedOnPage = assetList.items.filter((asset) => selected.has(asset.id)).length;
  const allOnPageSelected = assetList.items.length > 0 && selectedOnPage === assetList.items.length;

  useEffect(() => {
    if (selectPageRef.current) {
      selectPageRef.current.indeterminate = selectedOnPage > 0 && !allOnPageSelected;
    }
  }, [allOnPageSelected, selectedOnPage]);

  function toggleAsset(asset: Asset) {
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(asset.id)) next.delete(asset.id);
      else next.set(asset.id, asset);
      return next;
    });
  }

  function toggleCurrentPage() {
    setSelected((current) => {
      const next = new Map(current);
      if (allOnPageSelected) assetList.items.forEach((asset) => next.delete(asset.id));
      else assetList.items.forEach((asset) => next.set(asset.id, asset));
      return next;
    });
  }

  async function downloadPreview() {
    if (!previewAsset) return;
    setWorking(true);
    try {
      const dataUrl = await QRCode.toDataURL(assetUrl(previewAsset.id), { width: 900, margin: 2, errorCorrectionLevel: "H" });
      triggerDownload(dataUrl, `${previewAsset.id}-qr.png`);
      setNotice(`Downloaded the QR code for ${previewAsset.id}.`);
    } catch {
      setError("Could not download the QR code.");
    } finally {
      setWorking(false);
    }
  }

  async function downloadLabelSheet() {
    if (selected.size === 0) return;
    setWorking(true);
    setError("");
    try {
      const html = await createLabelSheet(Array.from(selected.values()));
      const objectUrl = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      triggerDownload(objectUrl, `asset-qr-labels-${selected.size}.html`);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
      setNotice(`Downloaded a printable sheet with ${selected.size} labels.`);
    } catch {
      setError("Could not create the selected label sheet.");
    } finally {
      setWorking(false);
    }
  }

  async function printLabelSheet() {
    if (selected.size === 0) return;
    const printWindow = window.open("", "asset-label-print");
    if (!printWindow) {
      setError("The browser blocked the print window. Allow pop-ups and try again.");
      return;
    }
    setWorking(true);
    setError("");
    try {
      const html = await createLabelSheet(Array.from(selected.values()));
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      window.setTimeout(() => printWindow.print(), 250);
    } catch {
      printWindow.close();
      setError("Could not prepare the selected labels for printing.");
    } finally {
      setWorking(false);
    }
  }

  async function copyPreviewLink() {
    if (!previewAsset) return;
    try {
      await navigator.clipboard.writeText(assetUrl(previewAsset.id));
      setNotice(`Copied the link for ${previewAsset.id}.`);
    } catch {
      setError("Could not copy the system link.");
    }
  }

  return (
    <div className="qr-tags-page">
      <header className="page-header qr-tags-page__header">
        <div>
          <p className="eyebrow">Asset identification</p>
          <h1>QR tag manager</h1>
          <p>Select systems, verify each destination and prepare scannable labels at scale.</p>
        </div>
        <div className="qr-tags-page__selection-actions">
          <span>{selected.size.toLocaleString()} selected</span>
          <button disabled={selected.size === 0 || working} onClick={() => void downloadLabelSheet()} type="button">Download label sheet</button>
          <button className="primary-button" disabled={selected.size === 0 || working} onClick={() => void printLabelSheet()} type="button">Print labels</button>
        </div>
      </header>

      {error && <div className="error-banner" role="alert">{error}</div>}
      {notice && <div className="qr-tags-page__notice" role="status">{notice}</div>}

      <div className="qr-tags-layout">
        <section className="panel qr-asset-list-panel">
          <div className="panel-heading qr-asset-list-panel__heading">
            <div>
              <h2>Organisation systems</h2>
              <p>{assetList.total.toLocaleString()} systems match this view</p>
            </div>
            {selected.size > 0 && <button className="qr-tags-page__clear-selection" onClick={() => setSelected(new Map())} type="button">Clear selection</button>}
          </div>

          <div className="filters qr-asset-list-panel__filters">
            <input
              aria-label="Search systems"
              placeholder="Search ID, system, serial or location"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            />
            <select
              aria-label="Filter by condition"
              value={condition}
              onChange={(event) => { setCondition(event.target.value as AssetCondition | ""); setPage(1); }}
            >
              <option value="">All conditions</option>
              <option value="healthy">Healthy</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
              <option value="maintenance">Maintenance</option>
            </select>
            <select
              aria-label="Filter by department"
              value={department}
              onChange={(event) => { setDepartment(event.target.value); setPage(1); }}
            >
              <option value="">All departments</option>
              {departments.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>

          <div className="table-wrap qr-asset-table-wrap">
            <table className="qr-asset-table">
              <thead>
                <tr>
                  <th className="qr-asset-table__check">
                    <input
                      aria-label="Select every system on this page"
                      checked={allOnPageSelected}
                      disabled={assetList.items.length === 0}
                      onChange={toggleCurrentPage}
                      ref={selectPageRef}
                      type="checkbox"
                    />
                  </th>
                  <th>System</th>
                  <th>Department</th>
                  <th>Location</th>
                  <th>Condition</th>
                  <th>QR destination</th>
                  <th aria-label="Preview QR code" />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="table-message" colSpan={7}>Loading systems...</td></tr>
                ) : assetList.items.length === 0 ? (
                  <tr><td className="table-message" colSpan={7}>No systems match these filters.</td></tr>
                ) : assetList.items.map((asset) => (
                  <tr className={selected.has(asset.id) ? "is-selected" : ""} key={asset.id}>
                    <td className="qr-asset-table__check">
                      <input
                        aria-label={`Select ${asset.name}`}
                        checked={selected.has(asset.id)}
                        onChange={() => toggleAsset(asset)}
                        type="checkbox"
                      />
                    </td>
                    <td><strong>{asset.name}</strong><small>{asset.id} · {asset.serialNumber}</small></td>
                    <td>{asset.department}</td>
                    <td>{asset.location}</td>
                    <td><StatusBadge condition={asset.condition} /></td>
                    <td><code>{new URL(assetUrl(asset.id)).pathname}</code></td>
                    <td><button className="row-link qr-asset-table__preview" onClick={() => setPreviewAsset(asset)} type="button">Preview</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination qr-asset-list-panel__pagination">
            <span className="qr-asset-list-panel__selection-summary">
              {selectedOnPage} selected on this page · {selected.size} total
            </span>
            <button disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} type="button">Previous</button>
            <span>Page {assetList.page} of {assetList.totalPages}</span>
            <button disabled={page >= assetList.totalPages || loading} onClick={() => setPage((value) => value + 1)} type="button">Next</button>
          </div>
        </section>

        <aside className="panel qr-preview-panel">
          {!previewAsset ? (
            <div className="qr-preview-panel__empty">
              <h2>No system selected</h2>
              <p>Choose Preview beside a system to verify its QR label.</p>
            </div>
          ) : (
            <>
              <div className="qr-preview-panel__heading">
                <p className="eyebrow">Live tag preview</p>
                <h2>{previewAsset.name}</h2>
                <p>{previewAsset.id} · {previewAsset.location}</p>
              </div>
              <div className="qr-preview-panel__label">
                {previewQr ? <img src={previewQr} alt={`QR code that opens ${previewAsset.name}`} /> : <span>Generating QR...</span>}
                <strong>{previewAsset.id}</strong>
                <span>{previewAsset.name}</span>
                <small>View or report · admins use the same QR</small>
              </div>
              <div className="qr-preview-panel__destination">
                <span>Destination</span>
                <code>{assetUrl(previewAsset.id)}</code>
              </div>
              <div className="qr-preview-panel__actions">
                <button className="primary-button" disabled={working} onClick={() => void downloadPreview()} type="button">Download PNG</button>
                <button disabled={working} onClick={() => void copyPreviewLink()} type="button">Copy link</button>
                <Link to={`/assets/${previewAsset.id}`}>Open system record</Link>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
