import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Send, Star } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { submitIssueFeedback } from '../../services/feedbackService';
import { getIssueById } from '../../services/issueService';

export default function Feedback() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getIssueById(id);
        if (active) setIssue(data);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load issue.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5.');
      return;
    }

    setSubmitting(true);
    try {
      await submitIssueFeedback(id, {
        rating,
        comment: comment.trim(),
        reporterId: user?.id,
      });
      navigate(`/reporter/issues/${id}`);
    } catch (err) {
      setError(err.message || 'Failed to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading feedback form..." />;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-7">
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline mb-3 d-inline-flex align-items-center gap-1"
          onClick={() => navigate(`/reporter/issues/${id}`)}
        >
          <ArrowLeft size={15} />
          Back to Complaint #{id}
        </button>

        <div className="aqua-card p-4">
          <h4 className="fw-bold mb-1">Rate Repair Service</h4>
          <p className="small aqua-text-muted mb-4">
            Share your experience for Complaint #{id} ({issue?.category || 'Water Issue'}).
          </p>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          {issue && issue.status !== 'RESOLVED' ? (
            <div className="alert alert-warning small">
              Feedback is enabled once this issue reaches <strong>RESOLVED</strong> status. Current status: <strong>{issue.status}</strong>.
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="form-label fw-medium text-white d-block">
                  Satisfaction Rating
                </label>
                <div className="d-flex align-items-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`btn btn-sm ${
                        num <= rating ? 'btn-warning text-dark' : 'btn-aqua-outline'
                      }`}
                      onClick={() => setRating(num)}
                      aria-label={`Rate ${num} stars`}
                    >
                      <Star size={18} fill={num <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                  <span className="ms-2 fw-semibold text-white">{rating} / 5</span>
                </div>
              </div>

              <div className="mb-4">
                <label htmlFor="feedbackComment" className="form-label fw-medium text-white">
                  Comments <span className="aqua-text-muted small">(Optional)</span>
                </label>
                <textarea
                  id="feedbackComment"
                  rows={4}
                  className="form-control"
                  placeholder="Was the leak fully repaired? How timely was the response?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-aqua px-4 d-inline-flex align-items-center gap-2"
              >
                <Send size={16} />
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
