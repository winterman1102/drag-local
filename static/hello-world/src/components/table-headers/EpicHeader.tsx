import React from 'react';

interface EpicHeaderProps {
  title?: string;
  style?: React.CSSProperties;
  selectedProject?: { name: string };
  selectedBoard?: { name: string };
}

const EpicHeader: React.FC<EpicHeaderProps> = ({ 
  title = 'Epics',
  style = {},
  selectedProject,
  selectedBoard
}) => {
  const defaultStyle: React.CSSProperties = {
    backgroundColor: '#f5f5f5',
    padding: '8px 16px',
    margin: '0 0 10px',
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
      {selectedProject && selectedBoard ? (
        <span>
          <strong>{selectedProject.name}</strong> - <strong>{selectedBoard.name}</strong>
        </span>
      ) : (
        title
      )}
    </div>
  );
};

export default EpicHeader;
