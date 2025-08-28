import React from 'react';
import { Button, ButtonGroup } from '@progress/kendo-react-buttons';
import { useFlag } from '../hooks/useFlag';

/**
 * Example component demonstrating flag service usage
 * This shows how to integrate flags in other components
 */
export const FlagDemo: React.FC = () => {
  const {
    showSuccess,
    showError,
    showInfo,
    showWarning,
    showJiraOperation,
    showErrorWithRetry
  } = useFlag();

  const handleSuccessDemo = () => {
    showSuccess('This is a success message!', 'Operation Completed');
  };

  const handleErrorDemo = () => {
    showError('This is an error message!', 'Operation Failed');
  };

  const handleInfoDemo = () => {
    showInfo('This is an informational message!', 'Information');
  };

  const handleWarningDemo = () => {
    showWarning('This is a warning message!', 'Warning');
  };

  const handleJiraSuccessDemo = () => {
    showJiraOperation(true, 'move-issue', 'Issue moved successfully between epics');
  };

  const handleJiraErrorDemo = () => {
    showJiraOperation(false, 'update-epic', 'Failed to update epic assignment');
  };

  const handleRetryDemo = () => {
    showErrorWithRetry(
      'Failed to connect to Jira API. Please check your connection.',
      () => {
        console.log('Retry action clicked');
        showInfo('Retrying operation...', 'Retry');
      },
      'Connection Error',
      'Try Again'
    );
  };

  return (
    <div style={{ padding: '20px' }}>
      <h3>Flag Service Demo</h3>
      <ButtonGroup>
        <Button onClick={handleSuccessDemo} themeColor="success">
          Success Flag
        </Button>
        <Button onClick={handleErrorDemo} themeColor="error">
          Error Flag
        </Button>
        <Button onClick={handleInfoDemo} themeColor="info">
          Info Flag
        </Button>
        <Button onClick={handleWarningDemo} themeColor="warning">
          Warning Flag
        </Button>
      </ButtonGroup>
      
      <div style={{ marginTop: '10px' }}>
        <h4>Jira Operation Flags</h4>
        <ButtonGroup>
          <Button onClick={handleJiraSuccessDemo} themeColor="success">
            Jira Success
          </Button>
          <Button onClick={handleJiraErrorDemo} themeColor="error">
            Jira Error
          </Button>
          <Button onClick={handleRetryDemo} themeColor="warning">
            Error with Retry
          </Button>
        </ButtonGroup>
      </div>
    </div>
  );
};
