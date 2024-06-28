import { useEffect, useRef } from 'react';
import { set, unset } from '~/utils/dom';

function isClickInsideRectangle(
  e: React.MouseEvent<HTMLDialogElement, MouseEvent>,
  element: HTMLElement,
): boolean {
  const r = element.getBoundingClientRect();

  return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
}

interface DialogProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export default function Dialog({
  open,
  children,
  onClose,
  className,
  style,
}: DialogProps): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) {
      ref.current?.showModal();
      set(document.body, { overflow: 'hidden' });
    } else {
      ref.current?.close();
      unset(document.body, 'overflow');
    }
  }, [open]);

  return (
    <dialog
      className={className}
      style={style}
      ref={ref}
      onClick={(e) => ref.current && !isClickInsideRectangle(e, ref.current) && onClose()}
    >
      {children}
    </dialog>
  );
}
