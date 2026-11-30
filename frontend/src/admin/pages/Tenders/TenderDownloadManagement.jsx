import { useState, useEffect, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import {
  DownloadCloud,
  Trash2,
  Search,
  FileSpreadsheet,
  Printer,
  FileText,
  Users,
  Hash,
  Clock,
  X,
  RotateCcw,
  Filter,
  Building2,
  Calendar,
} from "lucide-react";
import api from "../../../services/api";
import Loading from "../../components/Loading";
import Pagination from "../../components/Pagination";
import Modal from "../../components/Modal";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";

const PAGE_SIZE = 15;

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return `${formatDate(value)}, ${formatTime(value)}`;
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const escapeCsvCell = (value) => {
  let str = String(value ?? "");
  const isPhoneLike = /^\+?[0-9][0-9 ()-]{5,}$/.test(str.trim());
  if (!isPhoneLike && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

const sanitizeFilenamePart = (value) =>
  String(value || "all")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "all";

const TenderDownloadManagement = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTenderRef, setSelectedTenderRef] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [showReportModal, setShowReportModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/tender-downloads");
      setItems(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load tender downloads");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Distinct tender numbers for the quick filter dropdown
  const tenderRefOptions = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const ref = (item.tenderReference || "N/A").trim();
      const key = ref.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          reference: ref,
          title: item.tenderTitle || "N/A",
          count: 0,
        });
      }
      map.get(key).count += 1;
    }
    return Array.from(map.values()).sort((a, b) =>
      a.reference.localeCompare(b.reference, undefined, { numeric: true, sensitivity: "base" })
    );
  }, [items]);

  // Filtered records based on tender number, search query, and date range
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const refFilter = selectedTenderRef.trim().toLowerCase();
    const start = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const end = toDate ? new Date(`${toDate}T23:59:59.999`) : null;

    return items.filter((item) => {
      const ref = String(item.tenderReference || "N/A").trim();

      if (refFilter && ref.toLowerCase() !== refFilter) {
        return false;
      }

      if (q) {
        const haystack = [
          ref,
          item.tenderTitle,
          item.tenderDivision,
          item.email,
          item.mobileNumber,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      const downloadedDate = new Date(item.downloadedAt || item.createdAt);
      if (start && !Number.isNaN(start.getTime()) && downloadedDate < start) {
        return false;
      }
      if (end && !Number.isNaN(end.getTime()) && downloadedDate > end) {
        return false;
      }

      return true;
    });
  }, [items, searchQuery, selectedTenderRef, fromDate, toDate]);

  // Reset pagination when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedTenderRef, fromDate, toDate]);

  // Summary metrics & tender breakdown for filtered records
  const reportStats = useMemo(() => {
    const uniqueEmails = new Set();
    const uniqueMobiles = new Set();
    const byTender = new Map();

    for (const item of filteredItems) {
      if (item.email) uniqueEmails.add(item.email.trim().toLowerCase());
      if (item.mobileNumber) uniqueMobiles.add(item.mobileNumber.trim());

      const key = `${(item.tenderReference || "N/A").trim().toLowerCase()}::${item.tenderId || ""}`;
      if (!byTender.has(key)) {
        byTender.set(key, {
          tenderId: item.tenderId,
          tenderReference: item.tenderReference || "N/A",
          tenderTitle: item.tenderTitle || "N/A",
          tenderDivision: item.tenderDivision || "",
          tenderCategory: item.tenderCategory || "",
          tenderStatus: item.tenderStatus || "",
          tenderClosingDate: item.tenderClosingDate || null,
          totalDownloads: 0,
          uniqueEmails: new Set(),
          latestDownload: item.downloadedAt || item.createdAt,
        });
      }
      const entry = byTender.get(key);
      entry.totalDownloads += 1;
      if (item.email) entry.uniqueEmails.add(item.email.trim().toLowerCase());
      const ts = new Date(item.downloadedAt || item.createdAt).getTime();
      if (ts > new Date(entry.latestDownload).getTime()) {
        entry.latestDownload = item.downloadedAt || item.createdAt;
      }
    }

    const tenderSummaries = Array.from(byTender.values())
      .map((entry) => ({
        ...entry,
        uniqueDownloaderCount: entry.uniqueEmails.size,
      }))
      .sort((a, b) => b.totalDownloads - a.totalDownloads);

    const latestRecord = filteredItems[0] || null;
    const earliestRecord = filteredItems[filteredItems.length - 1] || null;

    return {
      totalDownloads: filteredItems.length,
      uniqueDownloaders: uniqueEmails.size,
      uniqueMobiles: uniqueMobiles.size,
      uniqueTenders: tenderSummaries.length,
      tenderSummaries,
      singleTender: tenderSummaries.length === 1 ? tenderSummaries[0] : null,
      latestDownloadAt: latestRecord?.downloadedAt || latestRecord?.createdAt || null,
      earliestDownloadAt: earliestRecord?.downloadedAt || earliestRecord?.createdAt || null,
    };
  }, [filteredItems]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const paginatedItems = useMemo(() => {
    const startIndex = (page - 1) * PAGE_SIZE;
    return filteredItems.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredItems, page]);

  const hasActiveFilters = Boolean(searchQuery.trim() || selectedTenderRef || fromDate || toDate);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedTenderRef("");
    setFromDate("");
    setToDate("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this download record?")) return;
    try {
      await api.delete(`/tender-downloads/${id}`);
      toast.success("Record deleted successfully");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete record");
    }
  };

  const handleExportCsv = () => {
    if (filteredItems.length === 0) {
      toast.error("No download records to export");
      return;
    }

    const headers = [
      "No.",
      "Tender Number",
      "Tender Title",
      "Division",
      "Downloader Email",
      "Mobile Number",
      "Downloaded Date",
      "Downloaded Time",
    ];

    const rows = filteredItems.map((item, index) => [
      index + 1,
      item.tenderReference || "N/A",
      item.tenderTitle || "N/A",
      item.tenderDivision || "—",
      item.email || "",
      item.mobileNumber || "",
      formatDate(item.downloadedAt || item.createdAt),
      formatTime(item.downloadedAt || item.createdAt),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(","))
        .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    const refTag = sanitizeFilenamePart(
      selectedTenderRef ||
        (reportStats.singleTender ? reportStats.singleTender.tenderReference : searchQuery || "all")
    );
    link.href = url;
    link.download = `tender-downloads-report-${refTag}-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredItems.length} record${filteredItems.length === 1 ? "" : "s"} to CSV`);
  };

  const handlePrintReport = () => {
    if (filteredItems.length === 0) {
      toast.error("No download records to print");
      return;
    }

    const printWindow = window.open("", "_blank", "width=1024,height=768");
    if (!printWindow) {
      toast.error("Pop-up blocked. Please allow pop-ups to print the report.");
      return;
    }

    const generatedAt = formatDateTime(new Date());
    const filterSummaryParts = [];
    if (selectedTenderRef) filterSummaryParts.push(`Tender Number: ${selectedTenderRef}`);
    if (searchQuery.trim()) filterSummaryParts.push(`Search: "${searchQuery.trim()}"`);
    if (fromDate || toDate) {
      filterSummaryParts.push(`Date Range: ${fromDate || "Any"} to ${toDate || "Any"}`);
    }
    const filterSummaryText =
      filterSummaryParts.length > 0 ? filterSummaryParts.join("  |  ") : "All Tender Downloads";

    const singleTenderSection = reportStats.singleTender
      ? `
        <div class="tender-box">
          <div class="tender-box-title">Tender Details</div>
          <div class="tender-grid">
            <div><span class="label">Tender Number:</span> <strong>${escapeHtml(reportStats.singleTender.tenderReference)}</strong></div>
            <div><span class="label">Division:</span> ${escapeHtml(reportStats.singleTender.tenderDivision || "—")}</div>
            <div style="grid-column: 1 / -1;"><span class="label">Tender Title:</span> ${escapeHtml(reportStats.singleTender.tenderTitle)}</div>
            <div><span class="label">Status:</span> ${escapeHtml(reportStats.singleTender.tenderStatus ? reportStats.singleTender.tenderStatus.toUpperCase() : "—")}</div>
            <div><span class="label">Closing Date:</span> ${escapeHtml(formatDateTime(reportStats.singleTender.tenderClosingDate))}</div>
          </div>
        </div>
      `
      : "";

    const rowsHtml = filteredItems
      .map(
        (item, index) => `
          <tr>
            <td class="num">${index + 1}</td>
            <td class="nowrap">${escapeHtml(formatDateTime(item.downloadedAt || item.createdAt))}</td>
            <td class="nowrap"><strong>${escapeHtml(item.tenderReference || "N/A")}</strong></td>
            <td>${escapeHtml(item.tenderTitle || "N/A")}</td>
            <td>${escapeHtml(item.email || "—")}</td>
            <td class="nowrap">${escapeHtml(item.mobileNumber || "—")}</td>
          </tr>
        `
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CEYPETCO - Tender Download Details Report</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #092f3b; margin: 0; padding: 28px; font-size: 12px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #dc2626; padding-bottom: 14px; margin-bottom: 18px; }
    .brand { font-size: 18px; font-weight: 800; letter-spacing: 0.02em; color: #092f3b; }
    .subtitle { font-size: 13px; font-weight: 600; color: #dc2626; margin-top: 2px; }
    .meta { text-align: right; font-size: 11px; color: #475569; line-height: 1.5; }
    .filter-bar { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; margin-bottom: 16px; font-size: 11px; color: #334155; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; background: #fff; }
    .kpi-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
    .kpi-value { font-size: 18px; font-weight: 800; color: #092f3b; margin-top: 4px; }
    .tender-box { border: 1px solid #cbd5e1; border-left: 4px solid #dc2626; border-radius: 6px; padding: 12px 14px; margin-bottom: 16px; background: #fff; }
    .tender-box-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #dc2626; margin-bottom: 8px; }
    .tender-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; font-size: 12px; }
    .label { color: #64748b; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th { background: #f1f5f9; color: #334155; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; text-align: left; padding: 8px 10px; border: 1px solid #cbd5e1; }
    td { padding: 7px 10px; border: 1px solid #e2e8f0; vertical-align: top; word-break: break-word; }
    tr:nth-child(even) td { background: #f8fafc; }
    .num { text-align: center; width: 38px; color: #64748b; }
    .nowrap { white-space: nowrap; }
    .footer { margin-top: 18px; padding-top: 10px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
    @media print {
      body { padding: 12px; }
      @page { margin: 12mm; size: landscape; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">CEYLON PETROLEUM CORPORATION (CEYPETCO)</div>
      <div class="subtitle">Tender Download Details Report</div>
    </div>
    <div class="meta">
      <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
      <div><strong>Records Included:</strong> ${reportStats.totalDownloads}</div>
    </div>
  </div>

  <div class="filter-bar"><strong>Filter Criteria:</strong> ${escapeHtml(filterSummaryText)}</div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-label">Total Downloads</div>
      <div class="kpi-value">${reportStats.totalDownloads}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Unique Downloaders</div>
      <div class="kpi-value">${reportStats.uniqueDownloaders}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Matched Tenders</div>
      <div class="kpi-value">${reportStats.uniqueTenders}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Latest Download</div>
      <div class="kpi-value" style="font-size: 13px; margin-top: 8px;">${escapeHtml(formatDateTime(reportStats.latestDownloadAt))}</div>
    </div>
  </div>

  ${singleTenderSection}

  <table>
    <thead>
      <tr>
        <th class="num">#</th>
        <th>Downloaded At</th>
        <th>Tender Number</th>
        <th>Tender Title</th>
        <th>Email</th>
        <th>Mobile Number</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="footer">
    <span>CEYPETCO Admin Portal — Tender Download Audit Report</span>
    <span>Printed on ${escapeHtml(generatedAt)}</span>
  </div>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#092f3b] font-['Manrope']">
            Tender Downloads
          </h1>
          <p className="text-[#66767d] text-sm mt-1">
            Search by tender number to inspect who downloaded tender documents and generate reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            disabled={loading || filteredItems.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#092f3b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4 text-[#dc2626]" />
            Details Report
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || filteredItems.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-[#092f3b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handlePrintReport}
            disabled={loading || filteredItems.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer className="w-4 h-4" />
            Print / PDF Report
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Primary Tender Number / Keyword Search */}
          <div className="relative md:col-span-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tender number (e.g. BK/48/2026), title, email or mobile..."
              className="w-full h-11 pl-10 pr-9 bg-slate-50/60 border border-slate-200 rounded-lg text-sm text-[#092f3b] placeholder-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-600"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Tender Number Selector */}
          <div className="relative md:col-span-3">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <select
              value={selectedTenderRef}
              onChange={(e) => setSelectedTenderRef(e.target.value)}
              className="w-full h-11 pl-9 pr-3 bg-slate-50/60 border border-slate-200 rounded-lg text-sm text-[#092f3b] outline-none focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
              aria-label="Filter by Tender Number"
            >
              <option value="">All Tender Numbers ({tenderRefOptions.length})</option>
              {tenderRefOptions.map((opt) => (
                <option key={opt.reference} value={opt.reference}>
                  {opt.reference} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div className="md:col-span-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              title="From date"
              aria-label="From date"
              className="w-full h-11 px-3 bg-slate-50/60 border border-slate-200 rounded-lg text-sm text-[#092f3b] outline-none focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
            />
          </div>
          <div className="md:col-span-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              title="To date"
              aria-label="To date"
              className="w-full h-11 px-3 bg-slate-50/60 border border-slate-200 rounded-lg text-sm text-[#092f3b] outline-none focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-[#66767d]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#092f3b]">
                Showing {filteredItems.length} of {items.length} download records
              </span>
              {selectedTenderRef && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700 font-semibold">
                  Tender No: {selectedTenderRef}
                  <button
                    type="button"
                    onClick={() => setSelectedTenderRef("")}
                    className="hover:text-red-900"
                    aria-label="Remove tender number filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {(fromDate || toDate) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[#092f3b] font-medium">
                  Date: {fromDate || "Start"} → {toDate || "Today"}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dc2626] hover:text-[#b91c1c]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={DownloadCloud}
          title={hasActiveFilters ? "Matched Downloads" : "Total Downloads"}
          value={reportStats.totalDownloads}
          color="red"
        />
        <StatCard
          icon={Users}
          title="Unique Downloaders"
          value={reportStats.uniqueDownloaders}
          color="blue"
        />
        <StatCard
          icon={Hash}
          title="Matched Tenders"
          value={reportStats.uniqueTenders}
          color="amber"
        />
        <StatCard
          icon={Clock}
          title="Latest Download"
          value={reportStats.latestDownloadAt ? formatDate(reportStats.latestDownloadAt) : "—"}
          color="green"
        />
      </div>

      {/* Focused Tender Summary Banner (when filtered to a single tender) */}
      {!loading && reportStats.singleTender && (
        <div className="bg-white rounded-xl border border-slate-200 border-l-4 border-l-[#dc2626] p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-red-50 text-[#dc2626] text-xs font-bold tracking-wide">
                  <Hash className="w-3.5 h-3.5" />
                  {reportStats.singleTender.tenderReference}
                </span>
                {reportStats.singleTender.tenderStatus && (
                  <StatusBadge status={reportStats.singleTender.tenderStatus} />
                )}
                {reportStats.singleTender.tenderDivision && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#66767d]">
                    <Building2 className="w-3.5 h-3.5" />
                    {reportStats.singleTender.tenderDivision}
                  </span>
                )}
                {reportStats.singleTender.tenderClosingDate && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#66767d]">
                    <Calendar className="w-3.5 h-3.5" />
                    Closes: {formatDateTime(reportStats.singleTender.tenderClosingDate)}
                  </span>
                )}
              </div>
              <h2 className="text-base font-bold text-[#092f3b] font-['Manrope']">
                {reportStats.singleTender.tenderTitle}
              </h2>
              <p className="text-xs text-[#66767d]">
                Downloaded <span className="font-semibold text-[#092f3b]">{reportStats.singleTender.totalDownloads}</span>{" "}
                {reportStats.singleTender.totalDownloads === 1 ? "time" : "times"} by{" "}
                <span className="font-semibold text-[#092f3b]">{reportStats.singleTender.uniqueDownloaderCount}</span>{" "}
                unique {reportStats.singleTender.uniqueDownloaderCount === 1 ? "downloader" : "downloaders"}.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#092f3b] hover:bg-[#0d4252] text-white text-xs font-semibold transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                Open Full Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Downloads Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] table-fixed text-left">
            <colgroup>
              <col className="w-[56px]" />
              <col className="w-[145px]" />
              <col className="w-[165px]" />
              <col className="w-[260px]" />
              <col className="w-[225px]" />
              <col className="w-[150px]" />
              <col className="w-[75px]" />
            </colgroup>
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[#66767d]">#</th>
                <th className="px-4 py-3.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[#66767d]">Downloaded</th>
                <th className="px-4 py-3.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[#66767d]">Tender No.</th>
                <th className="px-4 py-3.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[#66767d]">Tender</th>
                <th className="px-4 py-3.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[#66767d]">Email</th>
                <th className="px-4 py-3.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[#66767d]">Mobile</th>
                <th className="px-4 py-3.5 text-right text-[11px] font-bold tracking-[0.08em] uppercase text-[#66767d]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12">
                    <Loading center />
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <DownloadCloud className="w-8 h-8 text-gray-400" />
                      <p className="text-base font-semibold text-[#092f3b]">
                        No downloads found
                      </p>
                      <p className="text-sm text-[#66767d]">
                        {hasActiveFilters
                          ? "No download records match your current tender number or filter criteria."
                          : "There are no download records to display."}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#092f3b] hover:bg-slate-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Clear filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
                  const refValue = item.tenderReference || "N/A";
                  return (
                    <tr
                      key={item.id || item._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-4 py-4 align-middle text-xs font-semibold text-[#66767d]">
                        {rowNum}
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <p className="text-sm font-semibold text-[#092f3b] whitespace-nowrap">
                          {formatDate(item.downloadedAt || item.createdAt)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#66767d]">
                          {formatTime(item.downloadedAt || item.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <button
                          type="button"
                          onClick={() => setSelectedTenderRef(refValue)}
                          title={`Filter report by tender number ${refValue}`}
                          className="max-w-full inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 hover:bg-red-50 text-xs font-bold text-[#092f3b] hover:text-[#dc2626] transition-colors truncate"
                        >
                          <span className="truncate">{refValue}</span>
                        </button>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <div
                          className="truncate text-sm font-semibold text-[#092f3b]"
                          title={item.tenderTitle || "N/A"}
                        >
                          {item.tenderTitle || "N/A"}
                        </div>
                        {item.tenderDivision && (
                          <div className="truncate text-[11px] text-[#66767d] mt-0.5">
                            {item.tenderDivision}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <a
                          href={`mailto:${item.email || ""}`}
                          className="block truncate text-sm font-medium text-blue-600 hover:underline"
                          title={item.email || ""}
                        >
                          {item.email}
                        </a>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <div className="truncate text-sm text-[#092f3b]" title={item.mobileNumber || ""}>
                          {item.mobileNumber}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-middle text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id || item._id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredItems.length > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            total={filteredItems.length}
            pageSize={PAGE_SIZE}
            currentCount={paginatedItems.length}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Detailed Report Modal */}
      <Modal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        title="Tender Download Details Report"
        size="xl"
      >
        <div className="space-y-5">
          {/* Report Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#dc2626]">
                CEYLON PETROLEUM CORPORATION (CEYPETCO)
              </p>
              <h4 className="text-base font-extrabold text-[#092f3b] font-['Manrope'] mt-0.5">
                {reportStats.singleTender
                  ? `Tender No: ${reportStats.singleTender.tenderReference}`
                  : selectedTenderRef
                    ? `Tender No: ${selectedTenderRef}`
                    : searchQuery.trim()
                      ? `Search Results for "${searchQuery.trim()}"`
                      : "All Tender Downloads Summary"}
              </h4>
              <p className="text-xs text-[#66767d] mt-1">
                Generated on {formatDateTime(new Date())}
                {(fromDate || toDate) && ` • Period: ${fromDate || "Any"} to ${toDate || "Any"}`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#092f3b] transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={handlePrintReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-semibold transition-colors"
              >
                <Printer className="w-4 h-4" />
                Print / Save PDF
              </button>
            </div>
          </div>

          {/* Compact Report Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#66767d]">Total Downloads</p>
              <p className="text-xl font-extrabold text-[#092f3b] mt-1">{reportStats.totalDownloads}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#66767d]">Unique Emails</p>
              <p className="text-xl font-extrabold text-[#092f3b] mt-1">{reportStats.uniqueDownloaders}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#66767d]">Unique Mobiles</p>
              <p className="text-xl font-extrabold text-[#092f3b] mt-1">{reportStats.uniqueMobiles}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#66767d]">Tenders Covered</p>
              <p className="text-xl font-extrabold text-[#092f3b] mt-1">{reportStats.uniqueTenders}</p>
            </div>
          </div>

          {/* Single Tender Metadata OR Multi-Tender Breakdown */}
          {reportStats.singleTender ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-xs font-semibold text-[#66767d]">Tender Number: </span>
                  <span className="font-bold text-[#092f3b]">{reportStats.singleTender.tenderReference}</span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#66767d]">Division: </span>
                  <span className="font-medium text-[#092f3b]">{reportStats.singleTender.tenderDivision || "—"}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs font-semibold text-[#66767d]">Tender Title: </span>
                  <span className="font-semibold text-[#092f3b]">{reportStats.singleTender.tenderTitle}</span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#66767d]">First Download: </span>
                  <span className="text-[#092f3b]">{formatDateTime(reportStats.earliestDownloadAt)}</span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#66767d]">Latest Download: </span>
                  <span className="text-[#092f3b]">{formatDateTime(reportStats.latestDownloadAt)}</span>
                </div>
              </div>
            </div>
          ) : reportStats.tenderSummaries.length > 1 ? (
            <div className="space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-[#66767d]">
                Breakdown by Tender Number
              </h5>
              <div className="rounded-xl border border-slate-200 overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-bold uppercase text-[#66767d]">Tender No.</th>
                      <th className="px-3 py-2 font-bold uppercase text-[#66767d]">Tender Title</th>
                      <th className="px-3 py-2 font-bold uppercase text-[#66767d] text-right">Downloads</th>
                      <th className="px-3 py-2 font-bold uppercase text-[#66767d] text-right">Unique Users</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportStats.tenderSummaries.map((t) => (
                      <tr key={`${t.tenderReference}-${t.tenderId}`} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-bold text-[#092f3b] whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedTenderRef(t.tenderReference)}
                            className="hover:text-[#dc2626] underline-offset-2 hover:underline"
                          >
                            {t.tenderReference}
                          </button>
                        </td>
                        <td className="px-3 py-2 text-[#092f3b] truncate max-w-[300px]" title={t.tenderTitle}>
                          {t.tenderTitle}
                        </td>
                        <td className="px-3 py-2 font-semibold text-[#092f3b] text-right">{t.totalDownloads}</td>
                        <td className="px-3 py-2 text-[#66767d] text-right">{t.uniqueDownloaderCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {/* Full Downloader Details Table */}
          <div className="space-y-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#66767d]">
              Downloader Details ({filteredItems.length})
            </h5>
            <div className="rounded-xl border border-slate-200 overflow-hidden max-h-[360px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-3 py-2.5 font-bold uppercase text-[#66767d] w-10">#</th>
                    <th className="px-3 py-2.5 font-bold uppercase text-[#66767d]">Downloaded At</th>
                    <th className="px-3 py-2.5 font-bold uppercase text-[#66767d]">Tender No.</th>
                    <th className="px-3 py-2.5 font-bold uppercase text-[#66767d]">Email</th>
                    <th className="px-3 py-2.5 font-bold uppercase text-[#66767d]">Mobile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item, idx) => (
                    <tr key={item.id || item._id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 text-[#66767d] font-semibold">{idx + 1}</td>
                      <td className="px-3 py-2.5 text-[#092f3b] whitespace-nowrap">
                        {formatDateTime(item.downloadedAt || item.createdAt)}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-[#092f3b] whitespace-nowrap">
                        {item.tenderReference || "N/A"}
                      </td>
                      <td className="px-3 py-2.5 text-blue-600 font-medium break-all">
                        {item.email}
                      </td>
                      <td className="px-3 py-2.5 text-[#092f3b] whitespace-nowrap">
                        {item.mobileNumber}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-[#092f3b] hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TenderDownloadManagement;
