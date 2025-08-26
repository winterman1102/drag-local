import type { BoardData } from '../types/agile';

export const sampleData: BoardData = {
  features: [
    {
      id: 'PTP-18',
      title: 'User Authentication System',
      description: 'Implement secure user login and registration',
      status: 'in-progress',
      type: 'feature',
      priority: 'high',
      assignee: 'Alice Johnson',
      tags: ['security', 'backend'],
      stories: []
    },
    {
      id: 'PTP-19',
      title: 'Dashboard Analytics',
      description: 'Create analytics dashboard for user insights',
      status: 'todo',
      type: 'feature',
      priority: 'medium',
      assignee: 'Bob Smith',
      tags: ['frontend', 'analytics'],
      stories: []
    },
    {
      id: 'PTP-20',
      title: 'Mobile Responsiveness',
      description: 'Make the application fully responsive',
      status: 'review',
      type: 'feature',
      priority: 'medium',
      assignee: 'Carol Davis',
      tags: ['frontend', 'mobile'],
      stories: []
    }
  ],
  sprints: [
    {
      id: 'SPR-001',
      name: 'Sprint 1',
      goal: 'Complete user authentication and basic dashboard',
      stories: [
        {
          id: 'PTP-21',
          title: 'Create login form',
          description: 'Design and implement user login form',
          status: 'done',
          type: 'story',
          priority: 'high',
          assignee: 'Alice Johnson',
          tags: ['frontend', 'auth'],
          storyPoints: 5,
          featureId: 'PTP-18',
          sprintId: 'SPR-001'
        },
        {
          id: 'PTP-28',
          title: 'Implement registration form',
          description: 'Create user registration with validation',
          status: 'done',
          type: 'story',
          priority: 'high',
          assignee: 'Alice Johnson',
          tags: ['frontend', 'auth', 'validation'],
          storyPoints: 8,
          featureId: 'PTP-18',
          sprintId: 'SPR-001'
        },
        {
          id: 'PTP-29',
          title: 'Setup password validation',
          description: 'Add password strength validation and requirements',
          status: 'in-progress',
          type: 'story',
          priority: 'medium',
          assignee: 'Alice Johnson',
          tags: ['security', 'validation'],
          storyPoints: 3,
          featureId: 'PTP-18',
          sprintId: 'SPR-001'
        },
        {
          id: 'PTP-30',
          title: 'User session management',
          description: 'Handle user sessions and logout functionality',
          status: 'todo',
          type: 'story',
          priority: 'high',
          assignee: 'David Wilson',
          tags: ['backend', 'security'],
          storyPoints: 5,
          featureId: 'PTP-18',
          sprintId: 'SPR-001'
        },
        {
          id: 'PTP-22',
          title: 'Setup charts library',
          description: 'Research and integrate charting solution',
          status: 'in-progress',
          type: 'story',
          priority: 'medium',
          assignee: 'Bob Smith',
          tags: ['frontend', 'library'],
          storyPoints: 3,
          featureId: 'PTP-19',
          sprintId: 'SPR-001'
        },
        {
          id: 'PTP-31',
          title: 'Create basic dashboard layout',
          description: 'Design and implement dashboard structure',
          status: 'review',
          type: 'story',
          priority: 'medium',
          assignee: 'Bob Smith',
          tags: ['frontend', 'dashboard'],
          storyPoints: 5,
          featureId: 'PTP-19',
          sprintId: 'SPR-001'
        },
        {
          id: 'PTP-23',
          title: 'Mobile navigation menu',
          description: 'Create responsive navigation for mobile',
          status: 'todo',
          type: 'story',
          priority: 'medium',
          assignee: 'Carol Davis',
          tags: ['mobile', 'navigation'],
          storyPoints: 8,
          featureId: 'PTP-20',
          sprintId: 'SPR-001'
        },
        {
          id: 'PTP-32',
          title: 'Responsive grid system',
          description: 'Implement CSS grid for responsive layouts',
          status: 'todo',
          type: 'story',
          priority: 'low',
          assignee: 'Carol Davis',
          tags: ['css', 'responsive'],
          storyPoints: 3,
          featureId: 'PTP-20',
          sprintId: 'SPR-001'
        }
      ]
    },
    {
      id: 'SPR-002',
      name: 'Sprint 2',
      goal: 'Enhance security and complete mobile features',
      stories: [
        {
          id: 'PTP-24',
          title: 'Implement JWT tokens',
          description: 'Add JWT token authentication',
          status: 'todo',
          type: 'story',
          priority: 'critical',
          assignee: 'Alice Johnson',
          tags: ['security', 'backend'],
          storyPoints: 13,
          featureId: 'PTP-18',
          sprintId: 'SPR-002'
        },
        {
          id: 'PTP-25',
          title: 'Real-time data updates',
          description: 'Add WebSocket support for live data',
          status: 'todo',
          type: 'story',
          priority: 'medium',
          assignee: 'Bob Smith',
          tags: ['backend', 'realtime'],
          storyPoints: 8,
          featureId: 'PTP-19',
          sprintId: 'SPR-002'
        }
      ]
    }
  ],
  backlogStories: [
    {
      id: 'PTP-26',
      title: 'Password reset functionality',
      description: 'Allow users to reset forgotten passwords',
      status: 'todo',
      type: 'story',
      priority: 'low',
      assignee: 'Alice Johnson',
      tags: ['auth', 'email'],
      storyPoints: 5,
      featureId: 'PTP-18'
    },
    {
      id: 'PTP-27',
      title: 'Export dashboard reports',
      description: 'Add ability to export reports as PDF/Excel',
      status: 'todo',
      type: 'story',
      priority: 'low',
      assignee: 'Bob Smith',
      tags: ['export', 'reports'],
      storyPoints: 8,
      featureId: 'PTP-19'
    }
  ]
};
