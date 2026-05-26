import { useState } from 'react';

// Custom hook for form validation
export const useFormValidation = (formData) => {
  const [validationErrors, setValidationErrors] = useState({});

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

  const clearError = (fieldName) => {
    if (validationErrors[fieldName]) {
      setValidationErrors({...validationErrors, [fieldName]: ''});
    }
  };

  return {
    validationErrors,
    validateForm,
    clearError,
    setValidationErrors
  };
};