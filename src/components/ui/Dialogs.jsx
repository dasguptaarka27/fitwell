import { useState } from 'react';
import Sheet from './Sheet';
import Button from './Button';
import Input, { TextArea } from './Input';
import { FormError } from './States';

/*
 * ConfirmDialog — replaces window.confirm (blocked in embedded hosts).
 * Async `onConfirm`: shows loading, keeps the dialog open on error.
 * `typeToConfirm` requires typing a word (e.g. DELETE) for destructive actions.
 * `reason` adds an optional free-text field passed to onConfirm.
 */
export function ConfirmDialog({ open, onClose, title, body, confirmLabel = 'Confirm', tone = 'primary', onConfirm, typeToConfirm, reason, children, cancelLabel = 'Keep it' }) {
  const [typed, setTyped] = useState('');
  const [text, setText] = useState('');
  const [state, setState] = useState({ loading: false, error: null });
  const close = () => {
    if (state.loading) return;
    setTyped('');
    setText('');
    setState({ loading: false, error: null });
    onClose();
  };
  const confirm = async () => {
    setState({ loading: true, error: null });
    try {
      await onConfirm(text);
      setState({ loading: false, error: null });
      setTyped('');
      setText('');
      onClose();
    } catch (error) {
      setState({ loading: false, error });
    }
  };
  const blocked = typeToConfirm && typed !== typeToConfirm;
  return (
    <Sheet
      open={open}
      onClose={close}
      width="lg:w-[480px]"
      labelledBy="confirm-title"
      footer={
        <div className="flex flex-col-reverse gap-2.5 lg:flex-row lg:justify-end">
          <Button variant="secondary" onClick={close} disabled={state.loading}>
            {cancelLabel}
          </Button>
          <Button
            onClick={confirm}
            loading={state.loading}
            disabled={blocked}
            variant={tone === 'danger' ? 'danger' : 'primary'}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pb-1">
        <h2 id="confirm-title" className="t-h2 text-primary">
          {title}
        </h2>
        {body && <div className="t-body text-secondary">{body}</div>}
        {children}
        {reason && <TextArea value={text} onChange={setText} rows={2} placeholder={reason} label={reason} />}
        {typeToConfirm && <Input label={`Type ${typeToConfirm} to confirm`} value={typed} onChange={setTyped} autoComplete="off" />}
        <FormError error={state.error} />
      </div>
    </Sheet>
  );
}

/** Small helper hook: const [dlg, open] = useConfirm(); … {dlg} */
export function useDialog() {
  const [cfg, setCfg] = useState(null);
  const node = cfg ? <ConfirmDialog open onClose={() => setCfg(null)} {...cfg} /> : null;
  return [node, setCfg];
}
