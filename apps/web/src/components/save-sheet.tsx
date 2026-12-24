import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { accessKey, openFile, saveToDevice, type FileAccess } from "../files.ts";
import { basename, byteSize, isolate, messageOf } from "../format.ts";
import { ModalCard, PickerHeader } from "./ui.tsx";

/** Past this, opening the sheet alone should not pull the bytes onto a phone. */
const PREFETCH_LIMIT_BYTES = 25 * 1024 * 1024;

type Transfer =
  | { stage: "checking" }
  | { stage: "large"; size: number }
  | { stage: "fetching"; size: number | null }
  | { stage: "ready"; file: File }
  | { stage: "failed"; message: string };

/**
 * Copying a file from the machine to this device.
 *
 * The bytes are fetched before the Save tap and handed over on it: the share
 * sheet only opens from a tap, and one that waited on the network first no
 * longer counts as one. A large file waits for a Fetch tap of its own.
 */
export function SaveSheet({ access, path, onClose }: {
  access: FileAccess;
  path: string;
  onClose: () => void;
}) {
  const [fetchLarge, setFetchLarge] = useState(false);
  const transfer = useTransfer(access, path, fetchLarge);
  const [saveError, setSaveError] = useState<string | null>(null);

  function save(file: File) {
    saveToDevice(file)
      .then(onClose)
      .catch((cause: unknown) => setSaveError(`Could not save it: ${messageOf(cause)}`));
  }

  const error = transfer.stage === "failed" ? transfer.message : saveError;
  return createPortal(
    <ModalCard className="picker save-file" overlay>
      <PickerHeader title="Save to device" onCancel={onClose} />
      <div className="save-file-name">
        <p className="line tail">{isolate(basename(path))}</p>
        <p className="muted">{progressOf(transfer)}</p>
      </div>
      {error ? <p className="banner error">{error}</p> : null}
      <div className="row">
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        {transfer.stage === "large" ? (
          <button type="button" className="primary" onClick={() => setFetchLarge(true)}>
            Fetch
          </button>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={transfer.stage !== "ready"}
            onClick={() => transfer.stage === "ready" && save(transfer.file)}
          >
            Save
          </button>
        )}
      </div>
    </ModalCard>,
    document.body,
  );
}

function progressOf(transfer: Transfer): string {
  switch (transfer.stage) {
    case "checking":
      return "Checking…";
    case "large":
      return `${byteSize(transfer.size)}, fetched only when you ask`;
    case "fetching":
      return transfer.size === null ? "Fetching…" : `Fetching ${byteSize(transfer.size)}…`;
    case "ready":
      return byteSize(transfer.file.size);
    case "failed":
      return "";
  }
}

/**
 * Fetches the file the sheet is for, stopping at the headers when it is too
 * large to fetch unasked. Closing the sheet drops the transfer.
 */
function useTransfer(access: FileAccess, path: string, fetchLarge: boolean): Transfer {
  const [transfer, setTransfer] = useState<Transfer>({ stage: "checking" });
  const at = useRef(access);
  at.current = access;
  const key = accessKey(access);

  useEffect(() => {
    const controller = new AbortController();
    const report = (next: Transfer) => {
      if (!controller.signal.aborted) setTransfer(next);
    };
    report({ stage: "checking" });
    void (async () => {
      try {
        const incoming = await openFile(at.current, path, controller.signal);
        if (!fetchLarge && isLarge(incoming.size)) {
          report({ stage: "large", size: incoming.size });
          controller.abort();
          return;
        }
        report({ stage: "fetching", size: incoming.size });
        report({ stage: "ready", file: await incoming.read() });
      } catch (cause) {
        report({ stage: "failed", message: `Could not read it: ${messageOf(cause)}` });
      }
    })();
    return () => controller.abort();
  }, [key, path, fetchLarge]);

  return transfer;
}

function isLarge(size: number | null): size is number {
  return size !== null && size > PREFETCH_LIMIT_BYTES;
}
