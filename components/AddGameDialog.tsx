"use client";

import { useEffect, useRef } from "react";
import { GameForm } from "./GameForm";

type Props = {
  knownNames: string[];
  onSaved: () => Promise<void>;
  onClose: () => void;
};

export function AddGameDialog({ knownNames, onSaved, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="新增對局"
      className="session-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-5 text-stone-900 shadow-2xl backdrop:bg-stone-950/50 backdrop:backdrop-blur-[2px] dark:bg-stone-900 dark:text-stone-100"
    >
      <h2 className="mb-4 text-2xl font-bold">新增對局</h2>
      <GameForm
        knownNames={knownNames}
        onSaved={async () => {
          await onSaved();
          dialogRef.current?.close();
        }}
        onCancel={() => dialogRef.current?.close()}
      />
    </dialog>
  );
}
