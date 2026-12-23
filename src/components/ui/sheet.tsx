"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { focusPanel, keepOpenForToasts, OVERLAY_BACKDROP } from "@/lib/overlay-styles";
import { cn } from "@potta/lib/utils";
import { Button } from "@potta/components/shadcn/button";

const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetClose = DialogPrimitive.Close;
const SheetPortal = DialogPrimitive.Portal;

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    className={cn(
      OVERLAY_BACKDROP,
      'data-[state=open]:![animation-duration:250ms] data-[state=closed]:![animation-duration:250ms]',
      className
    )}
    {...props}
    ref={ref}
  />
));
SheetOverlay.displayName = DialogPrimitive.Overlay.displayName;

const sheetVariants = {
  right:
    "inset-y-0 right-0 h-full border-l bg-white ease-out data-[state=open]:![animation-duration:250ms] data-[state=closed]:![animation-duration:250ms] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
  left:
    "inset-y-0 left-0 h-full border-r bg-white ease-out data-[state=open]:![animation-duration:250ms] data-[state=closed]:![animation-duration:250ms] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
};

/** Every sheet is half the screen (full width on phones); applied last so callers' width classes can't override it. */
const SHEET_WIDTH =
  "w-full max-w-full rounded-none sm:w-1/2 sm:max-w-[50vw]";

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  side?: "left" | "right";
  /** The cross in the corner. */
  showClose?: boolean;
}

const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  SheetContentProps
>(({ side = "right", className, children, showClose = true, onInteractOutside, ...props }, ref) => (
  <SheetPortal>
    <SheetOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed z-[110] flex h-full flex-col bg-white p-6 shadow-lg outline-none",
        sheetVariants[side],
        className,
        SHEET_WIDTH
      )}
      onOpenAutoFocus={focusPanel}
      onInteractOutside={(event) => {
        keepOpenForToasts(event);
        onInteractOutside?.(event);
      }}
      {...props}
    >
      {showClose ? (
        <DialogPrimitive.Close className="absolute right-4 top-4 z-10 rounded-[2px] opacity-70 hover:opacity-100">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
      ) : null}
      {children}
    </DialogPrimitive.Content>
  </SheetPortal>
));
SheetContent.displayName = DialogPrimitive.Content.displayName;

const SheetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex shrink-0 flex-col space-y-1.5 text-left", className)}
    {...props}
  />
);

const SheetFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "mt-auto flex shrink-0 items-center justify-end gap-2 pt-6",
      className
    )}
    {...props}
  />
);

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-medium tracking-tight text-foreground",
      className
    )}
    {...props}
  />
));
SheetTitle.displayName = DialogPrimitive.Title.displayName;

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
SheetDescription.displayName = DialogPrimitive.Description.displayName;

interface CustomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  heading: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  side?: "left" | "right";
  footer?: React.ReactNode;
  cancelText?: string;
  confirmText?: string;
  onCancel?: () => void;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
}

function CustomSheet({
  open,
  onOpenChange,
  heading,
  description,
  children,
  side = "right",
  footer,
  cancelText = "Cancel",
  confirmText = "Save",
  onCancel,
  onConfirm,
  confirmDisabled = false,
}: CustomSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={side} className="bg-white">
        <SheetHeader>
          <SheetTitle>{heading}</SheetTitle>
          {description ? (
            <SheetDescription>{description}</SheetDescription>
          ) : null}
        </SheetHeader>

        <div className="mt-6 min-h-0 flex-1 overflow-y-auto bg-white">
          {children}
        </div>

        <SheetFooter>
          {footer ?? (
            <>
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  if (onCancel) {
                    onCancel();
                  } else {
                    onOpenChange(false);
                  }
                }}
              >
                {cancelText}
              </Button>
              <Button
                type="button"
                onClick={onConfirm}
                disabled={confirmDisabled}
              >
                {confirmText}
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  CustomSheet,
};
