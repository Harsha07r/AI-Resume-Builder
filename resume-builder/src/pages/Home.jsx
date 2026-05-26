import React from 'react';
import {useState} from 'react';
function Home(){
    const [formData, setFormData] = useState({
        companyName: '',
        applyingAs: 'Fresher',
        coverLetterTone: 'Formal',
        jobDescription: '',
        currentResume: ''
    });
    const [geminiResponse, setGeminiResponse] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [lastRequestTime, setLastRequestTime] = useState(0);

    // Function to clean resume text
    const cleanResumeText = (text) => {
        if (!text) return '';
        
        return text
            // Remove line numbers (e.g., "1.", "2)", "1-", etc.)
            .replace(/^\s*\d+[.):-]?\s*/gm, '')
            // Remove page numbers (e.g., "Page 1 of 2", "1/2", etc.)
            .replace(/page\s*\d+\s*(of\s*\d+)?/gi, '')
            .replace(/\d+\/\d+/g, '')
            // Remove excessive special characters and symbols
            .replace(/[•●◦▪▫■□▲►◄▼♦♣♠♥]/g, '• ') // Replace fancy bullets with standard
            .replace(/[─━┄┅┆┇┈┉┊┋]/g, '-') // Replace fancy dashes
            .replace(/[""'']/g, '"') // Replace fancy quotes
            .replace(/[–—]/g, '-') // Replace em/en dashes
            // Remove excessive whitespace and line breaks
            .replace(/\s{3,}/g, ' ') // Replace 3+ spaces with single space
            .replace(/\n{3,}/g, '\n\n') // Replace 3+ line breaks with double
            // Remove headers/footers patterns
            .replace(/^\s*(resume|cv|curriculum vitae)\s*$/gmi, '')
            .replace(/^\s*(confidential|personal|private)\s*$/gmi, '')
            // Remove email/phone patterns that might be scattered
            .replace(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, (match) => match.replace(/[-.\s]/g, '-'))
            // Clean up formatting artifacts
            .replace(/\|\s*\|/g, '') // Remove empty table cells
            .replace(/_{3,}/g, '') // Remove underline formatting
            .replace(/={3,}/g, '') // Remove equals formatting
            .replace(/-{3,}/g, '---') // Standardize long dashes
            // Remove extra periods and commas
            .replace(/\.{2,}/g, '.') // Replace multiple periods
            .replace(/,{2,}/g, ',') // Replace multiple commas
            // Clean up spacing around punctuation
            .replace(/\s+([,.;:!?])/g, '$1') // Remove space before punctuation
            .replace(/([,.;:!?])\s{2,}/g, '$1 ') // Single space after punctuation
            // Final cleanup
            .trim()
            .replace(/^\n+|\n+$/g, ''); // Remove leading/trailing newlines
    };

    // Validation function
    const validateForm = () => {
        const errors = {};
        
        if (!formData.companyName.trim()) {
            errors.companyName = 'Please enter the company name';
        }
        
        if (!formData.jobDescription.trim()) {
            errors.jobDescription = 'Please enter the job description';
        }
        
        if (!formData.currentResume.trim()) {
            errors.currentResume = 'Please enter your current resume content';
        }
        
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

   async function handleGeneratedData(e){
        e.preventDefault(); // Prevent form submission
        
        // Validate form before proceeding
        if (!validateForm()) {
            return; // Stop execution if validation fails
        }
        
        // Rate limiting check
        const now = Date.now();
        const timeSinceLastRequest = now - lastRequestTime;
        const minInterval = 4000; // 4 seconds minimum between requests
        
        if (timeSinceLastRequest < minInterval) {
          const waitTime = Math.ceil((minInterval - timeSinceLastRequest) / 1000);
          setGeminiResponse(`⏳ **Please Wait**

To avoid API rate limits, please wait ${waitTime} more second${waitTime > 1 ? 's' : ''} before making another request.

**Why this helps:**
• Prevents API overload errors
• Ensures better success rate
• Follows Gemini API best practices`);
          return;
        }

        setIsLoading(true); // Start loading
        setGeminiResponse(''); // Clear previous response
        setValidationErrors({}); // Clear any previous validation errors  
        setLastRequestTime(now); // Track request time

        // Scroll to loading section after a short delay to ensure DOM is updated
        setTimeout(() => {
          const loadingElement = document.getElementById('loading-section');
          if (loadingElement) {
            const elementTop = loadingElement.getBoundingClientRect().top + window.pageYOffset;
            const offsetTop = elementTop - 20; // 20px offset from top for better spacing
            
            window.scrollTo({
              top: offsetTop,
              behavior: 'smooth'
            });
          }
        }, 100);

        // Clean the resume content before sending to AI
        const cleanedResume = cleanResumeText(formData.currentResume);
        const cleanedJobDescription = cleanResumeText(formData.jobDescription);

  const prompt=` 
    You are a professional career coach and resume optimization expert. 
Your task is to generate a personalized cover letter, improve the resume content, 
and provide an ATS (Applicant Tracking System) analysis.

Inputs:
Company Name: ${formData.companyName}
Experience Level: ${formData.applyingAs}  (Fresher / Experienced)
Job Description: ${cleanedJobDescription}
Current Resume: ${cleanedResume} (If empty, assume no resume exists and create a draft)
Preferred Tone: ${formData.coverLetterTone}

Output (format clearly in sections):

1. Tailored Cover Letter  
Write a professional cover letter addressed to ${formData.companyName}.  
Use the specified tone: ${formData.coverLetterTone}.  
Highlight relevant skills and experiences based on the job description.  

2. Updated Resume Content  
Suggest optimized resume summary, bullet points, and skills tailored to ${formData.jobDescription}.  
Ensure the content is concise, achievement-focused, and ATS-friendly.  

3. Keyword Match Analysis  
Extract the most important keywords from the job description.  
Check if they exist in the provided resume (if given).  
List missing keywords that should be added.  

4. ATS Score Estimate (0–100)  
Provide a rough ATS match score for the current resume against the job description.  
Explain the reasoning briefly (e.g., missing keywords, formatting issues, irrelevant content).  

Ensure the response is structured, clear, and easy to display in a React app. 
        `;
        const url = `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/generate`;
const options = {
  method: 'POST',
  headers: {
    'content-type': 'application/json'
  },
  body: JSON.stringify({ prompt })
};

// Retry function with exponential backoff
const makeRequestWithRetry = async (url, options, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      const data = await response.json();

      // If successful, return the result
      if (response.ok && data.response) {
        return { success: true, data: data.response };
      }

      // Check for rate limiting or overload errors
      if (response.status === 429 || (data.error && data.error.includes('overloaded'))) {
        if (attempt < maxRetries) {
          const delayMs = Math.pow(2, attempt) * 1000 + Math.random() * 1000; // Exponential backoff with jitter
          console.log(`API overloaded, retrying in ${delayMs/1000}s... (Attempt ${attempt}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delayMs));
          continue;
        }
      }

      // Other API errors
      return {
        success: false,
        error: data.error ? `API Error: ${data.error}` : `HTTP Error: ${response.status} - ${response.statusText}`,
        data: data
      };

    } catch (networkError) {
      if (attempt < maxRetries) {
        const delayMs = Math.pow(2, attempt) * 1000;
        console.log(`Network error, retrying in ${delayMs/1000}s... (Attempt ${attempt}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        continue;
      }
      throw networkError;
    }
  }

  return {
    success: false,
    error: "Maximum retry attempts reached. The API service appears to be temporarily unavailable.",
    data: null
  };
};

try {
  const result = await makeRequestWithRetry(url, options, 3);
  
  if (result.success) {
    console.log("Generated Gemini Response:", result.data);
    setGeminiResponse(result.data);
    
    // Scroll to response section after a short delay to ensure DOM is updated
    setTimeout(() => {
      const responseElement = document.getElementById('gemini-response-section');
      if (responseElement) {
        // Get the element's position and add some offset for better viewing
        const elementTop = responseElement.getBoundingClientRect().top + window.pageYOffset;
        const offsetTop = elementTop - 20; // 20px offset from top for better spacing
        
        window.scrollTo({
          top: offsetTop,
          behavior: 'smooth'
        });
      }
    }, 200);
  } else {
    console.error("API Error after retries:", result.error);
    setGeminiResponse(`❌ **API Service Temporarily Unavailable**

${result.error}

**What's happening:**
• The Gemini AI service is currently experiencing high demand
• Your request has been automatically retried 3 times
• This is a temporary service limitation, not an issue with your input

**Recommended Actions:**
1. **Wait 2-3 minutes** and try again (most effective)
2. **Check API status** at [Google AI Studio](https://aistudio.google.com)
3. **Reduce text length** if your resume/job description is very long
4. **Try during off-peak hours** (early morning/late evening)

**Rate Limit Info:**
• Free tier: 15 requests per minute
• If you need higher limits, consider upgrading to a paid plan

**Error Details:**
\`\`\`
${result.data ? JSON.stringify(result.data, null, 2) : 'No additional details available'}
\`\`\``);
  }
} catch (error) {
  console.error("Network or Processing Error:", error);
  setGeminiResponse(`❌ **Connection Error**

Failed to connect to the AI service: ${error.message}

**Possible Solutions:**
1. Check your internet connection
2. Disable any ad blockers or VPN
3. Try refreshing the page
4. Contact support if the issue persists`);
} finally {
  setIsLoading(false); // Stop loading
}   }
    return(
        <>
        <div className="min-vh-100" style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Background decorations */}
          <div style={{
            position: 'absolute',
            top: '-50px',
            right: '-50px',
            width: '200px',
            height: '200px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '50%',
            animation: 'float 6s ease-in-out infinite'
          }}></div>
          <div style={{
            position: 'absolute',
            bottom: '-100px',
            left: '-100px',
            width: '300px',
            height: '300px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '50%',
            animation: 'float 8s ease-in-out infinite reverse'
          }}></div>
          
          <div className="container py-5">
            <div className="row justify-content-center">
              <div className="col-lg-11 col-xl-10">
                {/* Hero Section */}
                <div className="text-center mb-5" style={{
                  animation: 'fadeInUp 1s ease-out'
                }}>
                  <div className="mb-4">
                    <div className="d-inline-block p-3 rounded-circle mb-3" style={{
                      background: 'rgba(255,255,255,0.2)',
                      backdropFilter: 'blur(10px)'
                    }}>
                      <i className="fas fa-file-alt" style={{fontSize: '3rem', color: 'white'}}></i>
                    </div>
                  </div>
                  <h1 className="display-3 fw-bold text-white mb-3" style={{
                    textShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    letterSpacing: '-1px'
                  }}>Resume Builder Pro</h1>
                  <p className="lead text-white mb-5" style={{
                    fontSize: '1.3rem',
                    opacity: '0.9',
                    maxWidth: '600px',
                    margin: '0 auto'
                  }}>
                    Transform your career with AI-powered resume optimization and personalized cover letters
                  </p>
                </div>
                
                {/* Main Form Card */}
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
                  
                  <div className="card-body p-5" style={{position: 'relative'}}>
                    {/* Progress indicator */}
                    <div className="progress mb-4" style={{height: '6px', borderRadius: '3px'}}>
                      <div className="progress-bar" style={{
                        background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                        width: '100%',
                        borderRadius: '3px'
                      }}></div>
                    </div>
                    
       <form onSubmit={handleGeneratedData}>
  <div className="row">
    <div className="col-md-6 mb-4">
      <div className="form-floating">
        <input type="text" className="form-control form-control-lg" id="companyName" 
        value={formData.companyName} onChange={(e) => {
          setFormData({...formData, companyName: e.target.value});
          if (validationErrors.companyName) {
            setValidationErrors({...validationErrors, companyName: ''});
          }
        }}
        style={{
          borderRadius: '15px',
          border: validationErrors.companyName ? '2px solid #dc3545' : '2px solid #e9ecef',
          padding: '20px 16px 8px',
          fontSize: '1rem',
          transition: 'all 0.3s ease',
          background: 'rgba(255,255,255,0.8)'
        }}
        placeholder="Enter company name"/>
        <label htmlFor="companyName" className="fw-semibold" style={{color: '#667eea'}}>
          Company Name
        </label>
      </div>
      {validationErrors.companyName && (
        <div className="text-danger mt-2" style={{fontSize: '0.875rem'}}>
          <i className="fas fa-exclamation-circle me-1"></i>
          {validationErrors.companyName}
        </div>
      )}
      <div className="form-text mt-2" style={{color: '#6c757d'}}>
        The company you're applying to
      </div>
    </div>
    
    <div className="col-md-6 mb-4">
      <div className="form-floating">
        <select className="form-select form-select-lg" id="applyingAs"
        value={formData.applyingAs} onChange={(e) => setFormData({...formData, applyingAs: e.target.value})}
        style={{
          borderRadius: '15px',
          border: '2px solid #e9ecef',
          padding: '20px 16px 8px',
          fontSize: '1rem',
          transition: 'all 0.3s ease',
          background: 'rgba(255,255,255,0.8)'
        }}>
          <option value="Fresher">Fresher</option>
          <option value="Experienced">Experienced</option>
        </select>
        <label htmlFor="applyingAs" className="fw-semibold" style={{color: '#667eea'}}>
          Experience Level
        </label>
      </div>
    </div>
  </div>

  <div className="mb-4">
    <div className="form-floating">
      <select className="form-select form-select-lg" id="coverLetterTone"
      value={formData.coverLetterTone} onChange={(e)=>setFormData({...formData, coverLetterTone: e.target.value})}
      style={{
        borderRadius: '15px',
        border: '2px solid #e9ecef',
        padding: '20px 16px 8px',
        fontSize: '1rem',
        transition: 'all 0.3s ease',
        background: 'rgba(255,255,255,0.8)'
      }}>
        <option value="Formal">Formal</option>
        <option value="Informal">Informal</option>
        <option value="Casual">Casual</option>
      </select>
      <label htmlFor="coverLetterTone" className="fw-semibold" style={{color: '#667eea'}}>
        Cover Letter Tone
      </label>
    </div>
  </div>

  <div className="row">
    <div className="col-lg-6 mb-4">
      <label className='form-label fw-semibold mb-3' htmlFor="jobDescription" style={{
        color: '#667eea',
        fontSize: '1.1rem',
        display: 'block'
      }}>
        Job Description
      </label>
      <textarea className="form-control" id="jobDescription" name='jobDescription' rows="8" 
      value={formData.jobDescription} onChange={(e) => {
        setFormData({...formData, jobDescription: e.target.value});
        if (validationErrors.jobDescription) {
          setValidationErrors({...validationErrors, jobDescription: ''});
        }
      }}
      style={{
        borderRadius: '15px',
        border: validationErrors.jobDescription ? '2px solid #dc3545' : '2px solid #e9ecef',
        padding: '16px',
        fontSize: '1rem',
        lineHeight: '1.6',
        resize: 'vertical',
        minHeight: '180px',
        maxHeight: '300px',
        transition: 'all 0.3s ease',
        background: 'rgba(255,255,255,0.8)',
        overflow: 'auto',
        wordWrap: 'break-word',
        whiteSpace: 'pre-wrap'
      }}
      placeholder="Paste the job description here..."></textarea>
      {validationErrors.jobDescription && (
        <div className="text-danger mt-2" style={{fontSize: '0.875rem'}}>
          <i className="fas fa-exclamation-circle me-1"></i>
          {validationErrors.jobDescription}
        </div>
      )}
      <div className="form-text mt-3" style={{color: '#6c757d', fontSize: '0.9rem'}}>
        Copy and paste the complete job posting
        <br />
        <small style={{color: '#667eea'}}>
          Text will be automatically cleaned and formatted
        </small>
      </div>
    </div>
    
    <div className="col-lg-6 mb-4">
      <label className='form-label fw-semibold mb-3' htmlFor="currentResume" style={{
        color: '#667eea',
        fontSize: '1.1rem',
        display: 'block'
      }}>
        Current Resume
      </label>
      <textarea className="form-control" id="currentResume" name='currentResume' rows="8" 
      value={formData.currentResume} onChange={(e) => {
        setFormData({...formData, currentResume: e.target.value});
        if (validationErrors.currentResume) {
          setValidationErrors({...validationErrors, currentResume: ''});
        }
      }}
      style={{
        borderRadius: '15px',
        border: validationErrors.currentResume ? '2px solid #dc3545' : '2px solid #e9ecef',
        padding: '16px',
        fontSize: '1rem',
        lineHeight: '1.6',
        resize: 'vertical',
        minHeight: '180px',
        maxHeight: '300px',
        transition: 'all 0.3s ease',
        background: 'rgba(255,255,255,0.8)',
        overflow: 'auto',
        wordWrap: 'break-word',
        whiteSpace: 'pre-wrap'
      }}
      placeholder="Paste your current resume content here..."></textarea>
      {validationErrors.currentResume && (
        <div className="text-danger mt-2" style={{fontSize: '0.875rem'}}>
          <i className="fas fa-exclamation-circle me-1"></i>
          {validationErrors.currentResume}
        </div>
      )}
      <div className="form-text mt-3" style={{color: '#6c757d', fontSize: '0.9rem'}}>
        Your existing resume content for optimization
        <br />
        <small style={{color: '#667eea'}}>
          Auto-cleans: line numbers, special characters, excessive spaces
        </small>
      </div>
    </div>
  </div>
  
  <div className="text-center mt-5">
    <button type="submit" disabled={isLoading} className="btn btn-lg position-relative overflow-hidden" style={{
      background: isLoading ? 'linear-gradient(135deg, #6c757d 0%, #495057 100%)' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      border: 'none',
      borderRadius: '50px',
      fontSize: 'clamp(1rem, 2.5vw, 1.2rem)',
      fontWeight: '700',
      color: 'white',
      boxShadow: '0 8px 25px rgba(102, 126, 234, 0.4)',
      transition: 'all 0.3s ease',
      minWidth: 'clamp(220px, 50vw, 280px)',
      padding: 'clamp(12px, 3vw, 20px) clamp(20px, 5vw, 40px)',
      textTransform: 'uppercase',
      letterSpacing: '1px',
      opacity: isLoading ? 0.7 : 1,
      cursor: isLoading ? 'not-allowed' : 'pointer'
    }}
    onMouseEnter={(e) => {
      if (!isLoading) {
        e.target.style.transform = 'translateY(-2px)';
        e.target.style.boxShadow = '0 12px 35px rgba(145, 182, 253, 0.5)';
      }
    }}
    onMouseLeave={(e) => {
      if (!isLoading) {
        e.target.style.transform = 'translateY(0)';
        e.target.style.boxShadow = '0 8px 25px rgba(102, 126, 234, 0.4)';
      }
    }}>
      <span className="position-relative z-index-2">
        {isLoading ? (
          <>
            <i className="fas fa-spinner fa-spin me-3"></i>
            Generating AI Resume...
          </>
        ) : (
          <>
            <i className="fas fa-magic me-3"></i>
            Generate AI Resume
            <i className="fas fa-arrow-right ms-3"></i>
          </>
        )}
      </span>
    </button>
    
    <div className="mt-4">
      <small className="text-muted d-flex align-items-center justify-content-center">
        <i className="fas fa-shield-alt me-2 text-success"></i>
        Secure & Private • 
        <i className="fas fa-clock ms-2 me-2 text-info"></i>
        Results in 30 seconds
      </small>
    </div>
  </div>
</form>
                  </div>
                </div>

                {/* Feature Cards */}
                <div className="row mb-5">
                  <div className="col-md-4 mb-4">
                    <div className="card h-100 border-0" style={{
                      borderRadius: '25px',
                      background: 'rgba(255, 255, 255, 0.95)',
                      backdropFilter: 'blur(25px)',
                      transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                      border: '2px solid rgba(255, 255, 255, 0.4)',
                      boxShadow: '0 10px 30px rgba(102, 126, 234, 0.15), 0 4px 8px rgba(0, 0, 0, 0.05)',
                      overflow: 'hidden',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.01)';
                      e.currentTarget.style.boxShadow = '0 25px 50px rgba(102, 126, 234, 0.25), 0 8px 16px rgba(0, 0, 0, 0.1)';
                      e.currentTarget.style.border = '2px solid rgba(102, 126, 234, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = '0 10px 30px rgba(102, 126, 234, 0.15), 0 4px 8px rgba(0, 0, 0, 0.05)';
                      e.currentTarget.style.border = '2px solid rgba(255, 255, 255, 0.4)';
                    }}>
                      <div className="card-body text-center p-5">
                        <div className="mb-4" style={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          width: '90px',
                          height: '90px',
                          borderRadius: '22px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto',
                          boxShadow: '0 15px 35px rgba(102, 126, 234, 0.3), inset 0 2px 4px rgba(255, 255, 255, 0.2)',
                          border: '3px solid rgba(255, 255, 255, 0.4)',
                          position: 'relative',
                          overflow: 'hidden'
                        }}>
                          <i className="fas fa-magic" style={{fontSize: '2rem', color: 'white', textShadow: '0 3px 6px rgba(0,0,0,0.4)', fontWeight: '900'}}></i>
                        </div>
                        <h5 className="fw-bold mb-3" style={{color: '#667eea'}}>AI-Powered</h5>
                        <p className="text-muted mb-0" style={{lineHeight: '1.6'}}>Advanced AI analyzes job descriptions and optimizes your resume for maximum impact</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="col-md-4 mb-4">
                    <div className="card h-100 border-0" style={{
                      borderRadius: '25px',
                      background: 'rgba(255, 255, 255, 0.95)',
                      backdropFilter: 'blur(25px)',
                      transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                      border: '2px solid rgba(255, 255, 255, 0.4)',
                      boxShadow: '0 10px 30px rgba(118, 75, 162, 0.15), 0 4px 8px rgba(0, 0, 0, 0.05)',
                      overflow: 'hidden',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.01)';
                      e.currentTarget.style.boxShadow = '0 25px 50px rgba(118, 75, 162, 0.25), 0 8px 16px rgba(0, 0, 0, 0.1)';
                      e.currentTarget.style.border = '2px solid rgba(118, 75, 162, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = '0 10px 30px rgba(118, 75, 162, 0.15), 0 4px 8px rgba(0, 0, 0, 0.05)';
                      e.currentTarget.style.border = '2px solid rgba(255, 255, 255, 0.4)';
                    }}>
                      <div className="card-body text-center p-5">
                        <div className="mb-4" style={{
                          background: 'linear-gradient(135deg, #764ba2 0%, #f093fb 100%)',
                          width: '90px',
                          height: '90px',
                          borderRadius: '22px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto',
                          boxShadow: '0 15px 35px rgba(118, 75, 162, 0.3), inset 0 2px 4px rgba(255, 255, 255, 0.2)',
                          border: '3px solid rgba(255, 255, 255, 0.4)',
                          position: 'relative',
                          overflow: 'hidden'
                        }}>
                          <i className="fas fa-search-plus" style={{fontSize: '2rem', color: 'white', textShadow: '0 3px 6px rgba(0,0,0,0.4)', fontWeight: '900'}}></i>
                        </div>
                        <h5 className="fw-bold mb-3" style={{color: '#764ba2'}}>ATS Optimized</h5>
                        <p className="text-muted mb-0" style={{lineHeight: '1.6'}}>Ensure your resume passes Applicant Tracking Systems with keyword optimization</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="col-md-4 mb-4">
                    <div className="card h-100 border-0" style={{
                      borderRadius: '25px',
                      background: 'rgba(255, 255, 255, 0.95)',
                      backdropFilter: 'blur(25px)',
                      transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                      border: '2px solid rgba(255, 255, 255, 0.4)',
                      boxShadow: '0 10px 30px rgba(240, 147, 251, 0.15), 0 4px 8px rgba(0, 0, 0, 0.05)',
                      overflow: 'hidden',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-8px) scale(1.01)';
                      e.currentTarget.style.boxShadow = '0 25px 50px rgba(240, 147, 251, 0.25), 0 8px 16px rgba(0, 0, 0, 0.1)';
                      e.currentTarget.style.border = '2px solid rgba(240, 147, 251, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = '0 10px 30px rgba(240, 147, 251, 0.15), 0 4px 8px rgba(0, 0, 0, 0.05)';
                      e.currentTarget.style.border = '2px solid rgba(255, 255, 255, 0.4)';
                    }}>
                      <div className="card-body text-center p-5">
                        <div className="mb-4" style={{
                          background: 'linear-gradient(135deg, #f093fb 0%, #667eea 100%)',
                          width: '90px',
                          height: '90px',
                          borderRadius: '22px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto',
                          boxShadow: '0 15px 35px rgba(240, 147, 251, 0.3), inset 0 2px 4px rgba(255, 255, 255, 0.2)',
                          border: '3px solid rgba(255, 255, 255, 0.4)',
                          position: 'relative',
                          overflow: 'hidden'
                        }}>
                          <i className="fas fa-pen-fancy" style={{fontSize: '2rem', color: 'white', textShadow: '0 3px 6px rgba(0,0,0,0.4)', fontWeight: '900'}}></i>
                        </div>
                        <h5 className="fw-bold mb-3" style={{color: '#f093fb'}}>Cover Letters</h5>
                        <p className="text-muted mb-0" style={{lineHeight: '1.6'}}>Generate personalized cover letters that complement your optimized resume</p>
                      </div>
                    </div>
                  </div>
                </div>

