import { RefObject, useCallback, useRef } from 'react';
import { set } from '~/utils/dom';

export default function Touchable({ children }: { children: React.ReactNode }): JSX.Element {
  const ref: RefObject<HTMLDivElement> = useRef<HTMLDivElement>(null);

  const onStart = useCallback(() => {
    set(ref.current, { opacity: '0.6' });
  }, []);
  const onEnd = useCallback(() => {
    set(ref.current, { opacity: '1' });
  }, []);

  return (
    <div
      ref={ref}
      onTouchStart={onStart}
      onMouseDown={onStart}
      onTouchEnd={onEnd}
      onTouchCancel={onEnd}
      onMouseUp={onEnd}
    >
      {children}
    </div>
  );
}
