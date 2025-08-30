import { useState, useCallback, useRef } from 'react';
import { useDroppable } from '@progress/kendo-react-common';

interface DroppableBoxProps {
    children?: React.ReactNode;
    selected: boolean;
    id: string;
    onDrop: (id: string) => void;
}

export const DroppableBox = (props: DroppableBoxProps) => {
    const { id, onDrop } = props;
    const element = useRef<HTMLDivElement>(null);
    const [isInside, setIsInside] = useState(false);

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

    // Special styling for drop zones
    if (isDropZone) {
        return (
            <div
                ref={element}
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
                    transition: 'all 0.15s ease-in-out'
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
                borderColor: isInside ? '#1890ff' : props.selected ? '#52c41a' : 'transparent',
                boxShadow: isInside ? '0 0 8px rgba(24, 144, 255, 0.5)' : 'none',
                transition: 'all 0.2s ease-in-out'
            }}
        >
            {props.children || 'Drop Here'}
        </div>
    );
};
