import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { applyLeave } from '../api/leaves';
import { getMe } from '../api/auth';
import { getSettings } from '../api/admin';

export default function ApplyLeave() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  const [form, setForm] = useState({
    hostel: '',
    room_no: '',
    departure_date: '',
    return_date: '',
    reason: '',
  });
  const [error, setError] = useState('');
  const [userRole, setUserRole] = useState('');
  const [hostels, setHostels] = useState([]);

  useEffect(() => {
    getMe()
      .then((user) => {
        setUserName(user.name);
        setUserRole(user.role);
        localStorage.setItem('userName', user.name);
      })
      .catch(() => navigate('/'));
      
    getSettings().then(data => {
      if (data.hostels) {
        setHostels(data.hostels);
      }
    }).catch(console.error);
  }, [navigate]);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await applyLeave(form);
      navigate('/leaves-status');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit leave request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper">
      <Header userName={userName} role={userRole} />
      <main className="main-content">
        <div className="apply-container">
          <h2 className="page-title">Apply for Leave</h2>

          {error && <div className="form-error">{error}</div>}

          <form className="apply-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="hostel">Hostel</label>
                <select
                  id="hostel"
                  name="hostel"
                  required
                  value={form.hostel}
                  onChange={handleChange}
                >
                  <option value="">Select Hostel</option>
                  {hostels.map((h, i) => (
                    <option key={i} value={h.name}>{h.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="room_no">Room Number</label>
                <input
                  id="room_no"
                  name="room_no"
                  type="text"
                  value={form.room_no}
                  onChange={handleChange}
                  placeholder="e.g. 3042"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="departure_date">Departure Date</label>
                <input
                  id="departure_date"
                  name="departure_date"
                  type="date"
                  required
                  value={form.departure_date}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="return_date">Return Date</label>
                <input
                  id="return_date"
                  name="return_date"
                  type="date"
                  required
                  value={form.return_date}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reason">Reason for Leave</label>
              <textarea
                id="reason"
                name="reason"
                required
                rows={4}
                value={form.reason}
                onChange={handleChange}
                placeholder="Enter your reason for leave..."
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Leave Application'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
