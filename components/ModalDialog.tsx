"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * 目前時間，每秒更新一次，用來顯示倒數。
 * onMount 會在畫面出現時執行一次（例如載入資料）
 */
export function useNow(onMount?: () => void) {
  const [now, setNow] = useState(() => Date.now());
  const onMountRef = useRef(onMount);
  useEffect(() => {
    onMountRef.current?.();
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

type Props = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
};

/**
 * 置中的對話框，附標題與關閉按鈕；出現時自動開啟，關閉後呼叫 onClose。
 * 用 portal 直接放到 <body> 底下：開啟按鈕可能在 <p> 這類標籤裡，
 * 對話框若跟著放進去，會變成 <p> 包 <h2> 的不合法 HTML
 * 只在按下按鈕後才會出現（不會在伺服器端產生），所以可以直接使用 document
 */
export function ModalDialog({ title, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={title}
      className="session-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-5 text-stone-900 shadow-2xl backdrop:bg-stone-950/50 backdrop:backdrop-blur-[2px] dark:bg-stone-900 dark:text-stone-100"
    >
      <header className="mb-1 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{title}</h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="關閉"
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-xl leading-none text-stone-400 hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100"
        >
          ×
        </button>
      </header>
      {children}
    </dialog>,
    document.body,
  );
}
