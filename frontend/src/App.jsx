import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { Activity, LayoutDashboard, UploadCloud, LogOut } from 'lucide-react';
import Dashboard from './components/Dashboard';
import UploadClaim from './components/UploadClaim';
import ClaimDetails from './components/ClaimDetails';
import Login from './components/Login';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem('user');
    if (user) {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<Login onLogin={handleLogin} />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen flex bg-slate-50">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-slate-200 hidden md:block">
          <div className="h-16 flex items-center px-6 border-b border-slate-200">
            <Activity className="w-6 h-6 text-primary-600 mr-2" />
            <span className="text-xl font-bold text-slate-800">ClaimAI</span>
          </div>
          <nav className="p-4 flex flex-col h-[calc(100vh-4rem)]">
            <div className="space-y-2 flex-1">
              <Link to="/" className="flex items-center px-4 py-3 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors font-medium">
                <LayoutDashboard className="w-5 h-5 mr-3 text-slate-500" />
                Dashboard
              </Link>
              <Link to="/upload" className="flex items-center px-4 py-3 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors font-medium">
                <UploadCloud className="w-5 h-5 mr-3 text-slate-500" />
                Upload Claim
              </Link>
            </div>
            
            <button 
              onClick={handleLogout}
              className="flex items-center px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors mt-auto font-medium"
            >
              <LogOut className="w-5 h-5 mr-3" />
              Sign Out
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <header className="h-16 bg-white border-b border-slate-200 flex items-center px-8 md:hidden justify-between">
            <div className="flex items-center">
              <Activity className="w-6 h-6 text-primary-600 mr-2" />
              <span className="text-xl font-bold text-slate-800">ClaimAI</span>
            </div>
            <button onClick={handleLogout} className="text-slate-500 hover:text-red-600">
              <LogOut className="w-5 h-5" />
            </button>
          </header>
          <div className="p-8 max-w-7xl mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/upload" element={<UploadClaim />} />
              <Route path="/claim/:id" element={<ClaimDetails />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
