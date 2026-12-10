"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SiteDialogRequest {
  title: string;
  message: string;
  kind: "alert" | "confirm";
  resolve: (confirmed: boolean) => void;
}

interface SiteDialogContextValue {
  showAlert: (message: string, title?: string) => Promise<void>;
  showConfirm: (message: string, title?: string) => Promise<boolean>;
}

const SiteDialogContext = createContext<SiteDialogContextValue | null>(null);

export function SiteDialogProvider({ children }: { children: ReactNode }) {
  const [activeDialog, setActiveDialog] = useState<SiteDialogRequest | null>(
    null,
  );
  const activeDialogRef = useRef<SiteDialogRequest | null>(null);
  const dialogQueueRef = useRef<SiteDialogRequest[]>([]);

  const enqueueDialog = useCallback(
    (
      kind: SiteDialogRequest["kind"],
      message: string,
      title: string,
    ): Promise<boolean> =>
      new Promise((resolve) => {
        const request: SiteDialogRequest = {
          title,
          message,
          kind,
          resolve,
        };

        if (activeDialogRef.current) {
          dialogQueueRef.current.push(request);
        } else {
          activeDialogRef.current = request;
          setActiveDialog(request);
        }
      }),
    [],
  );

  const showAlert = useCallback(
    async (message: string, title = "Informasi") => {
      await enqueueDialog("alert", message, title);
    },
    [enqueueDialog],
  );

  const showConfirm = useCallback(
    (message: string, title = "Konfirmasi") =>
      enqueueDialog("confirm", message, title),
    [enqueueDialog],
  );

  const contextValue = useMemo(
    () => ({ showAlert, showConfirm }),
    [showAlert, showConfirm],
  );

  const closeDialog = (confirmed: boolean) => {
    const currentDialog = activeDialogRef.current;
    if (!currentDialog) return;

    currentDialog.resolve(confirmed);
    const nextDialog = dialogQueueRef.current.shift() ?? null;
    activeDialogRef.current = nextDialog;
    setActiveDialog(nextDialog);
  };

  const isConfirm = activeDialog?.kind === "confirm";

  return (
    <SiteDialogContext.Provider value={contextValue}>
      {children}
      <Dialog
        open={activeDialog !== null}
        onOpenChange={(open) => {
          if (!open) closeDialog(false);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        >
          <DialogHeader className="space-y-3">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                  isConfirm
                    ? "border-amber-200 bg-amber-50 text-amber-600"
                    : "border-indigo-200 bg-indigo-50 text-indigo-600"
                }`}
              >
                {isConfirm ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <Info className="h-5 w-5" />
                )}
              </div>
              <div className="space-y-1 text-left">
                <DialogTitle className="text-lg font-bold text-slate-900">
                  {activeDialog?.title}
                </DialogTitle>
                <DialogDescription className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {activeDialog?.message}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2">
            {isConfirm && (
              <Button
                type="button"
                variant="outline"
                onClick={() => closeDialog(false)}
                className="h-10 rounded-xl px-4 text-xs font-semibold"
              >
                Batal
              </Button>
            )}
            <Button
              type="button"
              onClick={() => closeDialog(true)}
              className="h-10 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700"
            >
              {isConfirm ? "Ya, lanjutkan" : "Mengerti"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SiteDialogContext.Provider>
  );
}

export function useSiteDialog() {
  const context = useContext(SiteDialogContext);
  if (!context) {
    throw new Error("useSiteDialog harus digunakan di dalam SiteDialogProvider.");
  }
  return context;
}
