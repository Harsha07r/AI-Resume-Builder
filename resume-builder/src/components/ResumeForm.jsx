import React, { useState } from 'react';

const ResumeForm = ({ 
  formData, 
  setFormData, 
  validationErrors, 
  setValidationErrors, 
  isLoading 
}) => {
  const [response, setResponse] = useState('');

  const handleSubmit = async (e) => {
  e.preventDefault();

  if (!formData.prompt) {
    setValidationErrors({
      prompt: 'Prompt is required.',
    });

    return;
  }

  try {

    const res = await fetch(
      'http://localhost:4000/generate',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: formData.prompt,
        }),
      }
    );

    if (!res.ok) {
      throw new Error('API request failed');
    }

    const data = await res.json();

    setResponse(data.response);

  } catch (error) {

    console.error(
      'Error fetching response:',
      error
    );
  }
};
  return (
    <div className="card border-0 shadow-lg mb-5" style={{
      borderRadius: '20px',
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(20px)',
      animation: 'fadeInUp 1s ease-out 0.3s both'
    }}>
      <div className="card-header text-center py-4 border-0" style={{
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
        borderRadius: '20px 20px 0 0'
      }}>
        <h3 className="mb-2 fw-bold" style={{color: '#667eea'}}>
          <i className="fas fa-rocket me-2"></i>
          Create Your Perfect Application
        </h3>
        <p className="text-muted mb-0">Fill in your details and let AI do the magic</p>
      </div>
      
      <div className="card-body p-5">
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="prompt" className="form-label">
              Prompt
            </label>
            <input
              type="text"
              id="prompt"
              className="form-control"
              value={formData.prompt || ''}
              onChange={(e) =>
                setFormData({ ...formData, prompt: e.target.value })
              }
            />
            {validationErrors.prompt && (
              <div className="text-danger">{validationErrors.prompt}</div>
            )}
          </div>
          <button type="submit" className="btn btn-primary" disabled={isLoading}>
            {isLoading ? 'Generating...' : 'Generate'}
          </button>
        </form>

        {response && (
          <div className="mt-4">
            <h5>Generated Response:</h5>
            <p>{response}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeForm;