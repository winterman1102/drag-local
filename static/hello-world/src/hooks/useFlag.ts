import { useCallback } from 'react';
import { flagService } from '../services/flagService';

/**
 * Custom hook for showing flags in components
 * Provides convenient methods for common flag operations
 */
export const useFlag = () => {
  const showSuccess = useCallback((message: string, title?: string) => {
    return flagService.showSuccess(message, title);
  }, []);

  const showError = useCallback((message: string, title?: string) => {
    return flagService.showError(message, title);
  }, []);

  const showInfo = useCallback((message: string, title?: string) => {
    return flagService.showInfo(message, title);
  }, []);

  const showWarning = useCallback((message: string, title?: string) => {
    return flagService.showWarning(message, title);
  }, []);

  const showApiResult = useCallback((isSuccess: boolean, operation: string, details?: string) => {
    return flagService.showJiraOperation(isSuccess, operation, details);
  }, []);

  const showJiraOperation = useCallback((isSuccess: boolean, operation: string, details?: string) => {
    return flagService.showJiraOperation(isSuccess, operation, details);
  }, []);

  const showErrorWithRetry = useCallback((
    message: string, 
    onRetry: () => void, 
    title?: string,
    retryText?: string
  ) => {
    return flagService.showErrorWithRetry(message, onRetry, title, retryText);
  }, []);

  const showLoading = useCallback((message?: string, title?: string) => {
    return flagService.showLoading(message, title);
  }, []);

  return {
    showSuccess,
    showError,
    showInfo,
    showWarning,
    showApiResult,
    showJiraOperation,
    showErrorWithRetry,
    showLoading
  };
};

export default useFlag;
