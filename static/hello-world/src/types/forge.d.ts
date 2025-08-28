// Type definitions for Forge Bridge API
// Only adding types that don't exist in the library

// Global flag service types for the application
export type JiraOperationType = 
  | 'move-issue'
  | 'update-epic'
  | 'load-data'
  | 'create-issue'
  | 'delete-issue';

export type FlagType = 'info' | 'success' | 'warning' | 'error';
