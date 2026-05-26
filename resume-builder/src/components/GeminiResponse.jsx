import React from 'react';

const GeminiResponse = ({ response, companyName, isLoading }) => {
  if (isLoading) {
    return (
      <div className="mt-5">
        <div className="card shadow-lg border-0" style={{borderRadius: '15px'}}>
          <div className="card-body p-4">
            <div className="d-flex align-items-center gap-3 p-4 rounded-3" style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white'
            }}>
              <i className="fas fa-spinner fa-spin" style={{fontSize: '1.5rem'}}></i>
              <div>
                <h5 className="mb-1 fw-semibold">Generating your personalized career package...</h5>
                <p className="mb-0 opacity-90" style={{fontSize: '0.9rem'}}>
                  <i className="fas fa-magic me-2"></i>AI is crafting your tailored resume and cover letter
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!response) return null;

  return (
    <div className="mt-5">
      <div className="card shadow-lg border-0" style={{borderRadius: '15px'}}>
        <div className="card-header text-white text-center py-4" style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '15px 15px 0 0'
        }}>
          <h4 className="mb-1 fw-normal">✨ Your Personalized Career Package</h4>
          <small className="opacity-75">
            Powered by <span style={{
              background: 'linear-gradient(135deg, #ffffff 0%, #f093fb 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontWeight: 'bold',
              fontSize: '1rem'
            }}>Gemini AI</span> • Generated for {companyName || 'Your Target Company'}
          </small>
        </div>
        
        {/* Response formatting logic would go here */}
        
        <div className="card-footer text-center py-3" style={{
          backgroundColor: '#f8f9fa',
          borderRadius: '0 0 15px 15px'
        }}>
          <small className="text-muted" style={{fontSize: '0.85rem'}}>
            <i className="fas fa-calendar-alt me-2"></i>
            Generated on {new Date().toLocaleDateString()} | 
            <i className="fas fa-robot ms-2 me-1"></i>
            Powered by Gemini AI
          </small>
        </div>
      </div>
    </div>
  );
};

export default GeminiResponse;