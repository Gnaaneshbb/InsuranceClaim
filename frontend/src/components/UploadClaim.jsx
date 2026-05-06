import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { UploadCloud, File, X, CheckCircle, AlertTriangle } from 'lucide-react';

const API_BASE_URL = 'http://localhost:8080/claims';

function UploadClaim() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setError(null);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadAndProcess = async () => {
    if (!file) return;

    setError(null);
    
    try {
      // Step 1: Upload
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const uploadRes = await axios.post(`${API_BASE_URL}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      const claimId = uploadRes.data.id;
      setUploading(false);

      // Step 2: Process
      setProcessing(true);
      await axios.post(`${API_BASE_URL}/process/${claimId}`);
      
      setProcessing(false);
      navigate(`/claim/${claimId}`);
      
    } catch (err) {
      console.error('Operation failed', err);
      setError('Failed to upload or process the claim document. Ensure the Spring Boot and Python AI services are running.');
      setUploading(false);
      setProcessing(false);
    }
  };

  const isBusy = uploading || processing;

  return (
    <div className="max-w-2xl mx-auto mt-8">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Upload Claim Document</h2>
        <p className="text-slate-500 mb-8">Upload an image or PDF of the insurance claim. Our AI will automatically extract the details and assess the claim.</p>

        {!file ? (
          <div 
            className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center hover:bg-slate-50 hover:border-primary-400 transition-colors cursor-pointer"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <UploadCloud className="w-8 h-8 text-primary-600" />
            </div>
            <p className="text-slate-700 font-medium text-lg">Click to upload or drag and drop</p>
            <p className="text-slate-500 text-sm mt-2">Supports JPG, PNG, or PDF</p>
            <input 
              type="file" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileChange}
              accept="image/*,application/pdf"
            />
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl p-6 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                  <File className="w-6 h-6 text-slate-600" />
                </div>
                <div>
                  <p className="font-medium text-slate-800 truncate max-w-xs">{file.name}</p>
                  <p className="text-sm text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              </div>
              {!isBusy && (
                <button onClick={removeFile} className="p-2 text-slate-400 hover:text-red-500 transition-colors rounded-full hover:bg-red-50">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
            
            {isBusy && (
              <div className="mt-6">
                <div className="flex justify-between text-sm text-slate-600 mb-2">
                  <span>{uploading ? 'Uploading document...' : 'Processing with AI engine...'}</span>
                  <span className="animate-pulse">{uploading ? 'Uploading' : 'Analyzing'}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div className={`h-2.5 rounded-full w-full ${uploading ? 'bg-primary-400' : 'bg-primary-600 animate-pulse'}`}></div>
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm mb-6 flex items-start">
             <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" />
             <span>{error}</span>
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <button 
            onClick={handleUploadAndProcess} 
            disabled={!file || isBusy}
            className={`px-6 py-3 rounded-xl font-medium flex items-center shadow-sm transition-all ${!file || isBusy ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-primary-600 hover:bg-primary-700 text-white hover:shadow-md'}`}
          >
            {isBusy ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {uploading ? 'Uploading...' : 'Processing...'}
              </>
            ) : (
              <>
                Upload & Analyze
                <CheckCircle className="ml-2 w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default UploadClaim;
