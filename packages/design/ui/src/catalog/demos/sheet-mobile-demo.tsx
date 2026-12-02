"use client";

import {
  Button,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@nebutra/ui/primitives";
export function SheetMobileDemo() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button>Share</Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle>Share this page</SheetTitle>
        </SheetHeader>
        <SheetBody>Share options here</SheetBody>
      </SheetContent>
    </Sheet>
  );
}
