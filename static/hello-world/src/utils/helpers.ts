import type { WorkItemStatus, Priority, WorkItemType } from '../types/agile';

export const getStatusColor = (status: WorkItemStatus): string => {
  switch (status) {
    case 'todo':
      return '#6b7280'; // gray
    case 'in-progress':
      return '#3b82f6'; // blue
    case 'review':
      return '#f59e0b'; // amber
    case 'done':
      return '#10b981'; // emerald
    default:
      return '#6b7280';
  }
};

export const getPriorityColor = (priority: Priority): string => {
  switch (priority) {
    case 'low':
      return '#10b981'; // green
    case 'medium':
      return '#f59e0b'; // amber
    case 'high':
      return '#ef4444'; // red
    case 'critical':
      return '#dc2626'; // dark red
    default:
      return '#6b7280';
  }
};

export const getTypeIcon = (type: WorkItemType): string => {
  switch (type) {
    case 'feature':
      return '🎯';
    case 'story':
      return '📖';
    case 'bug':
      return '🐛';
    case 'task':
      return '✓';
    default:
      return '📋';
  }
};

export const getPriorityIcon = (priority: Priority): string => {
  switch (priority) {
    case 'low':
      return '⬇️';
    case 'medium':
      return '➡️';
    case 'high':
      return '⬆️';
    case 'critical':
      return '🔥';
    default:
      return '➡️';
  }
};

export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};
