import { useNavigate } from '@tanstack/react-router';
import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { createExportFile, replaceAllData } from '../../data/backup';
import { formatBackupCounts, MAX_BACKUP_BYTES, parseBackup, type Backup } from '../../lib/backup';
import styles from './DataSection.module.css';

/** A file that passed validation and waits for the user to confirm the import. */
type PendingImport = { fileName: string; backup: Backup };

/** The line under the buttons: what just happened, or why an import was refused. */
type Message = { kind: 'success' | 'error'; text: string };

/** Starts a download of `text` as a file, without a server: a temporary link to an in-memory Blob. */
function downloadFile(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Some browsers start reading the Blob after click() returns; free it a little later.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * "Data" (R16, D-30): Export downloads every list and item as a JSON file; Import reads such a
 * file, checks it, asks for confirmation in a dialog, then replaces all data on this device.
 * An invalid file shows why and changes nothing.
 */
export function DataSection() {
  const navigate = useNavigate();
  const labelId = useId();
  const dialogTitleId = useId();
  const dialogTextId = useId();
  // Refs give access to DOM elements, like Angular's @ViewChild: the hidden file input is opened
  // from the Import button, and the dialog is opened with its own DOM method.
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  // True while Replace is writing: the dialog can't be closed then, so "Cancel" never pretends
  // to stop an import that's already running.
  const [importing, setImporting] = useState(false);

  // A modal <dialog> opens only through showModal(), a DOM method React can't call for us, so an
  // effect keeps the dialog in step with the `pending` state.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (pending !== null && !dialog.open) {
      dialog.showModal();
      // Cancel gets the focus, so a stray Enter doesn't replace anything.
      cancelRef.current?.focus();
    }
    if (pending === null && dialog.open) dialog.close();
  }, [pending]);

  async function handleExport() {
    setMessage(null);
    try {
      const file = await createExportFile();
      downloadFile(file.fileName, file.text);
      setMessage({
        kind: 'success',
        text: `Exported ${formatBackupCounts(file.listCount, file.itemCount)}.`,
      });
    } catch {
      setMessage({ kind: 'error', text: 'Couldn’t export. Please try again.' });
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clear the input, so picking the same file again fires another change.
    event.target.value = '';
    if (file === undefined) return;
    setMessage(null);

    const refuse = (reason: string) =>
      setMessage({
        kind: 'error',
        text: `Can’t import ${file.name}. ${reason} Nothing was changed.`,
      });
    if (file.size > MAX_BACKUP_BYTES) return refuse('The file is too big.');
    let text: string;
    try {
      text = await file.text();
    } catch {
      return refuse('The file couldn’t be read.');
    }
    const result = parseBackup(text);
    if (!result.ok) return refuse(result.error);
    setPending({ fileName: file.name, backup: result.backup });
  }

  async function handleReplace() {
    if (pending === null || importing) return;
    const { lists, items } = pending.backup;
    setImporting(true);
    try {
      await replaceAllData(pending.backup);
    } catch {
      setImporting(false);
      setPending(null);
      setMessage({
        kind: 'error',
        text: 'Couldn’t import: the browser’s storage is full or blocked.',
      });
      return;
    }
    setImporting(false);
    setPending(null);
    setMessage({
      kind: 'success',
      text: `Imported ${formatBackupCounts(lists.length, items.length)}.`,
    });
    // The open list may not exist any more; All lists shows what was imported (the sidebar's
    // "Pick a list" on a wide screen).
    await navigate({ to: '/lists' });
  }

  return (
    <section className={styles.section} aria-labelledby={labelId}>
      <h2 id={labelId} className={styles.label}>
        Data
      </h2>
      <div className={styles.buttons}>
        <button type="button" className={styles.button} onClick={handleExport}>
          <svg {...iconProps}>
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          Export
        </button>
        <button
          type="button"
          className={styles.button}
          onClick={() => fileInputRef.current?.click()}
        >
          <svg {...iconProps}>
            <path d="M12 15V4M7 9l5-5 5 5M5 20h14" />
          </svg>
          Import
        </button>
      </div>
      {/* The native file picker, opened by the Import button. Hidden, so it isn't in the Tab order. */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={handleFileChange}
        aria-label="Import file"
      />

      {/* A live region announces the result; an error interrupts (alert), success waits (status). */}
      {message !== null && (
        <p
          key={message.text}
          role={message.kind === 'error' ? 'alert' : 'status'}
          className={message.kind === 'error' ? styles.error : styles.success}
        >
          {message.text}
        </p>
      )}

      {/*
        Escape and Cancel close it (the `close` event clears `pending`); nothing is changed.
        A portal renders the dialog at the end of <body>, outside this section: one of the two
        Data sections is always inside a `display: none` wrapper (phone vs wide screen), and an
        open modal dialog there would vanish on a resize or rotation while the page stayed inert.
        React events and state work as if it were still here.
      */}
      {createPortal(
        <dialog
          ref={dialogRef}
          className={styles.dialog}
          aria-labelledby={dialogTitleId}
          aria-describedby={dialogTextId}
          onClose={() => setPending(null)}
          onCancel={(event) => {
            // Escape while the import is running: keep the dialog open until it's done.
            if (importing) event.preventDefault();
          }}
        >
          {pending !== null && (
            <>
              <h2 id={dialogTitleId} className={styles.dialogTitle}>
                Replace all lists?
              </h2>
              <p id={dialogTextId} className={styles.dialogText}>
                This replaces all lists on this device with the{' '}
                {formatBackupCounts(pending.backup.lists.length, pending.backup.items.length)} in{' '}
                {pending.fileName}. It can’t be undone.
              </p>
              <div className={styles.dialogButtons}>
                <button
                  ref={cancelRef}
                  type="button"
                  className={styles.button}
                  disabled={importing}
                  onClick={() => setPending(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={importing}
                  onClick={handleReplace}
                >
                  Replace
                </button>
              </div>
            </>
          )}
        </dialog>,
        document.body,
      )}
    </section>
  );
}

const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;
