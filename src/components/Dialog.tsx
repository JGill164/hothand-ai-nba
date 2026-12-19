import { useLayoutEffect, useRef, type ReactNode } from 'react';

interface Props {
  label: string;
  children: ReactNode;
  close: () => void;
  className?: string;
  id?: string;
}

// Native modals keep tab focus in the foreground and restore the trigger on close.
export function Dialog({ label, children, close, className, id }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    node.showModal();
    node.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    return () => node.close();
  }, []);
  return (
    <dialog
      id={id}
      className={className}
      aria-label={label}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {children}
    </dialog>
  );
}
