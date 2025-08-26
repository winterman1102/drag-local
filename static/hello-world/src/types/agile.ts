export type WorkItemStatus = 'todo' | 'in-progress' | 'review' | 'done';
export type WorkItemType = 'feature' | 'story' | 'bug' | 'task';
export type Priority = 'low' | 'medium' | 'high' | 'critical';

export interface WorkItem {
  id: string;
  title: string;
  description?: string;
  status: WorkItemStatus;
  type: WorkItemType;
  priority: Priority;
  assignee?: string;
  tags: string[];
  storyPoints?: number;
}

export interface Feature extends WorkItem {
  type: 'feature';
  stories: Story[];
}

export interface Story extends WorkItem {
  type: 'story';
  featureId?: string;
  sprintId?: string;
}

export interface Sprint {
  id: string;
  name: string;
  goal?: string;
  stories: Story[];
  startDate?: Date;
  endDate?: Date;
}

export interface BoardData {
  features: Feature[];
  sprints: Sprint[];
  backlogStories: Story[];
}
