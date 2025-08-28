import React from 'react';

interface SprintHeaderProps {
  sprintName: string;
  style?: React.CSSProperties;
}

const SprintHeader: React.FC<SprintHeaderProps> = ({ 
  sprintName,
  style = {}
}) => {
  const defaultStyle: React.CSSProperties = {
    backgroundColor: '#f5f5f5',
    padding: '8px 16px',
    margin: '20px 0 10px',
    borderRadius: '4px',
    color: '#666',
    fontSize: '14px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    ...style
  };

  return (
    <div style={defaultStyle}>
      {sprintName}
    </div>
  );
};

export default SprintHeader;
