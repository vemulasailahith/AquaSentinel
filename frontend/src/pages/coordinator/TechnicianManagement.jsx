import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, Users, Wrench } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { getTechnicians } from '../../services/issueService';

export default function TechnicianManagement() {
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTechnicians = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTechnicians();
      setTechnicians(Array.isArray(res) ? res : res?.content || []);
    } catch (err) {
      setError(err.message || 'Unable to load technician roster.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTechnicians();
  }, [loadTechnicians]);

  if (loading) return <LoadingSpinner message="Loading technicians and workloads..." />;

  const totalAssigned = technicians.reduce((acc, t) => acc + (t.assignedCount || 0), 0);
  const totalActive = technicians.reduce((acc, t) => acc + (t.activeWorkload || 0), 0);
  const totalCompleted = technicians.reduce((acc, t) => acc + (t.completedCount || 0), 0);

  return (
    <div className="d-flex flex-column gap-4">
      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      <div className="row g-3">
        <div className="col-6 col-xl-3">
          <StatCard
            title="Field Technicians"
            value={technicians.length}
            subtitle="Active roster"
            icon={Users}
            accent="#22d3ee"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            title="Assigned Work Orders"
            value={totalAssigned}
            subtitle="Total dispatched tasks"
            icon={ClipboardList}
            accent="#14b8a6"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            title="Active Workload"
            value={totalActive}
            subtitle="Open field repairs"
            icon={Wrench}
            accent="#f97316"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            title="Completed Repairs"
            value={totalCompleted}
            subtitle="Resolved work orders"
            icon={CheckCircle2}
            accent="#22c55e"
          />
        </div>
      </div>

      <div className="aqua-card overflow-hidden">
        <div className="p-3 border-bottom" style={{ borderColor: 'var(--aqua-border)' }}>
          <h6 className="mb-0 fw-semibold">Technician Workload Roster</h6>
        </div>
        <div className="table-responsive">
          <table className="table table-aqua table-hover align-middle">
            <thead>
              <tr>
                <th>Technician</th>
                <th>Specialty</th>
                <th>Assigned Work Orders</th>
                <th>Current Workload</th>
                <th>Completed</th>
                <th>Active Orders</th>
              </tr>
            </thead>
            <tbody>
              {technicians.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center aqua-text-muted py-4">
                    No technicians returned by backend.
                  </td>
                </tr>
              ) : (
                technicians.map((tech) => (
                  <tr key={tech.id}>
                    <td>
                      <div className="fw-semibold text-white">{tech.name}</div>
                      <div className="small aqua-text-muted">{tech.email}</div>
                    </td>
                    <td className="small">{tech.specialty || 'Field Operations'}</td>
                    <td className="fw-semibold text-info">{tech.assignedCount ?? 0}</td>
                    <td>
                      <span className="fw-semibold text-warning">{tech.activeWorkload ?? 0}</span>{' '}
                      <span className="small aqua-text-muted">active</span>
                    </td>
                    <td className="fw-semibold text-success">{tech.completedCount ?? 0}</td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {(tech.workOrders || []).length === 0 ? (
                          <span className="small aqua-text-muted">Available</span>
                        ) : (
                          tech.workOrders.map((wo) => (
                            <span
                              key={wo.id}
                              className="d-inline-flex align-items-center gap-1 small aqua-surface px-2 py-1"
                            >
                              <span>#{wo.id}</span>
                              <StatusBadge status={wo.status} />
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
