import { useState, useCallback, useRef } from 'react';
import { Button, ButtonHandle } from '@progress/kendo-react-buttons';
import { useDraggable, Icon, NormalizedDragEvent } from '@progress/kendo-react-common';

interface DraggableButtonProps {
    id?: string;
    label?: string;
    color?: string;
    fullWidth?: boolean;
    [key: string]: any;
}

export const DraggableButton = (props: DraggableButtonProps) => {
    const { id, label, color = 'primary', fullWidth = false, ...otherProps } = props;
    const [pressed, setPressed] = useState<boolean>(false);
    const [dragged, setDragged] = useState<boolean>(false);
    const [initial, setInitial] = useState<{ x: number; y: number } | null>(null);
    const button = useRef<ButtonHandle | null>(null);

    const handlePress = useCallback(() => {
        setPressed(true);
    }, []);

    const handleDragStart = useCallback((event: NormalizedDragEvent) => {
        setDragged(true);
        setInitial({ x: event.clientX, y: event.clientY });
        
        // Store the dragged ID in a data attribute or global state
        if (button.current?.element && id) {
            button.current.element.setAttribute('data-dragging-id', id);
        }
    }, [id]);

    const handleDrag = useCallback(
        (event: NormalizedDragEvent) => {
            if (!button.current || !button.current.element || !initial) {
                return;
            }
            const transform = `translate(${event.clientX - initial.x}px, ${event.clientY - initial.y}px)`;

            button.current.element.style.transition = 'none';
            button.current.element.style.transform = transform;
        },
        [initial]
    );

    const handleDragEnd = useCallback(() => {
        if (!button.current || !button.current.element) {
            return;
        }

        button.current.element.style.transition = 'transform .3s ease-in-out';
        button.current.element.style.transform = '';
        
        // Clean up the dragging ID
        button.current.element.removeAttribute('data-dragging-id');

        setDragged(false);
        setInitial(null);
    }, []);

    const handleRelease = useCallback(() => {
        setPressed(false);
    }, []);

    useDraggable(button, {
        onPress: handlePress,
        onDragStart: handleDragStart,
        onDrag: handleDrag,
        onDragEnd: handleDragEnd,
        onRelease: handleRelease
    });

    return (
        <Button 
            {...otherProps} 
            style={{ 
                position: fullWidth ? 'static' : 'absolute',
                width: fullWidth ? '100%' : 'auto',
                height: fullWidth ? '100%' : 'auto',
                zIndex: dragged ? 1000 : 10
            }} 
            ref={button} 
            themeColor={color as any}
            data-drag-id={id}
        >
            <Icon name="move" size="medium" />
            {label || (pressed ? (dragged ? 'Drop Me!' : 'Drag Me!') : 'Press Me!')}
        </Button>
    );
};
