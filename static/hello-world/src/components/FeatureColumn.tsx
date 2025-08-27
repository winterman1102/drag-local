import React, { useState } from 'react';
import type { Story, Feature } from '../types/agile';
import WorkItemCard from './WorkItemCard';
import './FeatureColumn.css';

interface FeatureColumnProps {
  feature: Feature;
  stories: Story[];
  sprintId: string;
  onStoryDrop?: (storyId: string, sprintId: string, featureId: string, insertIndex: number) => void;
  onStoryClick?: (story: Story) => void;
}

const FeatureColumn: React.FC<FeatureColumnProps> = ({
  feature,
  stories,
  sprintId,
  onStoryDrop,
  onStoryClick
}) => {
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent, index?: number) => {
    e.preventDefault();
    setIsDragOver(true);
    if (index !== undefined) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only hide drag over if we're actually leaving the column
    const rect = e.currentTarget.getBoundingClientRect();
    const isLeavingColumn = 
      e.clientX < rect.left || 
      e.clientX > rect.right || 
      e.clientY < rect.top || 
      e.clientY > rect.bottom;
    
    if (isLeavingColumn) {
      setIsDragOver(false);
      setDragOverIndex(null);
    }
  };

  const handleDrop = (e: React.DragEvent, dropIndex?: number) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent event bubbling to parent sprint swimlane
    setIsDragOver(false);
    setDragOverIndex(null);
    
    const storyId = e.dataTransfer.getData('text/plain');
    const draggedStoryId = e.dataTransfer.getData('application/story-id');
    
    if (onStoryDrop && (storyId || draggedStoryId)) {
      const actualStoryId = storyId || draggedStoryId;
      const insertIndex = dropIndex !== undefined ? dropIndex : stories.length;
      onStoryDrop(actualStoryId, sprintId, feature.id, insertIndex);
    }
  };

  const getDropIndicatorStyle = (index: number) => {
    if (dragOverIndex === index) {
      return { borderTop: '3px solid #3b82f6', marginTop: '4px' };
    }
    return {};
  };

  return (
    <div 
      className={`feature-column ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => handleDragOver(e)}
      onDragLeave={handleDragLeave}
      onDrop={(e) => {
        e.stopPropagation(); // Prevent bubbling
        handleDrop(e);
      }}
    >
      {stories.map((story, index) => (
        <div key={story.id}>
          <div 
            className="drop-zone"
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={(e) => {
              e.stopPropagation(); // Prevent bubbling
              handleDrop(e, index);
            }}
            style={getDropIndicatorStyle(index)}
          />
          <WorkItemCard
            workItem={story}
            className="story-card"
            onClick={() => onStoryClick?.(story)}
            onDragStart={(e) => {
              e.dataTransfer.setData('text/plain', story.id);
              e.dataTransfer.setData('application/story-id', story.id);
              e.dataTransfer.effectAllowed = 'move';
            }}
          />
        </div>
      ))}
      {/* Drop zone at the end */}
      <div 
        className="drop-zone drop-zone-end"
        onDragOver={(e) => handleDragOver(e, stories.length)}
        onDrop={(e) => {
          e.stopPropagation(); // Prevent bubbling
          handleDrop(e, stories.length);
        }}
        style={getDropIndicatorStyle(stories.length)}
      />
      {stories.length === 0 && (
        <div className="empty-column-message">
          Drop stories here
        </div>
      )}
    </div>
  );
};

export default FeatureColumn;
