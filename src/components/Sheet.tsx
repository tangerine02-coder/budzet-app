import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button, IconButton } from './ui';

/**
 * Natywny <dialog> otwierany przez showModal(): pułapka fokusu, Esc i gest „wstecz”
 * działają z przeglądarki. closedby="any" daje zamykanie kliknięciem w tło;
 * tam, gdzie atrybut nie jest obsługiwany, robi to zapasowy handler poniżej.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d || 'closedBy' in HTMLDialogElement.prototype) return;
    const onClick = (e: MouseEvent) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
      if (!inside) d.close();
    };
    d.addEventListener('click', onClick);
    return () => d.removeEventListener('click', onClick);
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as object)}
      onClose={onClose}
    >
      {open && (
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-1">
            <h2 id={titleId} className="display text-xl font-semibold tracking-tight">
              {title}
            </h2>
            <IconButton label="Zamknij" onClick={onClose} className="-mr-2 text-muted">
              <X size={20} />
            </IconButton>
          </div>
          <div className="overflow-y-auto px-5 pt-2 pb-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

export function ConfirmSheet({
  open,
  onClose,
  title,
  text,
  confirmLabel,
  onConfirm,
  danger,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  text: ReactNode;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  danger?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="flex flex-col gap-5">
        <div className="text-muted">{text}</div>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button
            variant={danger ? 'danger' : 'primary'}
            block
            onClick={async () => {
              await onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
          <Button variant="ghost" block onClick={onClose}>
            Anuluj
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
