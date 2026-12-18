"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import {
  Dialog, DialogContent, DialogTitle, DialogDescription,
} from "@workspace/ui/components/shadcn/dialog";
import {
  Command, CommandEmpty, CommandInput, CommandItem, CommandList,
} from "@workspace/ui/components/shadcn/command";

export function WorkspaceSearch({ label, context, empty, entries }: {
  label: string;
  context: string;
  empty: string;
  entries: readonly { id: string; label: string; hint: string; href: string }[];
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  useEffect(() => {
    function toggle(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(current => !current);
      }
    }
    window.addEventListener("keydown", toggle);
    return () => window.removeEventListener("keydown", toggle);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button type="button" aria-haspopup="dialog" aria-expanded={open}
        aria-keyshortcuts="Meta+K Control+K" onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-2 self-end rounded-lg border border-current/20 px-3 text-sm font-medium hover:bg-teal-500/10 focus-visible:outline-2">
        <Search className="size-4" aria-hidden />
        {label}
        <kbd className="hidden rounded border border-current/20 px-1.5 text-xs sm:inline">{"⌘ K"}</kbd>
      </button>
      <DialogContent className="gap-0 overflow-hidden p-0 !duration-0">
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <DialogDescription className="truncate px-4 py-3 pr-12 text-xs">{context}</DialogDescription>
        <Command label={label} loop>
          <CommandInput aria-label={label} placeholder={label} className="text-base"/>
          <CommandList className="max-h-[min(50dvh,24rem)] p-1">
            <CommandEmpty>{empty}</CommandEmpty>
            {entries.map(item => (
              <CommandItem key={item.id} value={item.id} keywords={[item.label, item.hint]}
                className="min-h-12 cursor-pointer gap-3 px-3 data-[selected=true]:bg-teal-100 data-[selected=true]:text-teal-950"
                onSelect={() => { setOpen(false); router.push(item.href); }}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.label}</span>
                  <span className="block truncate text-xs opacity-80">{item.hint}</span>
                </span>
                <ArrowUpRight className="size-4" aria-hidden />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
