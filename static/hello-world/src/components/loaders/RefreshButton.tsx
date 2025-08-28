import React from 'react';
import { Loader } from '@progress/kendo-react-indicators';

interface RefreshButtonProps {
  onClick: () => void;
  isLoading: boolean;
  disabled?: boolean;
}

export const RefreshButton: React.FC<RefreshButtonProps> = ({ 
  onClick, 
  isLoading, 
  disabled = false 
}) => {
  return (
    <button
      style={{
        marginLeft: '4px',
        padding: '4px 10px',
        borderRadius: '4px',
        border: '1px solid #ccc',
        background: disabled || isLoading ? '#e0e0e0' : '#f5f5f5',
        cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
        fontSize: '13px',
        fontWeight: 500,
        opacity: disabled || isLoading ? 0.6 : 1,
        display: 'flex',
        alignItems: 'center',
        gap: '6px'
      }}
      title={isLoading ? "Loading..." : "Refresh board data"}
      onClick={onClick}
      disabled={disabled || isLoading}
    >
      {isLoading ? (
        <>
          <Loader size="small" />
          <span>Loading...</span>
        </>
      ) : (
        <>
          <span>&#x21bb;</span>
          <span>Refresh</span>
        </>
      )}
    </button>
  );
};
