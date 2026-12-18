import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import IssueTable from '../../components/IssueTable';
import LoadingSpinner from '../../components/LoadingSpinner';
import { getIssues } from '../../services/issueService';
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  PRIORITY_LEVELS,
} from '../../utils/constants';
import { formatStatusLabel } from '../../utils/formatters';

export default function AllIssues() {
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const pageSize = 8;

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [area, setArea] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getIssues({
        page,
        size: pageSize,
        search: search.trim() || undefined,
        status: status || undefined,
        category: category || undefined,
        priority: priority || undefined,
        area: area.trim() || undefined,
      });
      setIssues(res?.content || []);
      setTotalElements(res?.totalElements ?? (res?.content?.length || 0));
      setTotalPages(Math.max(1, res?.totalPages || 1));
    } catch (err) {
      setError(err.message || 'Unable to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category, priority, area]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleResetFilters = () => {
    setSearch('');
    setStatus('');
    setCategory('');
    setPriority('');
    setArea('');
    setPage(0);
  };

  const handleExportCsv = () => {
    if (!issues.length) return;
    const headers = ['ID', 'Category', 'Reporter', 'Address', 'Priority', 'Status', 'CreatedAt'];
    const rows = issues.map((i) => [
      i.id,
      `"${String(i.category || '').replace(/"/g, '""')}"`,
      `"${String(i.reporterName || '').replace(/"/g, '""')}"`,
      `"${String(i.address || '').replace(/"/g, '""')}"`,
      i.priority,
      i.status,
      i.createdAt || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aquasentinel-issues-page-${page + 1}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="aqua-card p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h5 className="mb-1 fw-semibold">All Water-Loss Complaints</h5>
          <div className="small aqua-text-muted">
            Showing {issues.length} of {totalElements} complaint(s)
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
          disabled={!issues.length}
          onClick={handleExportCsv}
        >
          <Download size={15} />
          Export Filtered CSV
        </button>
      </div>

      {/* Filters */}
      <div className="aqua-card p-3">
        <div className="row g-2">
          <div className="col-md-4">
            <div className="input-group">
              <span className="input-group-text">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search ID, description, reporter..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </div>

          <div className="col-6 col-md-2">
            <select
              className="form-select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Statuses</option>
              {Object.values(ISSUE_STATUSES).map((s) => (
                <option key={s} value={s}>
                  {formatStatusLabel(s)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-2">
            <select
              className="form-select"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Categories</option>
              {ISSUE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-2">
            <select
              className="form-select"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Priorities</option>
              {PRIORITY_LEVELS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-2">
            <input
              type="text"
              className="form-control"
              placeholder="Area / Locality"
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setPage(0);
              }}
            />
          </div>
        </div>

        <div className="d-flex justify-content-end mt-2">
          <button
            type="button"
            className="btn btn-sm btn-link text-info text-decoration-none p-0"
            onClick={handleResetFilters}
          >
            Clear all filters
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {loading ? (
        <LoadingSpinner message="Loading complaints..." />
      ) : (
        <>
          <IssueTable
            issues={issues}
            showReporter
            onViewDetails={(issue) => navigate(`/coordinator/issues/${issue.id}`)}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex align-items-center justify-content-between aqua-card p-3">
              <div className="small aqua-text-muted">
                Page {page + 1} of {totalPages}
              </div>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-aqua-outline"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-aqua-outline"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
