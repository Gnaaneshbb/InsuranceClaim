import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { FileText, Clock, CheckCircle, XCircle, AlertTriangle, TrendingUp, PieChart, Activity } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8080/claims';
const ANALYTICS_URL = 'http://localhost:8080/claims/analytics';

function Dashboard() {
  const [claims, setClaims] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [claimsRes, analyticsRes] = await Promise.all([
        axios.get(API_BASE_URL),
        axios.get(ANALYTICS_URL)
      ]);
      setClaims(claimsRes.data);
      setAnalytics(analyticsRes.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching data", error);
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'APPROVED': return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      case 'REJECTED': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'REVIEW': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      default: return <Clock className="w-5 h-5 text-slate-400" />;
    }
  };

  const getStatusBadge = (status) => {
    const baseClasses = "px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 w-max shadow-sm";
    switch (status) {
      case 'APPROVED': return <span className={`${baseClasses} bg-emerald-100 border border-emerald-200 text-emerald-700`}>{getStatusIcon(status)} Approved</span>;
      case 'REJECTED': return <span className={`${baseClasses} bg-red-100 border border-red-200 text-red-700`}>{getStatusIcon(status)} Rejected</span>;
      case 'REVIEW': return <span className={`${baseClasses} bg-amber-100 border border-amber-200 text-amber-700`}>{getStatusIcon(status)} Review</span>;
      default: return <span className={`${baseClasses} bg-slate-100 border border-slate-200 text-slate-700`}>{getStatusIcon(status)} Pending</span>;
    }
  };

  const getConfidenceBadge = (score) => {
    if (score === undefined || score === null) return <span className="text-slate-400 text-sm">N/A</span>;
    const percentage = Math.round(score * 100);
    let colorClass = "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (percentage < 50) colorClass = "bg-red-100 text-red-700 border-red-200";
    else if (percentage < 80) colorClass = "bg-amber-100 text-amber-700 border-amber-200";
    
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-bold border ${colorClass}`}>
        {percentage}%
      </span>
    );
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Enterprise Dashboard</h1>
          <p className="text-slate-500 mt-1">Overview of all AI-processed insurance claims and analytics.</p>
        </div>
        <Link to="/upload" className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm flex items-center">
          + New Claim
        </Link>
      </div>

      {/* Analytics Section */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-slate-500 mb-1">Total Claims Processed</p>
               <p className="text-3xl font-bold text-slate-800">{analytics.total_claims}</p>
             </div>
             <div className="w-12 h-12 bg-primary-50 rounded-full flex items-center justify-center">
                <Activity className="w-6 h-6 text-primary-600" />
             </div>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-slate-500 mb-1">Approval Rate</p>
               <p className="text-3xl font-bold text-emerald-600">{analytics.approval_rate}%</p>
             </div>
             <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
             </div>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-slate-500 mb-1">Manual Review Rate</p>
               <p className="text-3xl font-bold text-amber-500">{analytics.review_rate}%</p>
             </div>
             <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center">
                <PieChart className="w-6 h-6 text-amber-500" />
             </div>
          </div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
             <div>
               <p className="text-sm font-medium text-slate-500 mb-1">Rejection Rate</p>
               <p className="text-3xl font-bold text-red-500">{analytics.rejection_rate}%</p>
             </div>
             <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-500" />
             </div>
          </div>
        </div>
      )}

      {/* Claims Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
           <h2 className="text-lg font-bold text-slate-800">Recent Claims</h2>
        </div>
        {claims.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <FileText className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="text-lg font-medium text-slate-700">No claims found</p>
            <p>Upload a new claim document to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-slate-200">
                  <th className="px-6 py-4 font-semibold text-slate-600 text-sm tracking-wider">Policy Number</th>
                  <th className="px-6 py-4 font-semibold text-slate-600 text-sm tracking-wider">Name</th>
                  <th className="px-6 py-4 font-semibold text-slate-600 text-sm tracking-wider">Type</th>
                  <th className="px-6 py-4 font-semibold text-slate-600 text-sm tracking-wider">Amount</th>
                  <th className="px-6 py-4 font-semibold text-slate-600 text-sm tracking-wider">AI Confidence</th>
                  <th className="px-6 py-4 font-semibold text-slate-600 text-sm tracking-wider">Status</th>
                  <th className="px-6 py-4 font-semibold text-slate-600 text-sm tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {claims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-800">
                      {claim.extracted_data?.policy_number || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {claim.extracted_data?.name || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-xs font-medium border border-slate-200">
                        {claim.extracted_data?.document_type || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-800">
                      {claim.extracted_data?.amount ? `$${claim.extracted_data.amount.toFixed(2)}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      {getConfidenceBadge(claim.extracted_data?.confidence_score)}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(claim.status)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link to={`/claim/${claim.id}`} className="text-primary-600 hover:text-primary-800 font-medium text-sm">
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
