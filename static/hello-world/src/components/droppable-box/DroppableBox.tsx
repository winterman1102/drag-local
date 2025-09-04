import { useState, useCallback, useRef } from 'react';
import { useDroppable } from '@progress/kendo-react-common';
import './DroppableBox.scss';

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

    const handleClick = useCallback(() => {
        // Plus icon and create new functionality removed
    }, []);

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

    // Special styling for epic drop zones (vertical)
    if (isEpicDropZone) {
        return (
            <div
                ref={element}
                onClick={handleClick}
                className="droppable-box__epic-dropzone"
            >
                {props.children}
                {/* Show blue line indicator only when dragging over - vertical line for epics */}
                {isInside && (
                    <div className="droppable-box__indicator-vertical" />
                )}
            </div>
        );
    }

    // Special styling for drop zones
    if (isDropZone) {
        return (
            <div
                ref={element}
                onClick={handleClick}
                className="droppable-box__dropzone"
            >
                {props.children}
                {/* Show blue line indicator only when dragging over - horizontal line for stories */}
                {isInside && (
                    <div className="droppable-box__indicator-horizontal" />
                )}
            </div>
        );
    }

    // Regular droppable box
    return (
        <div
            ref={element}
            className="droppable-box"
        >
            {props.children || 'Drop Here'}
        </div>
    );
};
