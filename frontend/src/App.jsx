import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import ApplyLeave from './pages/ApplyLeave';
import LeavesStatus from './pages/LeavesStatus';
import AdminDashboard from './pages/AdminDashboard'; // new import

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/apply-leave" element={<ApplyLeave />} />
        <Route path="/leaves-status" element={<LeavesStatus />} />
        <Route path="/admin" element={<AdminDashboard />} /> {/* new route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
