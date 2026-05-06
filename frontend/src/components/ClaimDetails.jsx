import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, CheckCircle, XCircle, AlertTriangle, FileText, Calendar, DollarSign, Hash, Clock, User, BarChart } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8080/claims/status';

function ClaimDetails() {
  const { id } = useParams();
  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClaim = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/${id}`);
        setClaim(response.data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching claim details", error);
        setLoading(false);
      }
    };
    fetchClaim();
  }, [id]);

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  }

  if (!claim) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-slate-800">Claim Not Found</h2>
        <Link to="/" className="text-primary-600 hover:underline mt-4 inline-block">Return to Dashboard</Link>
      </div>
    );
  }

  const { extracted_data, raw_text, status, created_at } = claim;

  const getStatusBanner = () => {
    switch (status) {
      case 'APPROVED':
        return (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 flex items-start mb-8 shadow-sm">
            <CheckCircle className="w-8 h-8 text-emerald-500 mr-4 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-emerald-800">Claim Approved automatically</h3>
              <p className="text-emerald-600 mt-1">All validation rules passed successfully. The claim is ready for payout processing.</p>
            </div>
          </div>
        );
      case 'REJECTED':
        return (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-start mb-8 shadow-sm">
            <XCircle className="w-8 h-8 text-red-500 mr-4 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-red-800">Claim Rejected automatically</h3>
              <p className="text-red-600 mt-1">The claim amount exceeds the auto-approval threshold or required data is missing.</p>
            </div>
          </div>
        );
      case 'REVIEW':
        return (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex items-start mb-8 shadow-sm">
            <AlertTriangle className="w-8 h-8 text-amber-500 mr-4 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-amber-800">Manual Review Required</h3>
              <p className="text-amber-700 mt-1">The AI engine detected missing or invalid required fields. Adjuster review needed.</p>
              <button className="mt-3 bg-white text-amber-700 border border-amber-300 hover:bg-amber-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
                Escalate to Adjuster
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const renderConfidenceBadge = (score) => {
    if (score === undefined || score === null) return null;
    const percentage = Math.round(score * 100);
    let colorClass = "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (percentage < 50) colorClass = "bg-red-100 text-red-700 border-red-200";
    else if (percentage < 80) colorClass = "bg-amber-100 text-amber-700 border-amber-200";
    
    return (
      <span className={`flex items-center text-xs font-bold px-2.5 py-1 rounded-full border ${colorClass}`}>
        <BarChart className="w-3 h-3 mr-1" />
        Confidence: {percentage}%
      </span>
    );
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <Link to="/" className="inline-flex items-center text-slate-500 hover:text-primary-600 mb-6 font-medium transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Link>

      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Claim Report</h1>
          <p className="text-slate-500 mt-2 flex items-center">
            <Clock className="w-4 h-4 mr-1" />
            Processed on {new Date(created_at).toLocaleString()}
          </p>
        </div>
        <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 text-sm font-mono text-slate-500 shadow-sm">
          ID: {id}
        </div>
      </div>

      {getStatusBanner()}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Extracted Data Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-primary-500" />
                AI Extracted Data
              </h2>
              {renderConfidenceBadge(extracted_data?.confidence_score)}
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <p className="text-sm font-medium text-slate-500 flex items-center mb-1">
                    <User className="w-4 h-4 mr-1.5" /> Claimant Name
                  </p>
                  <p className="text-xl font-semibold text-slate-800">{extracted_data?.name || 'Not found'}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <p className="text-sm font-medium text-slate-500 flex items-center mb-1">
                    <FileText className="w-4 h-4 mr-1.5" /> Document Type
                  </p>
                  <p className="text-xl font-semibold text-slate-800">{extracted_data?.document_type || 'Unknown'}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <p className="text-sm font-medium text-slate-500 flex items-center mb-1">
                    <Hash className="w-4 h-4 mr-1.5" /> Policy Number
                  </p>
                  <p className="text-xl font-semibold text-slate-800">{extracted_data?.policy_number || 'Not found'}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <p className="text-sm font-medium text-slate-500 flex items-center mb-1">
                    <DollarSign className="w-4 h-4 mr-1.5" /> Claim Amount
                  </p>
                  <p className="text-xl font-semibold text-slate-800">{extracted_data?.amount ? `$${extracted_data.amount.toFixed(2)}` : 'Not found'}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <p className="text-sm font-medium text-slate-500 flex items-center mb-1">
                    <Calendar className="w-4 h-4 mr-1.5" /> Date of Service
                  </p>
                  <p className="text-xl font-semibold text-slate-800">{extracted_data?.date || 'Not found'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Validation Logs / Fraud Alerts Card */}
          {extracted_data?.validation_log && (
            <div className={`rounded-xl shadow-sm border overflow-hidden ${extracted_data.validation_log.includes('FRAUD') ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
               <div className={`px-6 py-4 border-b flex items-center ${extracted_data.validation_log.includes('FRAUD') ? 'bg-red-100 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
                <AlertTriangle className={`w-5 h-5 mr-2 ${extracted_data.validation_log.includes('FRAUD') ? 'text-red-600' : 'text-amber-500'}`} />
                <h2 className={`text-lg font-bold ${extracted_data.validation_log.includes('FRAUD') ? 'text-red-800' : 'text-slate-800'}`}>System Validation Log</h2>
              </div>
              <div className="p-6">
                <p className={`font-medium ${extracted_data.validation_log.includes('FRAUD') ? 'text-red-700 text-lg' : 'text-slate-700'}`}>
                  {extracted_data.validation_log}
                </p>
              </div>
            </div>
          )}

          {/* JSON Data Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
             <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Raw JSON Data</h2>
            </div>
            <div className="p-6">
              <pre className="bg-slate-900 text-emerald-400 p-4 rounded-lg font-mono text-sm overflow-x-auto whitespace-pre-wrap shadow-inner">
                {JSON.stringify(extracted_data, null, 2)}
              </pre>
            </div>
          </div>

          {/* Raw Text Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Raw OCR Text</h2>
            </div>
            <div className="p-6">
              <div className="bg-slate-50 text-slate-700 p-4 rounded-lg font-mono text-sm overflow-x-auto whitespace-pre-wrap border border-slate-200">
                {raw_text || 'No text extracted.'}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="font-bold text-slate-800 mb-4">Validation Logs</h3>
            <ul className="space-y-4">
               <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-emerald-500 mr-2 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-slate-700">Document Uploaded</p>
                    <p className="text-xs text-slate-500 mt-0.5">Securely saved to storage</p>
                  </div>
               </li>
               <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-emerald-500 mr-2 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-slate-700">Data Extracted</p>
                    <p className="text-xs text-slate-500 mt-0.5">AI Engine processed successfully</p>
                  </div>
               </li>
               <li className="flex items-start">
                  {status === 'REVIEW' ? (
                     <AlertTriangle className="w-5 h-5 text-amber-500 mr-2 mt-0.5" />
                  ) : (
                     <CheckCircle className="w-5 h-5 text-emerald-500 mr-2 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-700">Required Fields Check</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {status === 'REVIEW' ? 'Some fields are missing' : 'All required fields found'}
                    </p>
                  </div>
               </li>
               <li className="flex items-start">
                  {status === 'REJECTED' ? (
                     <XCircle className="w-5 h-5 text-red-500 mr-2 mt-0.5" />
                  ) : (
                     <CheckCircle className="w-5 h-5 text-emerald-500 mr-2 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-700">Amount Threshold</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {status === 'REJECTED' ? 'Amount > $5000, claim rejected automatically' : 'Amount within auto-approve limits'}
                    </p>
                  </div>
               </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClaimDetails;
