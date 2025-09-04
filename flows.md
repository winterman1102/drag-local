# Application Flow Documentation

## Overview
This is a Jira-integrated drag-and-drop task management application built with React and Kendo React components. It allows users to manage Jira issues across epics and sprints using a visual board interface.

## Initial Load Flow

### 1. Component Mount
- **Component**: App.tsx
- **Trigger**: Component initialization
- **API Call**: `getProjects()`
- **Purpose**: Fetch all available Jira projects
- **State Updates**: 
  - Sets `projects` array
  - Updates `loading.projects` status

### 2. Project Selection
- **Trigger**: User selects a project from dropdown
- **State Updates**: 
  - Sets `selectedProject`
  - Resets `selectedBoard` to null
- **API Call**: `getBoards(selectedProject.id)`
- **Purpose**: Fetch boards available for the selected project
- **State Updates**: 
  - Sets `boards` array
  - Updates `loading.boards` status

### 3. Board Selection & Data Loading
- **Trigger**: User selects a board from dropdown
- **Function**: `loadJiraData()`
- **API Calls Sequence**:
  1. `getEpics(selectedBoard.id)` - Fetch epics for the board
  2. `getSprints(selectedBoard.id)` - Fetch sprints for the board
  3. **For each active sprint** (no limit):
     - `getSprintIssues(sprint.id)` - Fetch issues in the sprint
  4. **Fallback** (if no sprint issues found):
     - `getEpicIssues(epic.id)` for each epic
  5. **Final fallback**:
     - `getSprintIssues('backlog')` - Fetch backlog issues

### 4. Data Processing
- **Horizontal Boxes** (Epics): Transform epics into visual columns
- **Vertical Boxes** (Issues): 
  - Organize issues by epic and sprint
  - Assign colors based on issue status
  - Distribute across swimlanes (all active sprints)

## Drag & Drop Operation Flow

### 1. Drag Start
- **Trigger**: User starts dragging an item
- **Function**: `handleDragStart(id)`
- **Action**: Sets `draggedBoxId` state
- **Epic Detection**: Sets `isDraggingEpic` for epic items
- **Story Detection**: Enables story hover indicators for issue items

### 2. Drop Operations

#### A. Epic Reordering (Horizontal Drag)
- **Hover Strategy**: Mouse position determines before/after positioning
- **Target ID Pattern**: `horizontal-{groupId}`
- **Visual Feedback**: Blue vertical lines with 50% hover threshold
- **API Call**: `rankIssues({ issues: [draggedGroupId], rankBeforeIssue: targetGroupId })`

#### B. Story Reordering (Issue-to-Issue Hover)
- **Hover Strategy**: Similar to epics - 50% threshold for before/after positioning
- **Target**: Direct story DroppableBox containers
- **Visual Feedback**: Blue horizontal lines (3px height)
- **API Calls**:
  1. **Epic Change** (if different epic): `changeIssueEpic(issueId, epicKey)`
  2. **Sprint Change** (if different sprint): `moveIssuesToSprint(targetSprintId, [issueId])`
  3. **Position/Rank Update**: `rankIssues({ issues: [issueId], rankBeforeIssue, rankAfterIssue })`

#### C. Legacy Drop Operations (Dropzones - Fallback)
- **Target ID Pattern**: `dropzone-{groupId}-swimlane{n}-{position}`
- **API Calls**: Same epic/sprint/ranking logic as hover approach
- **Visual**: 8px transparent dropzones between items

#### D. Drop onto Column (Empty Column)
- **Target ID Pattern**: `column-{groupId}-swimlane-{n}`
- **Drop Area**: Entire column area (200px minimum height) for easy targeting
- **Visual Feedback**: Dashed border and hint text appear when dragging stories
- **API Calls**: Same epic/sprint/ranking logic as hover approach
- **User Experience**: Large, intuitive drop target for empty columns

## API Integration Points

### Core Jira APIs Used
1. **`getProjects()`** - Fetch all projects
2. **`getBoards(projectId)`** - Fetch boards for a project
3. **`getSprints(boardId)`** - Fetch sprints for a board
4. **`getEpics(boardId)`** - Fetch epics for a board
5. **`getSprintIssues(sprintId)`** - Fetch issues in a sprint
6. **`getEpicIssues(epicId)`** - Fetch issues in an epic
7. **`moveIssuesToSprint(sprintId, issueIds)`** - Move issues to sprint
8. **`changeIssueEpic(issueId, epicKey)`** - Change issue's epic
9. **`rankIssues(options)`** - Update issue ranking/position

### Data Flow Pattern
```
User Action → Optimistic UI Update → API Call → Success/Error Handling
```

### Error Handling
- UI updates happen immediately (optimistic updates)
- API calls happen after UI updates
- Failed API calls are logged but don't revert UI changes
- TODO: Rollback logic for API failures

## State Management

