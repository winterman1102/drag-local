import React, { useState, useCallback, useEffect } from 'react';
import { DragAndDrop } from '@progress/kendo-react-common';
import { DropDownList } from '@progress/kendo-react-dropdowns';
import { DroppableBox } from './components/DroppableBox';
import { DraggableBox } from './components/DraggableBox';
import { getProjects, getBoards, getSprints, getEpics, getSprintIssues, getEpicIssues, moveIssuesToSprint, changeIssueEpic, rankIssues } from './api/jira';

interface BoxItem {
  id: string;
  content: string;
  color: string;
  groupId?: string; // To associate with horizontal boxes
  swimlane: number; // Sprint index (0, 1, 2, etc.)
}

interface HorizontalBoxItem {
  id: string;
  content: string;
  color: string;
  key?: string; // Epic key for API calls
}

const App = () => {
    // State for horizontal boxes and vertical boxes (populated from API)
    const [horizontalBoxes, setHorizontalBoxes] = useState<HorizontalBoxItem[]>([]);
    const [boxes, setBoxes] = useState<BoxItem[]>([]);
    
    const [draggedBoxId, setDraggedBoxId] = useState<string | null>(null);

    // State for project and board selections
    const [selectedProject, setSelectedProject] = useState<any>(null);
    const [selectedBoard, setSelectedBoard] = useState<any>(null);
    
    // API data for projects and boards
    const [projects, setProjects] = useState<any[]>([]);
    const [boards, setBoards] = useState<any[]>([]);
    const [sprints, setSprints] = useState<any[]>([]);
    const [loading, setLoading] = useState({ projects: false, boards: false });

    // Fetch projects on component mount
    useEffect(() => {
        const fetchProjects = async () => {
            setLoading(prev => ({ ...prev, projects: true }));
            try {
                const response = await getProjects();
                // If response is a Response object, parse as JSON
                const data = typeof response.json === 'function' ? await response.json() : response;
                console.log('Projects API response:', data);

                const projectsData = Array.isArray(data.values) ? data.values : [];
                setProjects(
                    projectsData.map((project: any) => ({
                        id: project.id || project.key,
                        name: project.name || project.displayName || 'Unknown Project',
                        key: project.key
                    }))
                );
            } catch (error) {
                console.error('Error fetching projects:', error);
                setProjects([]);
            } finally {
                setLoading(prev => ({ ...prev, projects: false }));
            }
        };

        fetchProjects();
    }, []);

    // Fetch boards when project is selected
    useEffect(() => {
        const fetchBoards = async () => {
            if (!selectedProject || !selectedProject.id) {
                setBoards([]);
                return;
            }

            setLoading(prev => ({ ...prev, boards: true }));
            try {
                const response = await getBoards(selectedProject.id);
                // If response is a Response object, parse as JSON
                const data = typeof response.json === 'function' ? await response.json() : response;
                const boardsData = Array.isArray(data.values) ? data.values : [];
                setBoards(boardsData.map((board: any) => ({
                    id: board.id,
                    name: board.name,
                    projectId: selectedProject.id
                })));
            } catch (error) {
                console.error('Error fetching boards:', error);
                setBoards([]);
            } finally {
                setLoading(prev => ({ ...prev, boards: false }));
            }
        };

        fetchBoards();
    }, [selectedProject]);

    // Get available boards (now they're all available since they're filtered by project)
    const availableBoards = boards;

    // Helper function to update epic and sprint via Jira API
    const updateJiraIssueLocation = useCallback(async (issueId: string, currentBox: BoxItem, targetGroupId: string, targetSwimlane: number) => {
        const apiCalls = [];
        
        // Update epic if changed
        if (currentBox.groupId !== targetGroupId) {
            console.log(`Moving issue ${issueId} from epic ${currentBox.groupId} to epic ${targetGroupId}`);
            
            // Determine the epic key for the API call
            let epicKey = null;
            if (targetGroupId !== 'no-epic') {
                // Find the epic in horizontalBoxes to get the actual epic key
                const targetEpic = horizontalBoxes.find(epic => epic.id === targetGroupId);
                epicKey = targetEpic?.key || targetGroupId; // Use key if available, fallback to ID
            }
            
            apiCalls.push(
                changeIssueEpic(issueId, epicKey)
                    .then(() => console.log(`Successfully moved issue ${issueId} to epic ${epicKey || 'null'}`))
                    .catch((error: any) => {
                        console.error(`Failed to move issue ${issueId} to epic ${epicKey}:`, error);
                        throw error;
                    })
            );
        }

        // Update sprint if changed
        if (currentBox.swimlane !== targetSwimlane && sprints[targetSwimlane]) {
            const targetSprintId = sprints[targetSwimlane].id;
            console.log(`Moving issue ${issueId} to sprint ${targetSprintId}`);
            apiCalls.push(
                moveIssuesToSprint(targetSprintId, [issueId])
                    .then(() => console.log(`Successfully moved issue ${issueId} to sprint ${targetSprintId}`))
                    .catch((error) => {
                        console.error(`Failed to move issue ${issueId} to sprint ${targetSprintId}:`, error);
                        throw error;
                    })
            );
        }

        if (apiCalls.length > 0) {
            try {
                await Promise.all(apiCalls);
                console.log(`Successfully updated issue ${issueId} location`);
            } catch (apiError) {
                console.error('Jira API error:', apiError);
                throw apiError;
            }
        }
    }, [sprints]);

    // Helper function to find group item indices
    const findGroupItemIndices = useCallback((boxes: BoxItem[], groupId: string, swimlane: number) => {
        const indices = [];
        for (let i = 0; i < boxes.length; i++) {
            if (boxes[i].groupId === groupId && boxes[i].swimlane === swimlane) {
                indices.push(i);
            }
        }
        return indices;
    }, []);

    // Helper function to insert item at position within group
    const insertItemInGroup = useCallback((newBoxes: BoxItem[], draggedBox: BoxItem, targetGroupId: string, targetSwimlane: number, position: number) => {
        const groupItems = newBoxes.filter(
            box => box.groupId === targetGroupId && box.swimlane === targetSwimlane
        );
        
        if (groupItems.length === 0) {
            newBoxes.push(draggedBox);
        } else {
            const groupItemIndices = findGroupItemIndices(newBoxes, targetGroupId, targetSwimlane);
            const insertPosition = Math.min(position, groupItems.length);
            const insertIndex = insertPosition === 0 ? 
                groupItemIndices[0] : 
                insertPosition >= groupItemIndices.length ? 
                    groupItemIndices[groupItemIndices.length - 1] + 1 : 
                    groupItemIndices[insertPosition];
            
            newBoxes.splice(insertIndex, 0, draggedBox);
        }
    }, [findGroupItemIndices]);

    // Helper function to parse target IDs and extract group/swimlane info
    const parseTargetId = useCallback((targetId: string) => {
        const parts = targetId.split('-');
        let targetGroupId: string, targetSwimlane = 0, position: number;

        if (targetId.startsWith('dropzone-')) {
            if (parts[2].startsWith('swimlane')) {
                targetGroupId = parts[1];
                targetSwimlane = parseInt(parts[2].charAt(parts[2].length - 1));
                position = parseInt(parts[3]);
            } else {
                targetGroupId = parts[1];
                position = parseInt(parts[2]);
                targetSwimlane = 0;
            }
        } else if (targetId.startsWith('column-')) {
            if (parts.length > 2 && parts[2] === 'swimlane') {
                targetGroupId = parts[1];
                targetSwimlane = parseInt(parts[3]);
            } else {
                targetGroupId = parts[1];
            }
            position = 0; // Default position for column drops
        } else {
            targetGroupId = parts[1] || '';
            position = 0;
        }

        return { targetGroupId, targetSwimlane, position };
    }, []);

    // Helper function to get color based on issue status
    const getIssueColor = useCallback((status: string) => {
        switch (status?.toLowerCase()) {
            case 'to do':
            case 'open':
                return '#fff2e8';
            case 'in progress':
                return '#e6f7ff';
            case 'done':
            case 'resolved':
                return '#f6ffed';
            case 'blocked':
                return '#fff1f0';
            default:
                return '#f0f0f0';
        }
    }, []);

    // Data loading function that can be called from useEffect and refresh button
    const loadJiraData = useCallback(async () => {
            if (!selectedBoard) {
                // Reset to empty data when no board is selected
                setHorizontalBoxes([]);
                setBoxes([]);
                return;
            }

            try {
                console.log('Loading Jira data for board:', selectedBoard.id);
                
                // Get epics for the selected board
                const epicsResponse = await getEpics(selectedBoard.id);
                const epicsData = typeof epicsResponse.json === 'function' ? await epicsResponse.json() : epicsResponse;
                console.log('Epics:', epicsData);
                
                // Get sprints for the selected board
                const sprintsResponse = await getSprints(selectedBoard.id);
                const sprintsData = typeof sprintsResponse.json === 'function' ? await sprintsResponse.json() : sprintsResponse;
                console.log('Sprints:', sprintsData);

                // Colors for epics
                const epicColors = ['#f0f5ff', '#fcffe6', '#feffe8', '#f4ffb8', '#e6fffb', '#fff0f6', '#f9f0ff', '#e6f7ff'];
                
                // Transform epics to horizontal boxes
                const epics = Array.isArray(epicsData.values) ? epicsData.values : [];
                const newHorizontalBoxes: HorizontalBoxItem[] = epics.length > 0 
                    ? epics.map((epic: any, index: number) => ({
                        id: epic.id.toString(),
                        content: epic.name || epic.summary || `Epic ${index + 1}`,
                        color: epicColors[index % epicColors.length],
                        key: epic.key // Store epic key for API calls
                      }))
                    : [{ id: 'no-epic', content: 'No Epic', color: '#f5f5f5' }];

                setHorizontalBoxes(newHorizontalBoxes);

                // Get issues for each epic and active sprints
                const sprints = Array.isArray(sprintsData.values) ? sprintsData.values : [];
                const activeSprints = sprints.filter((sprint: any) => 
                    sprint.state === 'active' || sprint.state === 'future'
                );

                // Set sprints for swimlane labels
                setSprints(activeSprints);

                console.log('Active sprints:', activeSprints);

                // Collect all issues
                const allIssues: BoxItem[] = [];

                // First, get all sprint issues directly
                const allSprintIssues: any[] = [];
                for (let sprintIndex = 0; sprintIndex < activeSprints.length; sprintIndex++) {
                    const sprint = activeSprints[sprintIndex];
                    try {
                        const sprintIssuesResponse = await getSprintIssues(sprint.id);
                        const sprintIssuesData = typeof sprintIssuesResponse.json === 'function' ? await sprintIssuesResponse.json() : sprintIssuesResponse;
                        const issues = Array.isArray(sprintIssuesData.issues) ? sprintIssuesData.issues : [];
                        
                        issues.forEach((issue: any) => {
                            allSprintIssues.push({ ...issue, sprintIndex });
                        });
                    } catch (error) {
                        console.error(`Error fetching issues for sprint ${sprint.id}:`, error);
                    }
                }

                // If we have sprint issues, organize them by epic
                if (allSprintIssues.length > 0) {
                    allSprintIssues.forEach((issue: any, index: number) => {
                        // Try to find epic from issue
                        let groupId = 'no-epic';
                        const epicKey = issue.fields?.parent?.key || issue.fields?.epic?.key;
                        
                        if (epicKey) {
                            const foundEpic = epics.find((epic: any) => epic.key === epicKey || epic.id.toString() === epicKey);
                            if (foundEpic) {
                                groupId = foundEpic.id.toString();
                            }
                        }

                        allIssues.push({
                            id: issue.id || issue.key,
                            content: issue.fields?.summary || issue.key || `Issue ${index + 1}`,
                            color: getIssueColor(issue.fields?.status?.name),
                            groupId: groupId,
                            swimlane: issue.sprintIndex || 0
                        });
                    });
                } else {
                    // Fallback: Get issues for each epic if no sprint issues found
                    for (let epicIndex = 0; epicIndex < epics.length; epicIndex++) {
                        const epic = epics[epicIndex];
                        try {
                            const epicIssuesResponse = await getEpicIssues(epic.id);
                            const epicIssuesData = typeof epicIssuesResponse.json === 'function' ? await epicIssuesResponse.json() : epicIssuesResponse;
                            const issues = Array.isArray(epicIssuesData.issues) ? epicIssuesData.issues : [];

                            issues.forEach((issue: any, index: number) => {
                                // Determine swimlane based on issue's sprint
                                let swimlane = 0;
                                if (issue.fields?.sprint) {
                                    const issueSprintId = issue.fields.sprint.id;
                                    const sprintIndex = activeSprints.findIndex((sprint: any) => sprint.id === issueSprintId);
                                    swimlane = sprintIndex >= 0 ? sprintIndex : 0;
                                }

                                allIssues.push({
                                    id: issue.id || issue.key,
                                    content: issue.fields?.summary || issue.key || `Issue ${index + 1}`,
                                    color: getIssueColor(issue.fields?.status?.name),
                                    groupId: epic.id.toString(),
                                    swimlane: swimlane
                                });
                            });
                        } catch (error) {
                            console.error(`Error fetching issues for epic ${epic.id}:`, error);
                        }
                    }
                }

                // If still no issues, get backlog issues
                if (allIssues.length === 0) {
                    try {
                        const backlogResponse = await getSprintIssues('backlog');
                        const backlogData = typeof backlogResponse.json === 'function' ? await backlogResponse.json() : backlogResponse;
                        const backlogIssues = Array.isArray(backlogData.issues) ? backlogData.issues : [];
                        
                        backlogIssues.forEach((issue: any, index: number) => {
                            let groupId = 'no-epic';
                            const epicKey = issue.fields?.parent?.key || issue.fields?.epic?.key;
                            
                            if (epicKey) {
                                const foundEpic = epics.find((epic: any) => epic.key === epicKey);
                                if (foundEpic) {
                                    groupId = foundEpic.id.toString();
                                }
                            }

                            allIssues.push({
                                id: issue.id || issue.key,
                                content: issue.fields?.summary || issue.key || `Issue ${index + 1}`,
                                color: getIssueColor(issue.fields?.status?.name),
                                groupId: groupId,
                                swimlane: 0 // Default to swimlane 0 for backlog items
                            });
                        });
                    } catch (error) {
                        console.error('Error fetching backlog issues:', error);
                    }
                }

                setBoxes(allIssues);
                
            } catch (error) {
                console.error('Error loading Jira data:', error);
                // Keep existing data on error
            }
    }, [selectedBoard, getIssueColor]);

    // Load data from Jira when a board is selected
    useEffect(() => {
        loadJiraData();
    }, [loadJiraData]);

    // Set the ID of the box being dragged
    const handleDragStart = useCallback((id: string) => {
        // Use requestAnimationFrame to prevent UI freeze during drag start
        window.requestAnimationFrame(() => {
            setDraggedBoxId(id);
        });
    }, []);

    // Handle dropping a box onto another box, drop zone, or empty column
    const handleDrop = useCallback(async (targetId: string) => {
        // Safeguard against invalid operations
        if (!draggedBoxId || draggedBoxId === targetId) {
            setDraggedBoxId(null);
            return;
        }
            
        try {
            // Handle dropping onto a dropzone between items
            if (targetId.startsWith('dropzone-') && !draggedBoxId.startsWith('horizontal-')) {
                const { targetGroupId, targetSwimlane, position } = parseTargetId(targetId);

                // Find the dragged box to get current epic and sprint info
                const draggedBox = boxes.find(box => box.id === draggedBoxId);
                if (!draggedBox) {
                    setDraggedBoxId(null);
                    return;
                }

                // Store original state for potential rollback
                const originalBox = { ...draggedBox };

                // Update UI immediately (optimistic update)
                setBoxes(prevBoxes => {
                    try {
                        const newBoxes = [...prevBoxes];
                        const draggedBoxIndex = newBoxes.findIndex(box => box.id === draggedBoxId);
                        
                        if (draggedBoxIndex === -1) {
                            console.log("Dragged box not found:", draggedBoxId);
                            return prevBoxes;
                        }
                        
                        const draggedBox = { ...newBoxes[draggedBoxIndex] };
                        const originalGroupId = draggedBox.groupId;
                        const originalSwimlane = draggedBox.swimlane;
                        
                        newBoxes.splice(draggedBoxIndex, 1);
                        
                        draggedBox.groupId = targetGroupId;
                        draggedBox.swimlane = targetSwimlane;
                        
                        if (targetGroupId === originalGroupId && targetSwimlane === originalSwimlane) {
                            const groupItemsAfterRemoval = newBoxes.filter(
                                box => box.groupId === targetGroupId && box.swimlane === targetSwimlane
                            );
                            
                            const insertPosition = Math.min(position, groupItemsAfterRemoval.length);
                            const groupItemIndices = findGroupItemIndices(newBoxes, targetGroupId, targetSwimlane);
                            
                            if (groupItemIndices.length === 0) {
                                newBoxes.push(draggedBox);
                            } else {
                                const insertIndex = insertPosition === 0 ? 
                                    groupItemIndices.length > 0 ? groupItemIndices[0] : newBoxes.length :
                                    insertPosition >= groupItemIndices.length ? 
                                        groupItemIndices[groupItemIndices.length - 1] + 1 : 
                                        groupItemIndices[insertPosition];
                                
                                newBoxes.splice(insertIndex, 0, draggedBox);
                            }
                        } else {
                            insertItemInGroup(newBoxes, draggedBox, targetGroupId, targetSwimlane, position);
                        }
                        
                        return newBoxes;
                    } catch (error) {
                        console.error("Error in dropzone handler:", error);
                        return prevBoxes;
                    }
                });

                // Call Jira APIs for epic and sprint changes (after UI update)
                try {
                    await updateJiraIssueLocation(draggedBoxId, originalBox, targetGroupId, targetSwimlane);

                    // Update rank/position if needed
                    if (position !== undefined) {
                        try {
                            // Find issues in the target group and swimlane for ranking context
                            const targetGroupIssues = boxes.filter(box => 
                                box.groupId === targetGroupId && 
                                box.swimlane === targetSwimlane &&
                                box.id !== draggedBoxId
                            );
                            
                            let rankBeforeIssue = null;
                            let rankAfterIssue = null;
                            
                            if (targetGroupIssues.length > 0) {
                                // Use only one ranking reference (prefer rankAfterIssue)
                                if (position > 0 && targetGroupIssues.length >= position) {
                                    rankAfterIssue = targetGroupIssues[position - 1].id;
                                } else if (position < targetGroupIssues.length) {
                                    rankBeforeIssue = targetGroupIssues[position].id;
                                } else {
                                    // Default to ranking after the last item
                                    rankAfterIssue = targetGroupIssues[targetGroupIssues.length - 1].id;
                                }
                                
                                await rankIssues({
                                    issues: [draggedBoxId],
                                    rankBeforeIssue,
                                    rankAfterIssue
                                });
                                console.log(`Updated rank for issue ${draggedBoxId} at position ${position}`);
                            }
                        } catch (rankError) {
                            console.error(`Failed to rank issue ${draggedBoxId}:`, rankError);
                        }
                    }
                } catch (apiError) {
                    console.error('Jira API error:', apiError);
                    // TODO: Implement rollback logic here if needed
                }
                
                setDraggedBoxId(null);
                return;
            }
                
            // Handle dropping onto column container (empty column case)
            if (targetId.startsWith('column-') && !draggedBoxId.startsWith('horizontal-')) {
                const { targetGroupId, targetSwimlane } = parseTargetId(targetId);

                // Find the dragged box for API calls
                const draggedBox = boxes.find(box => box.id === draggedBoxId);
                if (!draggedBox) {
                    setDraggedBoxId(null);
                    return;
                }

                // Store original state for potential rollback
                const originalBox = { ...draggedBox };

                // Update UI immediately (optimistic update)
                setBoxes(prevBoxes => {
                    try {
                        const newBoxes = [...prevBoxes];
                        const draggedBoxIndex = newBoxes.findIndex(box => box.id === draggedBoxId);
                        
                        if (draggedBoxIndex === -1) {
                            console.log("Dragged box not found:", draggedBoxId);
                            return prevBoxes;
                        }
                        
                        const draggedBox = { ...newBoxes[draggedBoxIndex] };
                        newBoxes.splice(draggedBoxIndex, 1);
                        
                        draggedBox.groupId = targetGroupId;
                        draggedBox.swimlane = targetSwimlane;
                        
                        const groupItemIndices = findGroupItemIndices(newBoxes, targetGroupId, targetSwimlane);
                        
                        if (groupItemIndices.length === 0) {
                            newBoxes.push(draggedBox);
                        } else {
                            const lastGroupItemIndex = groupItemIndices[groupItemIndices.length - 1];
                            newBoxes.splice(lastGroupItemIndex + 1, 0, draggedBox);
                        }
                        
                        return newBoxes;
                    } catch (error) {
                        console.error("Error handling column drop:", error);
                        return prevBoxes;
                    }
                });

                // Call API after UI update
                try {
                    await updateJiraIssueLocation(draggedBoxId, originalBox, targetGroupId, targetSwimlane);
                } catch (apiError) {
                    console.error('Jira API error:', apiError);
                    // TODO: Implement rollback logic here if needed
                }
                
                setDraggedBoxId(null);
                return;
            }
            
            // Handle horizontal box swapping (epic reordering)
            if (draggedBoxId.startsWith('horizontal-') && targetId.startsWith('horizontal-')) {
                const draggedGroupId = draggedBoxId.replace('horizontal-', '');
                const targetGroupId = targetId.replace('horizontal-', '');
                
                // Update UI immediately (optimistic update)
                setHorizontalBoxes(prevBoxes => {
                    const newBoxes = [...prevBoxes];
                    const draggedBoxIndex = newBoxes.findIndex(box => box.id === draggedGroupId);
                    const targetBoxIndex = newBoxes.findIndex(box => box.id === targetGroupId);
                    
                    if (draggedBoxIndex !== -1 && targetBoxIndex !== -1) {
                        const temp = newBoxes[draggedBoxIndex];
                        newBoxes[draggedBoxIndex] = newBoxes[targetBoxIndex];
                        newBoxes[targetBoxIndex] = temp;
                    }
                    
                    return newBoxes;
                });
                
                setBoxes(prevBoxes => {
                    const result: BoxItem[] = [];
                    const newHorizontalBoxes = [...horizontalBoxes];
                    const draggedBoxIndex = newHorizontalBoxes.findIndex(box => box.id === draggedGroupId);
                    const targetBoxIndex = newHorizontalBoxes.findIndex(box => box.id === targetGroupId);
                    
                    if (draggedBoxIndex !== -1 && targetBoxIndex !== -1) {
                        const temp = newHorizontalBoxes[draggedBoxIndex];
                        newHorizontalBoxes[draggedBoxIndex] = newHorizontalBoxes[targetBoxIndex];
                        newHorizontalBoxes[targetBoxIndex] = temp;
                    }
                    
                    newHorizontalBoxes.forEach(group => {
                        const groupItems = prevBoxes.filter(box => box.groupId === group.id);
                        result.push(...groupItems);
                    });
                    
                    return result;
                });

                // Call API after UI update
                try {
                    await rankIssues({
                        issues: [draggedGroupId],
                        rankBeforeIssue: targetGroupId,
                        rankAfterIssue: null
                    });
                    console.log(`Reordered epic ${draggedGroupId} before ${targetGroupId}`);
                } catch (apiError) {
                    console.error('Jira API error for epic reorder:', apiError);
                    // TODO: Implement rollback logic here if needed
                }
            } else if (!targetId.startsWith('dropzone-')) {
                // Handle individual issue swapping
                const draggedBox = boxes.find(box => box.id === draggedBoxId);
                const targetBox = boxes.find(box => box.id === targetId);
                
                if (draggedBox && targetBox) {
                    // Store original state for potential rollback
                    const originalDraggedBox = { ...draggedBox };

                    // Update UI immediately (optimistic update)
                    setBoxes(prevBoxes => {
                        const newBoxes = [...prevBoxes];
                        const draggedBoxIndex = newBoxes.findIndex(box => box.id === draggedBoxId);
                        const targetBoxIndex = newBoxes.findIndex(box => box.id === targetId);
                        
                        if (draggedBoxIndex === -1 || targetBoxIndex === -1) {
                            console.log("Invalid indices:", draggedBoxIndex, targetBoxIndex);
                            return prevBoxes;
                        }
                        
                        const draggedBox = { ...newBoxes[draggedBoxIndex] };
                        const targetBox = { ...newBoxes[targetBoxIndex] };
                        const targetGroupId = targetBox.groupId;
                        const targetSwimlane = targetBox.swimlane;
                        
                        newBoxes[draggedBoxIndex] = targetBox;
                        
                        if (draggedBox.groupId !== targetGroupId) {
                            draggedBox.groupId = targetGroupId;
                        }
                        if (draggedBox.swimlane !== targetSwimlane) {
                            draggedBox.swimlane = targetSwimlane;
                        }
                        
                        newBoxes[targetBoxIndex] = draggedBox;
                        
                        return newBoxes;
                    });

                    // Call API after UI update
                    try {
                        await updateJiraIssueLocation(draggedBoxId, originalDraggedBox, targetBox.groupId!, targetBox.swimlane);

                        // Update rank for positioning
                        await rankIssues({
                            issues: [draggedBoxId],
                            rankBeforeIssue: targetId,
                            rankAfterIssue: null
                        });
                        console.log(`Updated rank for issue ${draggedBoxId} relative to ${targetId}`);
                    } catch (apiError) {
                        console.error('Jira API error for issue swap:', apiError);
                        // TODO: Implement rollback logic here if needed
                    }
                }
            }
        } catch (error) {
            console.error("Error in drag and drop operation:", error);
        } finally {
            setDraggedBoxId(null);
        }
    }, [draggedBoxId, horizontalBoxes, boxes, updateJiraIssueLocation, findGroupItemIndices, insertItemInGroup, parseTargetId]);

    return (
        <div style={{ padding: '2px', maxWidth: '1200px', margin: '0 auto' }}>
            {/* Project and Board Selection */}
            <div style={{ 
                display: 'flex', 
                gap: '20px', 
                marginBottom: '20px', 
                padding: '16px',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px',
                alignItems: 'center'
            }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                        Select Project:
                    </label>
                    <DropDownList
                        data={projects}
                        textField="name"
                        dataItemKey="id"
                        value={selectedProject}
                        onChange={(e) => {
                            setSelectedProject(e.value);
                            setSelectedBoard(null); // Reset board selection when project changes
                        }}
                        defaultItem={{ 
                            id: null, 
                            name: loading.projects ? "Loading projects..." : "Choose a project..." 
                        }}
                        disabled={loading.projects}
                        style={{ width: '200px' }}
                    />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '14px', fontWeight: '600', color: '#333' }}>
                        Select Board:
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <DropDownList
                            data={availableBoards}
                            textField="name"
                            dataItemKey="id"
                            value={selectedBoard}
                            onChange={(e) => setSelectedBoard(e.value)}
                            defaultItem={{ 
                                id: null, 
                                name: loading.boards ? "Loading boards..." : 
                                    selectedProject ? "Choose a board..." : "Select a project first" 
                            }}
                            disabled={!selectedProject || loading.boards}
                            style={{ width: '200px' }}
                        />
                        {selectedBoard && (
                            <button
                                style={{
                                    marginLeft: '4px',
                                    padding: '4px 10px',
                                    borderRadius: '4px',
                                    border: '1px solid #ccc',
                                    background: '#f5f5f5',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    fontWeight: 500
                                }}
                                title="Refresh board data"
                                onClick={() => {
                                    // Call the same data loading function
                                    loadJiraData();
                                }}
                            >
                                &#x21bb; Refresh
                            </button>
                        )}
                    </div>
                </div>
                
                {selectedProject && selectedBoard && (
                    <div style={{ 
                        padding: '8px 12px', 
                        backgroundColor: '#e8f5e8', 
                        borderRadius: '4px',
                        fontSize: '14px',
                        color: '#2e7d33'
                    }}>
                        Working with: <strong>{selectedProject.name}</strong> - <strong>{selectedBoard.name}</strong>
                    </div>
                )}
            </div>
            
            <DragAndDrop>
                <div style={{ overflowX: 'auto', paddingBottom: '20px' }}>
                    {/* Group Headers */}
                    <div style={{ display: 'flex', flexDirection: 'row', gap: '1px', marginBottom: '16px' }}>
                        {horizontalBoxes.map((group) => (
                            <div 
                                key={`header-container-${group.id}`} 
                                style={{ 
                                    minWidth: '220px', 
                                    width: '220px',
                                    display: 'flex', 
                                    justifyContent: 'center'
                                }}
                            >
                                <DroppableBox 
                                    id={`horizontal-${group.id}`}
                                    selected={draggedBoxId === `horizontal-${group.id}`}
                                    onDrop={handleDrop}
                                >
                                    <div style={{ position: 'relative' }}>
                                        <DraggableBox
                                            id={group.id}
                                            content={`${group.content}`}
                                            color={group.color}
                                            onDragStart={() => handleDragStart(`horizontal-${group.id}`)}
                                        />
                                        <div style={{ 
                                            position: 'absolute', 
                                            top: '100%',
                                            left: '50%',
                                            transform: 'translateX(-50%)',
                                            fontSize: '11px',
                                            color: '#666',
                                            marginTop: '4px',
                                            whiteSpace: 'nowrap'
                                        }}>
                                            
                                        </div>
                                    </div>
                                </DroppableBox>
                            </div>
                        ))}
                    </div>

                    {/* Dynamic Swimlanes */}
                    {sprints.map((sprint, sprintIndex) => (
                        <React.Fragment key={`swimlane-${sprintIndex}`}>
                            <div style={{
                                backgroundColor: '#f5f5f5',
                                padding: '8px 16px',
                                margin: '20px 0 10px',
                                borderRadius: '4px',
                                color: '#666',
                                fontSize: '14px',
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                width: '100%',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                            }}>
                                {sprint.name}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'row', gap: '1px' }}>
                                {horizontalBoxes.map((group) => {
                                    const groupBoxes = boxes.filter(box => box.groupId === group.id);
                                    const swimlaneBoxes = groupBoxes.filter(box => box.swimlane === sprintIndex);
                                    return (
                                        <div key={`swimlane${sprintIndex}-column-${group.id}`} style={{
                                            minWidth: '220px',
                                            width: '220px',
                                            border: '1px solid #f0f0f0',
                                            borderRadius: '8px',
                                            padding: '2px',
                                            backgroundColor: `${group.color}20`,
                                            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                            display: 'flex',
                                            flexDirection: 'column'
                                        }}>
                                            <DroppableBox 
                                                id={`column-${group.id}-swimlane-${sprintIndex}`}
                                                selected={false}
                                                onDrop={handleDrop}
                                            >
                                                <div style={{ 
                                                    display: 'flex', 
                                                    flexDirection: 'column', 
                                                    gap: '1px',
                                                    padding: '1px',
                                                    background: `${group.color}10`, 
                                                    borderRadius: '6px',
                                                    minHeight: swimlaneBoxes.length ? 'auto' : '100px'
                                                }}>
                                                    {swimlaneBoxes.length > 0 ? (
                                                        <React.Fragment key={`group-${group.id}-swimlane${sprintIndex}-items`}>
                                                            <DroppableBox 
                                                                key={`dropzone-${group.id}-swimlane${sprintIndex}-top`}
                                                                id={`dropzone-${group.id}-swimlane${sprintIndex}-0`}
                                                                selected={false}
                                                                onDrop={handleDrop}
                                                            >
                                                                <div style={{ height: '8px', width: '100%' }}></div>
                                                            </DroppableBox>
                                                            {swimlaneBoxes.map((box, index) => (
                                                                <React.Fragment key={box.id}>
                                                                    <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                                                        <div style={{ width: '8px', height: '100%', backgroundColor: group.color, marginRight: '10px', borderRadius: '2px' }}></div>
                                                                        <DraggableBox
                                                                            id={box.id}
                                                                            content={box.content}
                                                                            color={box.color}
                                                                            onDragStart={() => handleDragStart(box.id)}
                                                                        />
                                                                    </div>
                                                                    <DroppableBox 
                                                                        key={`dropzone-${group.id}-swimlane${sprintIndex}-${index+1}`}
                                                                        id={`dropzone-${group.id}-swimlane${sprintIndex}-${index+1}`}
                                                                        selected={false}
                                                                        onDrop={handleDrop}
                                                                    >
                                                                        <div style={{ height: '8px', width: '100%' }}></div>
                                                                    </DroppableBox>
                                                                </React.Fragment>
                                                            ))}
                                                        </React.Fragment>
                                                    ) : (
                                                        <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#999', fontSize: '14px', padding: '2px', textAlign: 'center', border: '2px dashed #ccc', borderRadius: '4px' }}>
                                                            Drop items here
                                                        </div>
                                                    )}
                                                </div>
                                            </DroppableBox>
                                        </div>
                                    );
                                })}
                            </div>
                        </React.Fragment>
                    ))}

                    {/* Swimlane 1 */}
                    {sprints[1]?.name && (
                        <div style={{
                            backgroundColor: '#f5f5f5',
                            padding: '8px 16px',
                            margin: '20px 0 10px',
                            borderRadius: '4px',
                            color: '#666',
                            fontSize: '14px',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            width: '100%',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}>
                            {sprints[1].name}
                        </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'row', gap: '1px' }}>
                        {horizontalBoxes.map((group) => {
                            const groupBoxes = boxes.filter(box => box.groupId === group.id);
                            const swimlane1Boxes = groupBoxes.filter(box => box.swimlane === 1);
                            return (
                                <div key={`swimlane1-column-${group.id}`} style={{
                                    minWidth: '220px',
                                    width: '220px',
                                    border: '1px solid #f0f0f0',
                                    borderRadius: '8px',
                                    padding: '2px',
                                    backgroundColor: `${group.color}20`,
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                                    display: 'flex',
                                    flexDirection: 'column'
                                }}>
                                    <DroppableBox 
                                        id={`column-${group.id}-swimlane-1`}
                                        selected={false}
                                        onDrop={handleDrop}
                                    >
                                        <div style={{ 
                                            display: 'flex', 
                                            flexDirection: 'column', 
                                            gap: '1px',
                                            padding: '1px',
                                            background: `${group.color}10`, 
                                            borderRadius: '6px',
                                            minHeight: swimlane1Boxes.length ? 'auto' : '100px'
                                        }}>
                                            {swimlane1Boxes.length > 0 ? (
                                                <React.Fragment key={`group-${group.id}-swimlane1-items`}>
                                                    <DroppableBox 
                                                        key={`dropzone-${group.id}-swimlane1-top`}
                                                        id={`dropzone-${group.id}-swimlane1-0`}
                                                        selected={false}
                                                        onDrop={handleDrop}
                                                    >
                                                        <div style={{ height: '8px', width: '100%' }}></div>
                                                    </DroppableBox>
                                                    {swimlane1Boxes.map((box, index) => (
                                                        <React.Fragment key={box.id}>
                                                            <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                                                <div style={{ width: '8px', height: '100%', backgroundColor: group.color, marginRight: '10px', borderRadius: '2px' }}></div>
                                                                <DraggableBox
                                                                    id={box.id}
                                                                    content={box.content}
                                                                    color={box.color}
                                                                    onDragStart={() => handleDragStart(box.id)}
                                                                />
                                                            </div>
                                                            <DroppableBox 
                                                                key={`dropzone-${group.id}-swimlane1-${index+1}`}
                                                                id={`dropzone-${group.id}-swimlane1-${index+1}`}
                                                                selected={false}
                                                                onDrop={handleDrop}
                                                            >
                                                                <div style={{ height: '8px', width: '100%' }}></div>
                                                            </DroppableBox>
                                                        </React.Fragment>
                                                    ))}
                                                </React.Fragment>
                                            ) : (
                                                <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#999', fontSize: '14px', padding: '2px', textAlign: 'center', border: '2px dashed #ccc', borderRadius: '4px' }}>
                                                    Drop items here
                                                </div>
                                            )}
                                        </div>
                                    </DroppableBox>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </DragAndDrop>
        </div>
    );
};

export default App;
