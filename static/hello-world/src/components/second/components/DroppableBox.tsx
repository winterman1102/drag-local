import { useState, useCallback, useRef } from 'react';
import { useDroppable } from '@progress/kendo-react-common';

interface DroppableBoxProps {
    children?: React.ReactNode;
    selected: boolean;
    id: string;
    onDrop: (id: string) => void;
}

export const DroppableBox = (props: DroppableBoxProps) => {
    const element = useRef<HTMLDivElement>(null);
    const [isInside, setIsInside] = useState(false);

    const handleDragEnter = useCallback(() => {
        setIsInside(true);
    }, []);

    const handleDragLeave = useCallback(() => {
        setIsInside(false);
    }, []);

    const handleDrop = useCallback(() => {
        props.onDrop(props.id);
    }, [props.onDrop, props.id]);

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
                borderColor: !props.selected && isInside ? 'orange' : 'lightgray',
                transition: 'border-color .2s ease-in-out'
            }}
        >
            {props.children || 'Drop Here'}
        </div>
    );
};
