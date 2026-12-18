import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import IssueTable from '../../components/IssueTable';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { getIssues } from '../../services/issueService';
import { ISSUE_STATUSES } from '../../utils/constants';
import { formatStatusLabel } from '../../utils/formatters';

export default function MyIssues() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getIssues({
        reporterId: user?.id,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      setIssues(res?.content || []);
    } catch (err) {
      setError(err.message || 'Unable to fetch your complaints.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, search, statusFilter]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  return (
    <div className="d-flex flex-column gap-3">
      <div className="aqua-card p-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <h5 className="mb-1 fw-semibold">My Submitted Complaints</h5>
          <div className="small aqua-text-muted">
            Track status updates, technician assignments, and repair history.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-aqua d-inline-flex align-items-center gap-2 align-self-start align-self-md-auto"
          onClick={() => navigate('/reporter/report')}
        >
          <FilePlus2 size={17} />
          Report Water Loss
        </button>
      </div>

      <div className="aqua-card p-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-7">
            <div className="input-group">
              <span className="input-group-text">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by ID, category, description, or address..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-5">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              {Object.values(ISSUE_STATUSES).map((st) => (
                <option key={st} value={st}>
                  {formatStatusLabel(st)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {loading ? (
        <LoadingSpinner message="Loading your complaints..." />
      ) : (
        <IssueTable
          issues={issues}
          onViewDetails={(issue) => navigate(`/reporter/issues/${issue.id}`)}
          emptyMessage="No complaints found. Submit a new water-loss report to get started."
        />
      )}
    </div>
  );
}
