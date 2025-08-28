import { showFlag } from '@forge/bridge';

// Simple flag utilities - just convenient wrapper functions
let flagCounter = 0;

const generateFlagId = () => `flag-${Date.now()}-${++flagCounter}`;

/**
 * Shows a success flag indicating operation completed successfully
 */
export const showSuccess = (message: string, title?: string) => {
  return showFlag({
    id: generateFlagId(),
    title: title || 'Success',
    description: message,
    type: 'success',
    appearance: 'success',
    isAutoDismiss: true,
  });
};

/**
 * Shows an error flag indicating operation failed
 */
export const showError = (message: string, title?: string) => {
  return showFlag({
    id: generateFlagId(),
    title: title || 'Error',
    description: message,
    type: 'error',
    appearance: 'error',
    isAutoDismiss: false,
  });
};

/**
 * Shows an info flag for general information
 */
export const showInfo = (message: string, title?: string) => {
  return showFlag({
    id: generateFlagId(),
    title: title || 'Information',
    description: message,
    type: 'info',
    appearance: 'info',
    isAutoDismiss: true,
  });
};

/**
 * Shows a warning flag for warnings
 */
export const showWarning = (message: string, title?: string) => {
  return showFlag({
    id: generateFlagId(),
    title: title || 'Warning',
    description: message,
    type: 'warning',
    appearance: 'warning',
    isAutoDismiss: false,
  });
};

/**
 * Shows a flag for Jira operations specifically
 */
export const showJiraOperation = (isSuccess: boolean, operation: string, details?: string) => {
  const operationMessages = {
    'move-issue': {
      success: 'Issue moved successfully',
      error: 'Failed to move issue'
    },
    'update-epic': {
      success: 'Epic updated successfully',
      error: 'Failed to update epic'
    },
    'load-data': {
      success: 'Data loaded successfully',
      error: 'Failed to load data'
    },
    'create-issue': {
      success: 'Issue created successfully',
      error: 'Failed to create issue'
    },
    'delete-issue': {
      success: 'Issue deleted successfully',
      error: 'Failed to delete issue'
    }
  };

  const message = operationMessages[operation as keyof typeof operationMessages];
  const displayMessage = isSuccess 
    ? (details || message?.success || `${operation} completed successfully`)
    : (details || message?.error || `${operation} failed`);

  return isSuccess 
    ? showSuccess(displayMessage)
    : showError(displayMessage);
};

/**
 * Shows a flag with retry action for failed operations
 */
export const showErrorWithRetry = (
  message: string, 
  onRetry: () => void, 
  title?: string,
  retryText: string = 'Retry'
) => {
  return showFlag({
    id: generateFlagId(),
    title: title || 'Error',
    description: message,
    type: 'error',
    appearance: 'error',
    isAutoDismiss: false,
    actions: [
      {
        text: retryText,
        onClick: onRetry
      }
    ]
  });
};

/**
 * Shows a loading flag that can be manually closed
 */
export const showLoading = (message: string = 'Loading...', title?: string) => {
  return showFlag({
    id: generateFlagId(),
    title: title || 'Loading',
    description: message,
    type: 'info',
    appearance: 'info',
    isAutoDismiss: false
  });
};

// Backward compatibility - export as object if needed
export const flagService = {
  showSuccess,
  showError,
  showInfo,
  showWarning,
  showJiraOperation,
  showErrorWithRetry,
  showLoading
};

export default flagService;