### Key State Variables
- **`projects`**: Available Jira projects
- **`boards`**: Boards for selected project
- **`sprints`**: Active sprints (all active/future sprints)
- **`horizontalBoxes`**: Epic columns
- **`boxes`**: Issues organized by epic and sprint
- **`selectedProject`**: Currently selected project
- **`selectedBoard`**: Currently selected board
- **`draggedBoxId`**: ID of item being dragged
- **`loading`**: Loading states for async operations

### Data Relationships
- Issues belong to Epics (groupId)
- Issues belong to Sprints (swimlane: 0, 1, 2, etc.)
- Each Epic becomes a column
- Each Sprint becomes a swimlane within columns

## User Interface Layout

### Structure
1. **Header**: Project and Board selection dropdowns with refresh button
2. **Epic Headers**: Horizontal draggable boxes representing epics
3. **Dynamic Swimlanes**: Each active sprint gets its own swimlane with issues organized by epic

### Visual Elements
- **Epic Columns**: Color-coded vertical sections
- **Issue Cards**: Draggable cards with status-based colors
- **Drop Zones**: Invisible areas between items for precise positioning
- **Empty Column Indicators**: Dashed borders when columns are empty

## Refresh Mechanism
- **Trigger**: Refresh button click
- **Function**: `loadJiraData()`
- **Behavior**: Re-fetches all board data without changing project/board selection

## User Feedback & Error Handling

### Flag Service Integration
The application uses Atlassian Forge `showFlag` API for user notifications:

#### Success Notifications:
- **Data Loading**: Success flag when Jira data loads successfully
- **Issue Movement**: Success flag when issues are moved to different epics/sprints
- **Epic Updates**: Success flag when issue epic associations are updated

#### Error Notifications:
- **API Failures**: Error flags with specific messages for different failure scenarios
- **Connection Issues**: Error flags when unable to connect to Jira API
- **Operation Failures**: Error flags for failed drag-and-drop operations
- **Retry Actions**: Some error flags include retry buttons for failed operations

#### Flag Types:
- **Success**: Auto-dismiss after 8 seconds, green appearance
- **Error**: Manual dismiss required, red appearance with detailed error messages
- **Info**: Auto-dismiss, blue appearance for general information
- **Warning**: Manual dismiss, yellow appearance for warnings
- **Loading**: Manual dismiss, shows loading state for long operations

### Service Architecture:
- **FlagService**: Singleton service for centralized flag management
- **useFlag Hook**: React hook for easy flag usage in components
- **Operation Types**: Predefined messages for common Jira operations

## Color Coding
- **Epic Colors**: Predefined palette of 8 colors cycling through epics
- **Issue Colors**: Based on Jira status:
  - To Do/Open: Light orange (`#fff2e8`)
  - In Progress: Light blue (`#e6f7ff`)
  - Done/Resolved: Light green (`#f6ffed`)
  - Blocked: Light red (`#fff1f0`)
  - Default: Light gray (`#f0f0f0`)

## Issue Card Information
Each issue card displays comprehensive Jira field information:

### Primary Fields:
- **Issue Key**: Bold display at the top (e.g., "PROJ-123")
- **Summary**: Main description/title of the issue

### Secondary Fields (displayed when available):
- **Issue Type**: Type of issue (Story, Bug, Task, etc.)
- **Status**: Current workflow status
- **Priority**: Issue priority level
- **Fix Version**: Target release/fix version
- **Assignee**: Person assigned to the issue
- **Due Date**: Due date if set

### Data Source:
All fields are extracted from Jira API response `issue.fields` object:
- `issue.fields.issuetype.name` → Issue Type
- `issue.fields.status.name` → Status  
- `issue.fields.priority.name` → Priority
- `issue.fields.fixVersions[0].name` → Fix Version
- `issue.fields.assignee.displayName` → Assignee
- `issue.fields.duedate` → Due Date

## Performance Optimizations
- Uses `useCallback` for event handlers to prevent unnecessary re-renders
- `requestAnimationFrame` for drag start to prevent UI freezing
- Optimistic updates for better user experience
- Batch API calls where possible

## Drag & Drop Visual Effects
- **Ghost Effect**: Both epics and stories show 0.5 opacity when being dragged
- **Consistent Behavior**: All draggable items use the same visual feedback via the `DraggableBox` component
- **Smooth Transitions**: 0.2s ease transition for opacity changes
- **Epic Positioning Indicators**: Blue vertical lines (3px width) show drop positions for epic reordering
- **Story Positioning Indicators**: Blue horizontal lines (3px height) show drop positions for story reordering
- **Hover Threshold**: 50% of item height/width determines before/after positioning for both epics and stories
- **Mouse Event Handling**: Dragging elements disable pointer events to allow positioning indicators to work properly
- **Glow Effect**: Positioning indicators include subtle box-shadow for better visibility
- **Clean Visual Design**: No borders around cards during drag - only clean line indicators for precise drop positioning
