import React, { useState, useCallback, useEffect } from 'react';
import { DragAndDrop } from '@progress/kendo-react-common';
import { DroppableBox } from './components/DroppableBox';
import { DraggableBox } from './components/DraggableBox';
import { moveIssueToSprint, updateIssueEpic, rankIssue, getBoards, getEpics, getSprints } from './services/jiraApi';

interface BoxItem {
  id: string;
  content: string;
  color: string;
  groupId?: string; // To associate with horizontal boxes
  swimlane: number; // 0 or 1 to indicate which swimlane
}

interface HorizontalBoxItem {
  id: string;
  content: string;
  color: string;
}

const App = () => {
    // Define horizontal boxes first
    const [horizontalBoxes, setHorizontalBoxes] = useState<HorizontalBoxItem[]>([
        { id: 'group1', content: 'Group 1', color: '#f0f5ff' },
        { id: 'group2', content: 'Group 2', color: '#fcffe6' },
        { id: 'group3', content: 'Group 3', color: '#feffe8' },
        { id: 'group4', content: 'Group 4', color: '#f4ffb8' },
        { id: 'group5', content: 'Group 5', color: '#e6fffb' },
    ]);
    
    // Define vertical boxes with mapping to horizontal boxes
    const [boxes, setBoxes] = useState<BoxItem[]>([
        // Group 1
        { id: 'box1-1', content: 'Item 1-1', color: '#e6f7ff', groupId: 'group1', swimlane: 0 },
        { id: 'box1-2', content: 'Item 1-2', color: '#e6f7ff', groupId: 'group1', swimlane: 0 },
        { id: 'box1-3', content: 'Item 1-3', color: '#e6f7ff', groupId: 'group1', swimlane: 0 },
        // Group 2
        { id: 'box2-1', content: 'Item 2-1', color: '#d9f7be', groupId: 'group2', swimlane: 0 },
        { id: 'box2-2', content: 'Item 2-2', color: '#d9f7be', groupId: 'group2', swimlane: 0 },
        { id: 'box2-3', content: 'Item 2-3', color: '#d9f7be', groupId: 'group2', swimlane: 0 },
        // Group 3
        { id: 'box3-1', content: 'Item 3-1', color: '#fff1f0', groupId: 'group3', swimlane: 1 },
        { id: 'box3-2', content: 'Item 3-2', color: '#fff1f0', groupId: 'group3', swimlane: 1 },
        { id: 'box3-3', content: 'Item 3-3', color: '#fff1f0', groupId: 'group3', swimlane: 1 },
        // Group 4
        { id: 'box4-1', content: 'Item 4-1', color: '#fff0f6', groupId: 'group4', swimlane: 1 },
        { id: 'box4-2', content: 'Item 4-2', color: '#fff0f6', groupId: 'group4', swimlane: 1 },
        { id: 'box4-3', content: 'Item 4-3', color: '#fff0f6', groupId: 'group4', swimlane: 1 },
        // Group 5
        { id: 'box5-1', content: 'Item 5-1', color: '#f9f0ff', groupId: 'group5', swimlane: 0 },
        { id: 'box5-2', content: 'Item 5-2', color: '#f9f0ff', groupId: 'group5', swimlane: 1 },
        { id: 'box5-3', content: 'Item 5-3', color: '#f9f0ff', groupId: 'group5', swimlane: 0 },
    ]);
    
    const [draggedBoxId, setDraggedBoxId] = useState<string | null>(null);

    // Helper function to update epic and sprint via Jira API
    const updateJiraIssueLocation = useCallback(async (issueId: string, currentBox: BoxItem, targetGroupId: string, targetSwimlane: number) => {
        const apiCalls = [];
        
        // Update epic if changed
        if (currentBox.groupId !== targetGroupId) {
            apiCalls.push(
                updateIssueEpic(issueId, targetGroupId)
                    .then(() => console.log(`Updated issue ${issueId} epic to ${targetGroupId}`))
            );
        }

        // Update sprint if changed
        if (currentBox.swimlane !== targetSwimlane) {
            const sprintId = `sprint-${targetSwimlane}`;
            apiCalls.push(
                moveIssueToSprint(sprintId, [issueId])
                    .then(() => console.log(`Moved issue ${issueId} to sprint ${sprintId}`))
            );
        }

        if (apiCalls.length > 0) {
            try {
                await Promise.all(apiCalls);
            } catch (apiError) {
                console.error('Jira API error:', apiError);
                throw apiError;
            }
        }
    }, []);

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

    // Load data from Jira on component mount
    useEffect(() => {
        const loadJiraData = async () => {
            try {
                console.log('Loading Jira data...');
                
                // Get boards first
                const boardsResponse = await getBoards();
                console.log('Boards:', boardsResponse);
                
                // Use first board for demo (you can make this configurable)
                const boardId = 'demo-board-1';
                
                // Get epics for the board
                const epicsResponse = await getEpics(boardId);
                console.log('Epics:', epicsResponse);
                
                // Get sprints for the board
                const sprintsResponse = await getSprints(boardId);
                console.log('Sprints:', sprintsResponse);
                
                // You can update your state here with real Jira data
                // For now, we'll keep the mock data and just log the API calls
                
            } catch (error) {
                console.error('Error loading Jira data:', error);
            }
        };

        loadJiraData();
    }, []);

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

                // Call Jira APIs for epic and sprint changes
                try {
                    await updateJiraIssueLocation(draggedBoxId, draggedBox, targetGroupId, targetSwimlane);

                    // Update rank/position if needed
                    if (position !== undefined) {
                        await rankIssue(draggedBoxId);
                        console.log(`Updated rank for issue ${draggedBoxId}`);
                    }
                } catch (apiError) {
                    console.error('Jira API error:', apiError);
                }
                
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
                
                setDraggedBoxId(null);
                return;
            }
                
            // Handle dropping onto column container (empty column case)
            if (targetId.startsWith('column-') && !draggedBoxId.startsWith('horizontal-')) {
                const { targetGroupId, targetSwimlane } = parseTargetId(targetId);

                // Find the dragged box for API calls
                const draggedBox = boxes.find(box => box.id === draggedBoxId);
                if (draggedBox) {
                    try {
                        await updateJiraIssueLocation(draggedBoxId, draggedBox, targetGroupId, targetSwimlane);
                    } catch (apiError) {
                        console.error('Jira API error:', apiError);
                    }
                }
                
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
                
                setDraggedBoxId(null);
                return;
            }
            
            // Handle horizontal box swapping (epic reordering)
            if (draggedBoxId.startsWith('horizontal-') && targetId.startsWith('horizontal-')) {
                const draggedGroupId = draggedBoxId.replace('horizontal-', '');
                const targetGroupId = targetId.replace('horizontal-', '');
                
                try {
                    // Call Jira API to reorder epics
                    await rankIssue(draggedGroupId);
                    console.log(`Reordered epic ${draggedGroupId}`);
                } catch (apiError) {
                    console.error('Jira API error for epic reorder:', apiError);
                }
                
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
            } else if (!targetId.startsWith('dropzone-')) {
                // Handle individual issue swapping
                const draggedBox = boxes.find(box => box.id === draggedBoxId);
                const targetBox = boxes.find(box => box.id === targetId);
                
                if (draggedBox && targetBox) {
                    try {
                        await updateJiraIssueLocation(draggedBoxId, draggedBox, targetBox.groupId!, targetBox.swimlane);

                        // Update rank for positioning
                        await rankIssue(draggedBoxId, targetId);
                        console.log(`Updated rank for issue ${draggedBoxId} relative to ${targetId}`);
                    } catch (apiError) {
                        console.error('Jira API error for issue swap:', apiError);
                    }
                }
                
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
            }
        } catch (error) {
            console.error("Error in drag and drop operation:", error);
        } finally {
            setDraggedBoxId(null);
        }
    }, [draggedBoxId, horizontalBoxes, boxes, updateJiraIssueLocation, findGroupItemIndices, insertItemInGroup, parseTargetId]);

    return (
        <div style={{ padding: '2px', maxWidth: '1200px', margin: '0 auto' }}>
            <h1>Grouped Drag and Drop Boxes</h1>
            <p>Drag any group header to move the entire column. Drag individual items to reorder within or between groups.</p>
            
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

                    {/* Swimlane 0 */}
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
                        Swimlane 0
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'row', gap: '1px' }}>
                        {horizontalBoxes.map((group) => {
                            const groupBoxes = boxes.filter(box => box.groupId === group.id);
                            const swimlane0Boxes = groupBoxes.filter(box => box.swimlane === 0);
                            return (
                                <div key={`swimlane0-column-${group.id}`} style={{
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
                                        id={`column-${group.id}-swimlane-0`}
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
                                            minHeight: swimlane0Boxes.length ? 'auto' : '100px'
                                        }}>
                                            {swimlane0Boxes.length > 0 ? (
                                                <React.Fragment key={`group-${group.id}-swimlane0-items`}>
                                                    <DroppableBox 
                                                        key={`dropzone-${group.id}-swimlane0-top`}
                                                        id={`dropzone-${group.id}-swimlane0-0`}
                                                        selected={false}
                                                        onDrop={handleDrop}
                                                    >
                                                        <div style={{ height: '8px', width: '100%' }}></div>
                                                    </DroppableBox>
                                                    {swimlane0Boxes.map((box, index) => (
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
                                                                key={`dropzone-${group.id}-swimlane0-${index+1}`}
                                                                id={`dropzone-${group.id}-swimlane0-${index+1}`}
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

                    {/* Swimlane 1 */}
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
                        Swimlane 1
                    </div>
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
