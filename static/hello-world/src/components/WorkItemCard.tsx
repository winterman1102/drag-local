import React from 'react';
import type { WorkItem } from '../types/agile';
import { getStatusColor, getTypeIcon, getPriorityIcon } from '../utils/helpers';
import './WorkItemCard.css';

interface WorkItemCardProps {
  workItem: WorkItem;
  onClick?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  className?: string;
}

const WorkItemCard: React.FC<WorkItemCardProps> = ({
  workItem,
  onClick,
  onDragStart,
  className = ''
}) => {
  return (
    <div
      className={`work-item-card ${className}`}
      onClick={onClick}
      draggable={true}
      onDragStart={(e) => {
        if (onDragStart) {
          onDragStart(e);
        } else {
          e.dataTransfer.setData('text/plain', workItem.id);
          e.dataTransfer.setData('application/story-id', workItem.id);
          e.dataTransfer.effectAllowed = 'move';
        }
      }}
      style={{
        borderLeft: `4px solid ${getStatusColor(workItem.status)}`
      }}
    >
      <div className="card-header">
        <span className="card-id">{workItem.id}</span>
        <div className="card-icons">
          <span className="type-icon" title={workItem.type}>
            {getTypeIcon(workItem.type)}
          </span>
          <span className="priority-icon" title={workItem.priority}>
            {getPriorityIcon(workItem.priority)}
          </span>
        </div>
      </div>
      
      <h3 className="card-title">{workItem.title}</h3>
      
      <div className="card-footer">
        <div className="card-tags">
          {workItem.tags.slice(0, 2).map(tag => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
          {workItem.tags.length > 2 && (
            <span className="tag-overflow">+{workItem.tags.length - 2}</span>
          )}
        </div>
        
        {workItem.assignee && (
          <div className="assignee">
            <div className="assignee-avatar">
              {workItem.assignee.charAt(0).toUpperCase()}
            </div>
          </div>
        )}
        
        {workItem.storyPoints && (
          <div className="story-points">
            {workItem.storyPoints}sp
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkItemCard;