{isLoading && (
  <div className="mt-5" id="loading-section">
    <div className="card shadow-lg border-0" style={{
      borderRadius: '20px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      overflow: 'hidden'
    }}>
      {/* Header with pulsing animation */}
      <div className="card-header border-0 text-center py-4" style={{
        background: 'rgba(255,255,255,0.1)',
        backdropFilter: 'blur(10px)'
      }}>
        <div className="text-center mb-3">
          <div className="text-white">
            <h4 className="mb-1 fw-bold">🚀 AI Magic in Progress</h4>
            <p className="mb-0 opacity-90">Your career transformation is being crafted...</p>
          </div>
        </div>
      </div>

      <div className="card-body p-4">
        {/* Animated Progress Bar */}
        <div className="mb-4">
          <div className="d-flex justify-content-between text-white mb-2">
            <small className="fw-semibold">Processing...</small>
            <small className="opacity-75">This may take 15-30 seconds</small>
          </div>
          <div style={{
            height: '6px',
            background: 'rgba(255,255,255,0.2)',
            borderRadius: '3px',
            overflow: 'hidden'
          }}>
            <div style={{
              height: '100%',
              background: 'linear-gradient(90deg, #fff, #f093fb)',
              borderRadius: '3px',
              width: '0%',
              animation: 'progressBar 25s linear infinite'
            }}></div>
          </div>
        </div>

        {/* Dynamic Status Messages */}
        <div className="text-center">
          <div className="text-white mb-3">
            <h5 className="mb-2 fw-semibold" style={{
              animation: 'fadeInOut 3s infinite'
            }}>
              <i className="fas fa-cog fa-spin me-2"></i>
              Creating your professional advantage...
            </h5>
            <div className="small opacity-90" style={{
              animation: 'fadeInOut 4s infinite 1s'
            }}>
              ✨ Tailoring content to match job requirements<br/>
              📊 Calculating ATS compatibility score<br/>
              🎯 Optimizing keywords for maximum impact
            </div>
          </div>

        </div>
      </div>
    </div>

    {/* Add CSS animations */}
    <style jsx>{`
      @keyframes pulse {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.1); opacity: 0.7; }
      }
      
      @keyframes bounce {
        0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
        40% { transform: translateY(-8px); }
        60% { transform: translateY(-4px); }
      }
      
      @keyframes progressBar {
        0% { width: 0%; }
        100% { width: 100%; }
      }
      
      @keyframes fadeInOut {
        0%, 100% { opacity: 0.7; }
        50% { opacity: 1; }
      }
    `}</style>
  </div>
)}

