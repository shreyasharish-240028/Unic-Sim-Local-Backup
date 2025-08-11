

// Clears all localStorage data related to the application
 
export const clearAllLocalStorage = () => {
  if (typeof window === 'undefined') return;

  localStorage.removeItem('experiment-current-round');
  localStorage.removeItem('experiment-current-stage');
  

  localStorage.removeItem('crt_userAnswers');
  localStorage.removeItem('crt_currentQuestion');
  localStorage.removeItem('crt_correctCount');
  

  localStorage.removeItem('oct_current_index');
  localStorage.removeItem('oct_index');
  localStorage.removeItem('oct_lower');
  localStorage.removeItem('oct_upper');
  localStorage.removeItem('oct_resultSummary');

  localStorage.removeItem('sandbox-current-round');
  localStorage.removeItem('sandbox-current-stage');
  
  console.log('All localStorage data cleared for new user session');
};

/**
 * Clears only experiment-related localStorage data
 */
export const clearExperimentLocalStorage = () => {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('experiment-current-round');
  localStorage.removeItem('experiment-current-stage');
  
  console.log('Experiment localStorage data cleared');
};

/**
 * Clears only sandbox-related localStorage data
 */
export const clearSandboxLocalStorage = () => {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('sandbox-current-round');
  localStorage.removeItem('sandbox-current-stage');
  
  console.log('Sandbox localStorage data cleared');
};

/**
 * Clears only quiz-related localStorage data (CRT, OCT)
 */
export const clearQuizLocalStorage = () => {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('crt_userAnswers');
  localStorage.removeItem('crt_currentQuestion');
  localStorage.removeItem('crt_correctCount');
  localStorage.removeItem('oct_current_index');
  localStorage.removeItem('oct_index');
  localStorage.removeItem('oct_lower');
  localStorage.removeItem('oct_upper');
  localStorage.removeItem('oct_resultSummary');
  
  console.log('Quiz localStorage data cleared');
}; 