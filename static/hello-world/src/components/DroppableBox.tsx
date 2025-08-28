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
                    padding: isInside ? '2px 2px' : '1px 1px',
                    position: 'relative',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: '100%',
                    minHeight: isInside ? '20px' : '12px',
                    borderWidth: isInside ? '2px' : '0px',
                    borderStyle: 'dashed',
                    borderRadius: '4px',
                    borderColor: isInside ? '#1890ff' : 'transparent',
                    backgroundColor: isInside ? 'rgba(24, 144, 255, 0.1)' : 'transparent',
                    transition: 'all 0.2s ease-in-out'
                }}
            >
                {props.children}
                {isInside && (
                    <div style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        transform: 'translate(-50%, -50%)',
                        backgroundColor: '#1890ff',
                        height: '6px',
                        width: '60%',
                        borderRadius: '3px'
                    }} />
                )}
            </div>
        );
    }

    // Regular droppable box
    return (
        <div
            ref={element}
            style={{
                padding: 1,
                position: 'relative',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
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
