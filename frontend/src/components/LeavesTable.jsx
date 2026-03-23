import { useState } from 'react';
import LeaveDetailsModal from './LeaveDetailsModal';
import { downloadLeavePDF } from '../api/leaves';

export default function LeavesTable({ leaves, user }) {
  const [selectedLeaveId, setSelectedLeaveId] = useState(null);

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const statusClass = (status) => {
    const s = status?.toLowerCase();
    if (s === 'approved') return 'st-approved';
    if (s === 'not approved' || s === 'rejected') return 'st-rejected';
    return 'st-pending';
  };

  const handleDownload = async (id) => {
    try {
      await downloadLeavePDF(id);
    } catch (err) {
      alert(err.response?.data?.detail || 'PDF download failed');
    }
  };

  return (
    <>
      <div className="table-container">
        <table className="leaves-table">
          <thead>
            <tr>
              <th>Sr No.</th>
              <th>IDNO</th>
              <th>Name</th>
              <th>Hostel</th>
              <th>Room No.</th>
              <th>Departure Date</th>
              <th>Return Date</th>
              <th>Leave Reason</th>
              <th>Application Status</th>
              <th>Leaves Applied On</th>
              <th>Action</th>
              <th>Download Leave Approval</th>
            </tr>
          </thead>
          <tbody>
            {leaves.length === 0 ? (
              <tr>
                <td colSpan={12} className="empty-row">
                  No leave requests found.
                </td>
              </tr>
            ) : (
              leaves.map((leave, idx) => (
                <tr key={leave.id}>
                  <td>{idx + 1}</td>
                  <td>{user?.id_no || '—'}</td>
                  <td>{user?.name || '—'}</td>
                  <td>{leave.hostel}</td>
                  <td>{leave.room_no || '—'}</td>
                  <td>{formatDate(leave.departure_date)}</td>
                  <td>{formatDate(leave.return_date)}</td>
                  <td className="reason-cell">{leave.reason}</td>
                  <td>
                    <span className={`status-text ${statusClass(leave.status)}`}>
                      {leave.status}
                    </span>
                  </td>
                  <td>{formatDate(leave.created_at)}</td>
                  <td>
                    <button
                      className="link-btn link-blue"
                      onClick={() => setSelectedLeaveId(leave.id)}
                    >
                      View Details
                    </button>
                  </td>
                  <td>
                    {leave.status?.toLowerCase() === 'approved' ? (
                      <button
                        className="link-btn link-blue"
                        onClick={() => handleDownload(leave.id)}
                      >
                        Download Leave Approval
                      </button>
                    ) : (
                      ''
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedLeaveId && (
        <LeaveDetailsModal
          leaveId={selectedLeaveId}
          onClose={() => setSelectedLeaveId(null)}
        />
      )}
    </>
  );
}
