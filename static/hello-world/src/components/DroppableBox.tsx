import { useState, useCallback, useRef } from 'react';
import { useDroppable } from '@progress/kendo-react-common';

interface DroppableBoxProps {
    children?: React.ReactNode;
    selected: boolean;
    id: string;
    onDrop: (id: string) => void;
    onCreateNew?: (targetId: string) => void;
}

export const DroppableBox = (props: DroppableBoxProps) => {
    const { id, onDrop, onCreateNew } = props;
    const element = useRef<HTMLDivElement>(null);
    const [isInside, setIsInside] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    const handleDragEnter = useCallback(() => {
        setIsInside(true);
    }, []);

    const handleDragLeave = useCallback(() => {
        setIsInside(false);
    }, []);

    const handleDrop = useCallback(() => {
        setIsInside(false); // Reset the isInside state when drop occurs
        onDrop(id);
    }, [onDrop, id]);

    const handleClick = useCallback(() => {
        if (onCreateNew && (id.startsWith('dropzone-') || id.startsWith('epic-dropzone-'))) {
            if (id.startsWith('epic-dropzone-')) {
                // Handle epic dropzone clicks
                const parts = id.split('-');
                if (parts.length >= 3) {
                    const position = parseInt(parts[2]);
                    console.log(`Create new epic at position ${position} in epic dropzone ${id}`);
                    onCreateNew(id);
                }
            } else {
                // Handle story dropzone clicks (existing logic)
                const parts = id.split('-');
                if (parts.length >= 4) {
                    const position = parseInt(parts[parts.length - 1]);
                    console.log(`Create new item at position ${position} in dropzone ${id}`);
                    console.log(`Position context: before issue at index ${position}, after issue at index ${position - 1}`);
                    onCreateNew(id);
                }
            }
        }
    }, [onCreateNew, id]);

    useDroppable(element, {
        onDragEnter: handleDragEnter,
        onDragLeave: handleDragLeave,
        onDrop: handleDrop,
        onDragOver: () => {
            // Ensure isInside is true during dragover
            setIsInside(true);
        }
    });
    
    // Check if this is a drop zone
    const isDropZone = id.startsWith('dropzone-');
    const isEpicDropZone = id.startsWith('epic-dropzone-');
    const isHorizontalBox = id.startsWith('horizontal-');

    // Special styling for epic drop zones (vertical)
    if (isEpicDropZone) {
        return (
            <div
                ref={element}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={handleClick}
                style={{
                    padding: 0,
                    position: 'relative',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: '20px', // Larger interaction area for better sensitivity
                    minHeight: '100%',
                    borderWidth: '0px',
                    borderStyle: 'solid',
                    borderRadius: '0px',
                    borderColor: 'transparent',
                    backgroundColor: 'transparent',
                    transition: 'all 0.15s ease-in-out',
                    cursor: isHovered ? 'pointer' : 'default'
                }}
            >
                {props.children}
                {/* Show thin blue line indicator when dragging over - vertical line for epics */}
                <div style={{
                    position: 'absolute',
                    top: '0',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: isInside ? '#1890ff' : 'rgba(24, 144, 255, 0.1)',
                    width: isInside ? '4px' : '1px',
                    height: '100%',
                    borderRadius: '1px',
                    transition: 'all 0.15s ease-in-out'
                }} />
                {/* Plus symbol on hover */}
                {isHovered && (
                    <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        backgroundColor: '#1890ff',
                        color: 'white',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        zIndex: 1000,
                        boxShadow: '0 2px 8px rgba(24, 144, 255, 0.3)',
                        transition: 'all 0.15s ease-in-out'
                    }}>
                        +
                    </div>
                )}
            </div>
        );
    }

    // Special styling for drop zones
    if (isDropZone) {
        return (
            <div
                ref={element}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={handleClick}
                style={{
                    padding: 0,
                    position: 'relative',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: '100%',
                    minHeight: '20px', // Larger interaction area for better sensitivity
                    borderWidth: '0px',
                    borderStyle: 'solid',
                    borderRadius: '0px',
                    borderColor: 'transparent',
                    backgroundColor: 'transparent',
                    transition: 'all 0.15s ease-in-out',
                    cursor: isHovered ? 'pointer' : 'default'
                }}
            >
                {props.children}
                {/* Show thin blue line indicator when dragging over - always present but thin */}
                <div style={{
                    position: 'absolute',
                    left: '0',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    backgroundColor: isInside ? '#1890ff' : 'rgba(24, 144, 255, 0.1)',
                    height: isInside ? '4px' : '1px',
                    width: '100%',
                    borderRadius: '1px',
                    transition: 'all 0.15s ease-in-out'
                }} />
                {/* Plus symbol on hover */}
                {isHovered && (
                    <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        backgroundColor: '#1890ff',
                        color: 'white',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        zIndex: 1000,
                        boxShadow: '0 2px 8px rgba(24, 144, 255, 0.3)',
                        transition: 'all 0.15s ease-in-out'
                    }}>
                        +
                    </div>
                )}
            </div>
        );
    }

    // Regular droppable box
    return (
        <div
            ref={element}
            style={{
                padding: 0,
                position: 'relative',
                display: 'block',
                width: '100%',
                minHeight: '60px',
                borderWidth: '3px',
                borderStyle: 'solid',
                borderRadius: '5px',
                borderColor: (isInside && !isHorizontalBox) ? '#1890ff' : props.selected ? '#52c41a' : 'transparent',
                boxShadow: (isInside && !isHorizontalBox) ? '0 0 8px rgba(24, 144, 255, 0.5)' : 'none',
                transition: 'all 0.2s ease-in-out'
            }}
        >
            {props.children || 'Drop Here'}
        </div>
    );
};