{geminiResponse && (
  <div className="mt-5" id="gemini-response-section">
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
          }}>Gemini AI</span> • Generated for {formData.companyName || 'Your Target Company'}
        </small>
      </div>
      
      <div className="card-body p-4">
        <div className="formatted-response">
          {geminiResponse.split(/(?=\d+\.\s)/).map((section, index) => {
            if (!section.trim()) return null;
            
            return (
              <div key={index} className="mb-4">
                <div className="section-content">
                  {section.split('\n').map((line, lineIndex) => {
                    if (line.match(/^\d+\.\s/)) {
                      return (
                        <div key={lineIndex} className="mb-4">
                          <h3 className="fw-bold mb-3 d-flex align-items-center" style={{
                            color: '#667eea',
                            fontSize: '1.3rem',
                            borderBottom: '2px solid #e9ecef',
                            paddingBottom: '10px'
                          }}>
                            <span className="me-3" style={{
                              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                              color: 'white',
                              borderRadius: '50%',
                              width: '28px',
                              height: '28px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.9rem',
                              fontWeight: 'bold'
                            }}>
                              {line.match(/^\d+/)[0]}
                            </span>
                            {line.replace(/^\d+\.\s/, '')}
                          </h3>
                        </div>
                      );
                    }
                    
                    if (line.trim()) {
                      // Check if it's a subheading (contains colons, asterisks, or starts with capital letters)
                      if (line.includes(':') || line.includes('**') || line.match(/^[A-Z]/)) {
                        
                        // Determine color based on specific text content
                        let textColor = '#495057'; // Default color
                        
                        // Apply specific colors to targeted text
                        if (line.includes('Subject: Application for Software Development Role')) {
                          textColor = '#667eea'; // Purple
                        }
                        else if (line.includes('Optimized') && !line.includes('Original')) {
                          textColor = '#667eea'; // Purple
                        }
                        else if (line.includes('Original')) {
                          textColor = '#6c757d'; // Default grey
                        }
                        else if (line.includes('Revised')) {
                          textColor = '#667eea'; // Purple
                        }
                        else if (line.includes('Important Keywords') || 
                                line.includes('Keywords Present') || 
                                line.includes('Missing Keywords')) {
                          textColor = '#667eea'; // Purple
                        }
                        else if (line.includes('Estimated ATS Score') || 
                                line.includes('Positive')) {
                          textColor = '#667eea'; // Purple
                        }
                        else if (line.toLowerCase().includes('grey') || line.toLowerCase().includes('gray')) {
                          textColor = '#6c757d'; // Default grey
                        }
                        
                        return (
                          <h5 key={lineIndex} className="fw-semibold mt-3 mb-2" style={{
                            color: textColor,
                            fontSize: '1.05rem'
                          }}>
                            <i className="fas fa-chevron-right me-2" style={{fontSize: '0.7rem'}}></i>
                            {line.replace(/\*\*/g, '')}
                          </h5>
                        );
                      }
                      
                      return (
                        <p key={lineIndex} className="mb-2" style={{
                          lineHeight: '1.6',
                          color: '#495057',
                          fontSize: '0.95rem',
                          paddingLeft: '1.5rem'
                        }}>
                          {line}
                        </p>
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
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
)}
              </div>
            </div>
          </div>
        </div>
        </>
    );
}

export default Home;