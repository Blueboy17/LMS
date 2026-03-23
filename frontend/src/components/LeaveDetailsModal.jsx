import { useEffect, useState } from 'react';
import { getLeaveDetails } from '../api/leaves';

export default function LeaveDetailsModal({ leaveId, onClose }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getLeaveDetails(leaveId)
      .then((data) => {
        if (!cancelled) setDetails(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.detail || 'Failed to load');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [leaveId]);

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Leave Request Details</h2>
          <button className="modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        {loading && <div className="modal-body"><p>Loading...</p></div>}
        {error && <div className="modal-body"><p className="error-text">{error}</p></div>}

        {details && (
          <div className="modal-body">
            <div className="detail-grid">
              <div className="detail-item">
                <label>Leave ID</label>
                <span>{details.id}</span>
              </div>
              <div className="detail-item">
                <label>Student Name</label>
                <span>{details.owner_name}</span>
              </div>
              <div className="detail-item">
                <label>ID Number</label>
                <span>{details.owner_id_no || '—'}</span>
              </div>
              <div className="detail-item">
                <label>Email</label>
                <span>{details.owner_email}</span>
              </div>
              <div className="detail-item">
                <label>Hostel</label>
                <span>{details.hostel}</span>
              </div>
              <div className="detail-item">
                <label>Room No.</label>
                <span>{details.room_no || '—'}</span>
              </div>
              <div className="detail-item">
                <label>Departure Date</label>
                <span>{formatDate(details.departure_date)}</span>
              </div>
              <div className="detail-item">
                <label>Return Date</label>
                <span>{formatDate(details.return_date)}</span>
              </div>
              <div className="detail-item full-width">
                <label>Reason</label>
                <span>{details.reason}</span>
              </div>
              <div className="detail-item">
                <label>Status</label>
                <span className={`status-badge ${
                  details.status?.toLowerCase() === 'approved'
                    ? 'status-approved'
                    : details.status?.toLowerCase() === 'pending'
                    ? 'status-pending'
                    : 'status-rejected'
                }`}>{details.status}</span>
              </div>
              <div className="detail-item">
                <label>Applied On</label>
                <span>{formatDate(details.created_at)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
