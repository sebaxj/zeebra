import { useEffect, useRef } from 'react';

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
}

export default function Dialog({ open, children, onClose, className }: DialogProps): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) {
      ref.current?.showModal();
      document.body.style.setProperty('overflow', 'hidden');
    } else {
      ref.current?.close();
      document.body.style.removeProperty('overflow');
    }
  }, [open]);

  return (
    <dialog
      className={className}
      ref={ref}
      onClick={(e) => ref.current && !isClickInsideRectangle(e, ref.current) && onClose()}
    >
      {children}
    </dialog>
  );
}
