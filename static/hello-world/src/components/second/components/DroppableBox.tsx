import { useState, useCallback, useRef } from 'react';
import { useDroppable } from '@progress/kendo-react-common';

interface DroppableBoxProps {
    children?: React.ReactNode;
    selected: boolean;
    id: string;
    onDrop: (id: string) => void;
    index?: number;
}

export const DroppableBox = (props: DroppableBoxProps) => {
    const { children, selected, onDrop } = props;
    const element = useRef<HTMLDivElement>(null);
    const [isInside, setIsInside] = useState(false);

    const handleDragEnter = useCallback(() => {
        setIsInside(true);
    }, []);

    const handleDragLeave = useCallback(() => {
        setIsInside(false);
    }, []);

    const handleDrop = useCallback(() => {
        // Find the element that's currently being dragged
        const draggedElement = document.querySelector('[data-dragging-id]') as HTMLElement;
        if (draggedElement) {
            const draggedId = draggedElement.getAttribute('data-dragging-id');
            if (draggedId) {
                onDrop(draggedId);
            }
        }
    }, [onDrop]);

    useDroppable(element, {
        onDragEnter: handleDragEnter,
        onDragLeave: handleDragLeave,
        onDrop: handleDrop
    });

    return (
        <div
            ref={element}
            style={{
                padding: 10,
                position: 'relative',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                width: '150',
                height: '100%',
                borderWidth: '3px',
                borderStyle: 'solid',
                borderRadius: '5px',
                borderColor: !selected && isInside ? 'orange' : 'lightgray',
                transition: 'border-color .2s ease-in-out'
            }}
        >
            {children || 'Drop Here'}
        </div>
    );
};
