// Text cleaning utility functions

export const cleanResumeText = (text) => {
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

export const getTextColor = (line) => {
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
  
  return textColor;
};