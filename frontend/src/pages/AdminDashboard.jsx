import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { getMe } from '../api/auth';
import { getAdminUsers, changeUserRole, deleteUser, getAdminLeaves, getSettings, updateSettings, uploadSignature } from '../api/admin';
import { downloadLeavePDF } from '../api/leaves';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('leaves'); // 'leaves', 'users', 'config'
  const [users, setUsers] = useState([]);
  const [leaves, setLeaves] = useState([]);
  
  // Settings State
  const [cwName, setCwName] = useState('');
  const [hostels, setHostels] = useState([]);
  const [newHostelName, setNewHostelName] = useState('');
  const [newWardenName, setNewWardenName] = useState('');

  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const userData = await getMe();
        if (userData.role !== 'admin') {
          navigate('/leaves-status');
          return;
        }
        setUser(userData);
        fetchLeaves();
        fetchUsers();
        fetchConfig();
      } catch (err) {
        navigate('/');
      }
    }
    loadData();
  }, [navigate]);

  const fetchUsers = async () => setUsers(await getAdminUsers());
  const fetchLeaves = async () => setLeaves(await getAdminLeaves());
  const fetchConfig = async () => {
    const data = await getSettings();
    setCwName(data.chief_warden_name || '');
    setHostels(data.hostels || []);
  };

  const handleRoleToggle = async (targetUser) => {
    const newRole = targetUser.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Are you sure you want to make ${targetUser.name} a ${newRole}?`)) return;
    try {
      await changeUserRole(targetUser.id, newRole);
      fetchUsers();
    } catch (err) { alert('Failed to change role'); }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Delete user ${targetUser.name}?`)) return;
    try {
      await deleteUser(targetUser.id);
      fetchUsers();
    } catch (err) { alert('Failed to delete user'); }
  };

  const handleDownload = async (id) => {
    try { await downloadLeavePDF(id); } catch (err) { alert("Failed to download PDF."); }
  };

  // --- Configuration Handlers ---
  const saveSettings = async (overrideHostels = hostels) => {
    setSavingSettings(true);
    try {
      await updateSettings({
        chief_warden_name: cwName,
        hostels: overrideHostels
      });
      alert('Settings saved!');
    } catch(e) {
      alert('Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const addHostel = () => {
    if (!newHostelName || !newWardenName) return alert("Fill both fields");
    const updated = [...hostels, { name: newHostelName, warden_name: newWardenName, signature: "" }];
    setHostels(updated);
    setNewHostelName('');
    setNewWardenName('');
    saveSettings(updated);
  };

  const removeHostel = (index) => {
    const updated = hostels.filter((_, i) => i !== index);
    setHostels(updated);
    saveSettings(updated);
  };

  const updateHostelWarden = (index, val) => {
    const updated = [...hostels];
    updated[index].warden_name = val;
    setHostels(updated);
  };

  const handleSignatureUpload = async (key, e, index = null) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const res = await uploadSignature(key, file);
      if (index !== null) {
        const updated = [...hostels];
        updated[index].signature = res.path;
        setHostels(updated);
        await saveSettings(updated);
      } else {
        await updateSettings({ chief_warden_signature: res.path });
        alert("Chief Warden signature uploaded!");
      }
    } catch(err) {
      alert("Failed to upload signature.");
    }
  };

  if (!user) return <div className="loading-state">Loading Admin Dashboard...</div>;

  return (
    <div className="portal-container">
      <Header userName={user.name} role={user.role} />
      
      <main className="portal-content">
        <div className="section-title">
          <h2>Administration Dashboard</h2>
        </div>

        <div className="admin-tabs">
          <button className={`admin-tab ${activeTab === 'leaves' ? 'active' : ''}`} onClick={() => setActiveTab('leaves')}>All System Leaves</button>
          <button className={`admin-tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>User Management</button>
          <button className={`admin-tab ${activeTab === 'config' ? 'active' : ''}`} onClick={() => setActiveTab('config')}>System Configuration</button>
        </div>

        {activeTab === 'leaves' && (
          <div className="table-responsive">
            <table className="bits-table">
              <thead>
                <tr>
                  <th>Sr No.</th>
                  <th>IDNO</th>
                  <th>Name</th>
                  <th>Hostel</th>
                  <th>Room No.</th>
                  <th>Departure Date</th>
                  <th>Return Date</th>
                  <th>Application Status</th>
                  <th>Download Leave Approval</th>
                </tr>
              </thead>
              <tbody>
                {leaves.length === 0 ? (
                  <tr><td colSpan="9" style={{ textAlign: "center", padding: "20px" }}>No leaves found in system.</td></tr>
                ) : (
                  leaves.map((l, index) => (
                    <tr key={l.id}>
                      <td>{index + 1}</td>
                      <td>{l.owner_id_no || 'N/A'}</td>
                      <td>{l.owner_name}</td>
                      <td>{l.hostel}</td>
                      <td>{l.room_no || 'N/A'}</td>
                      <td>{l.departure_date}</td>
                      <td>{l.return_date}</td>
                      <td className="status-text approved">{l.status}</td>
                      <td><button className="text-action-btn" onClick={() => handleDownload(l.id)}>Download Slip</button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="table-responsive">
            <table className="bits-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>IDNO</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Change Role</th>
                  <th>Remove System Access</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.id_no || 'N/A'}</td>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td style={{ fontWeight: u.role === 'admin' ? 'bold' : 'normal' }}>{u.role.toUpperCase()}</td>
                    <td>
                      <button className="text-action-btn" onClick={() => handleRoleToggle(u)} disabled={u.id === user.id} style={{ color: u.role === 'admin' ? '#d32f2f' : '#1976d2' }}>
                        {u.role === 'admin' ? 'Demote to User' : 'Elevate to Admin'}
                      </button>
                    </td>
                    <td>
                      <button className="text-action-btn" style={{ color: '#d32f2f' }} onClick={() => handleDeleteUser(u)} disabled={u.id === user.id}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'config' && (
          <div className="config-panel">
            <div className="config-section card-glass">
              <h3>Chief Warden Settings</h3>
              <div className="form-group row">
                <label>Chief Warden Name:</label>
                <input type="text" value={cwName} onChange={(e) => setCwName(e.target.value)} />
                <button className="btn-primary small" onClick={() => saveSettings()} disabled={savingSettings}>Save Name</button>
              </div>
              <div className="form-group row">
                <label>Upload Signature:</label>
                <input type="file" accept="image/*" onChange={(e) => handleSignatureUpload("chief_warden_signature", e)} />
              </div>
            </div>

            <div className="config-section card-glass" style={{ marginTop: '20px' }}>
              <h3>Hostels & Wardens</h3>
              <div className="add-hostel-bar">
                <input type="text" placeholder="Hostel Name (e.g. AH-1)" value={newHostelName} onChange={(e) => setNewHostelName(e.target.value)} />
                <input type="text" placeholder="Warden Name" value={newWardenName} onChange={(e) => setNewWardenName(e.target.value)} />
                <button className="btn-secondary" onClick={addHostel}>Add Hostel</button>
              </div>

              <table className="bits-table" style={{ marginTop: '20px' }}>
                <thead>
                  <tr>
                    <th>Hostel</th>
                    <th>Warden Name</th>
                    <th>Update Warden</th>
                    <th>Upload Signature</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {hostels.map((h, i) => (
                    <tr key={i}>
                      <td><strong>{h.name}</strong></td>
                      <td>
                        <input type="text" value={h.warden_name} onChange={(e) => updateHostelWarden(i, e.target.value)} style={{ padding: '4px', border: '1px solid #ccc' }} />
                      </td>
                      <td><button className="text-action-btn" onClick={() => saveSettings()}>Save</button></td>
                      <td><input type="file" accept="image/*" onChange={(e) => handleSignatureUpload(`warden_sig_${h.name}`, e, i)} /></td>
                      <td><button className="text-action-btn" style={{color: 'red'}} onClick={() => removeHostel(i)}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
