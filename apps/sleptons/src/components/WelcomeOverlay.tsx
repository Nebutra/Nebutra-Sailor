"use client";

import { ArrowRight, Sparkles } from "@nebutra/icons";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@nebutra/ui/primitives";
import { useState } from "react";

interface WelcomeOverlayProps {
  memberNumber: number;
  onClose?: () => void;
}

export function WelcomeOverlay({ memberNumber, onClose }: WelcomeOverlayProps) {
  const [visible, setVisible] = useState(true);

  const handleClose = () => {
    setVisible(false);
    onClose?.();
    const url = new URL(window.location.href);
    url.searchParams.delete("welcome");
    url.searchParams.delete("member");
    window.history.replaceState({}, "", url.toString());
  };

  return (
    <Dialog open={visible} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md text-center">
        <DialogHeader className="items-center text-center">
          <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-2xl">Welcome to Sleptons!</DialogTitle>
          <DialogDescription>You are</DialogDescription>
        </DialogHeader>

        <p className="text-3xl font-semibold tabular-nums text-primary">
          Sleptons Member #{memberNumber}
        </p>

        <p className="text-sm text-muted-foreground">
          Your profile is now live. AI-native founders around the world can discover you.
        </p>

        <div className="mt-2 flex justify-center">
          <Button
            type="button"
            size="lg"
            onClick={handleClose}
            aria-label="Explore the community"
            suffix={<ArrowRight className="size-4" aria-hidden="true" />}
          >
            Explore the Community
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
