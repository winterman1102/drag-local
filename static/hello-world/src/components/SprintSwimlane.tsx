import React from 'react';
import type { Sprint, Story, Feature } from '../types/agile';
import FeatureColumn from './FeatureColumn';
import WorkItemCard from './WorkItemCard';
import './SprintSwimlane.css';

interface SprintSwimlaneProps {
  sprint: Sprint;
  features: Feature[];
  onStoryDrop?: (storyId: string, sprintId: string, featureId?: string, insertIndex?: number) => void;
  onStoryClick?: (story: Story) => void;
}

const SprintSwimlane: React.FC<SprintSwimlaneProps> = ({
  sprint,
  features,
  onStoryDrop,
  onStoryClick
}) => {
  const handleUnalignedDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleUnalignedDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const storyId = e.dataTransfer.getData('text/plain') || 
                   e.dataTransfer.getData('application/story-id');
    if (onStoryDrop && storyId) {
      // Drop on unaligned section - no specific feature
      onStoryDrop(storyId, sprint.id);
    }
  };

  // Group stories by feature ID to align with feature columns
  const getStoriesForFeature = (featureId: string): Story[] => {
    return sprint.stories.filter(story => story.featureId === featureId);
  };

  // Get stories not assigned to any feature (unaligned stories)
  const getUnalignedStories = (): Story[] => {
    return sprint.stories.filter(story => !story.featureId || 
      !features.some(feature => feature.id === story.featureId));
  };

  return (
    <div className="sprint-swimlane">
      <div className="sprint-header card-header-shared">
        <h3 className="sprint-title card-title-shared">{sprint.name}</h3>
        {sprint.goal && <p className="sprint-goal">{sprint.goal}</p>}
        <div className="sprint-info card-info-shared">
          <span className="story-count card-count-shared">{sprint.stories.length} stories</span>
        </div>
      </div>
      
      <div 
        className="sprint-content"
        // Remove general drop handlers from sprint content
        // Let individual feature columns handle their own drops
      >
        {features.map(feature => (
          <FeatureColumn
            key={feature.id}
            feature={feature}
            stories={getStoriesForFeature(feature.id)}
            sprintId={sprint.id}
            onStoryDrop={onStoryDrop}
            onStoryClick={onStoryClick}
          />
        ))}
        {/* Column for unaligned stories */}
        {getUnalignedStories().length > 0 && (
          <div 
            className="feature-column"
            onDragOver={handleUnalignedDragOver}
            onDrop={handleUnalignedDrop}
          >
            <div className="column-header">Unaligned</div>
            {getUnalignedStories().map(story => (
              <WorkItemCard
                key={story.id}
                workItem={story}
                className="story-card"
                onClick={() => onStoryClick?.(story)}
                onDragStart={(e: React.DragEvent) => {
                  e.dataTransfer.setData('text/plain', story.id);
                  e.dataTransfer.setData('application/story-id', story.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SprintSwimlane;
