import React from 'react';
import { Loader } from '@progress/kendo-react-indicators';

interface BoardDataLoaderProps {
  isLoading: boolean;
  message?: string;
}

export const BoardDataLoader: React.FC<BoardDataLoaderProps> = ({ 
  isLoading, 
  message = "Loading board data..." 
}) => {
  if (!isLoading) {
    return null;
  }

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      padding: '60px 20px',
      backgroundColor: '#f8f9fa',
      borderRadius: '8px',
      margin: '20px 0'
    }}>
      <div style={{ textAlign: 'center' }}>
        <Loader 
          size="large"
        />
        <div style={{ 
          marginTop: '16px', 
          fontSize: '16px', 
          color: '#666',
          fontWeight: 500
        }}>
          {message}
        </div>
      </div>
    </div>
  );
};
