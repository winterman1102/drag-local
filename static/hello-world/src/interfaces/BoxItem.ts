export interface BoxItem {
  id: string;
  content: string;
  issueKey: string;
  dueDate?: string;
  assignee?: string;
  summary?: string;
  issueType?: string;
  issueTypeIconUrl?: string;
  status?: string;
  fixVersion?: string;
  priority?: string;
  color: string;
  groupId?: string; // To associate with horizontal boxes (only for issues, not epics)
  swimlane?: number; // Sprint index (only for issues, not epics)
  key?: string; // Epic key for API calls (only for epics)
  epicKey?: string; // Epic key for display (only for epics)
}
