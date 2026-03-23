import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import LeavesTable from '../components/LeavesTable';
import { getMyLeaves } from '../api/leaves';
import { getMe } from '../api/auth';

export default function LeavesStatus() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getMe(), getMyLeaves()])
      .then(([userData, leavesData]) => {
        setUser(userData);
        localStorage.setItem('userName', userData.name);
        setLeaves(leavesData);
      })
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [navigate]);

  return (
    <div className="page-wrapper">
      <Header userName={user?.name} role={user?.role} />
      <main className="main-content">
        <h2 className="section-title">Leaves Status</h2>

        {/* Yellow accent bar under title */}
        <div className="title-accent"></div>

        {loading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>Loading your leave requests...</p>
          </div>
        ) : (
          <LeavesTable leaves={leaves} user={user} />
        )}
      </main>
    </div>
  );
}
