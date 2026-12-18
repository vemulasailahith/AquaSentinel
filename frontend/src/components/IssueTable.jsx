import { Eye } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import { formatDate } from '../utils/formatters';

export default function IssueTable({
  issues = [],
  onViewDetails,
  showReporter = false,
  emptyMessage = 'No complaints found matching your criteria.',
}) {
  if (!issues.length) {
    return (
      <div className="aqua-card p-4 text-center aqua-text-muted">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="aqua-card overflow-hidden">
      <div className="table-responsive">
        <table className="table table-aqua table-hover align-middle">
          <thead>
            <tr>
              <th>ID</th>
              <th>Category</th>
              {showReporter && <th>Reporter</th>}
              <th>Submitted</th>
              <th>Location</th>
              <th>Priority</th>
              <th>Status</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue) => (
              <tr key={issue.id}>
                <td className="fw-bold text-info">#{issue.id}</td>
                <td>
                  <div className="fw-medium text-white">{issue.category}</div>
                  {issue.duplicateOfIssueId && (
                    <small className="text-warning">
                      Duplicate of #{issue.duplicateOfIssueId}
                    </small>
                  )}
                </td>
                {showReporter && <td>{issue.reporterName || 'Citizen'}</td>}
                <td className="small aqua-text-muted">
                  {formatDate(issue.createdAt || issue.observedAt)}
                </td>
                <td style={{ maxWidth: 230 }}>
                  <div className="text-truncate" title={issue.address}>
                    {issue.address}
                  </div>
                </td>
                <td>
                  <PriorityBadge priority={issue.priority} />
                </td>
                <td>
                  <StatusBadge status={issue.status} />
                </td>
                <td className="text-end">
                  <button
                    type="button"
                    className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
                    onClick={() => onViewDetails(issue)}
                  >
                    <Eye size={14} />
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
