"use client";

import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { Popover, Tooltip } from "radix-ui";
import { useId, useState } from "react";

type InfoHintProps = {
  label: string;
  description: string;
};

const hintClassName =
  "z-[60] w-max max-w-[min(18rem,calc(100vw_-_2rem))] rounded-xl border border-amber-950/15 bg-[#17231f] px-3 py-2 whitespace-pre-line text-sm leading-5 text-amber-50 shadow-lg";

export function InfoHint({ label, description }: InfoHintProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const descriptionId = useId();
  const t = useTranslations("Common");
  const accessibleLabel = t("infoAbout", { label });

  function handlePopoverChange(open: boolean) {
    setPopoverOpen(open);
    setTooltipOpen(false);
  }

  return (
    <Tooltip.Provider delayDuration={200}>
      <Tooltip.Root
        open={tooltipOpen && !popoverOpen}
        onOpenChange={(open) => setTooltipOpen(open && !popoverOpen)}
      >
        <Popover.Root open={popoverOpen} onOpenChange={handlePopoverChange}>
          <Tooltip.Trigger asChild>
            <Popover.Trigger asChild>
              <button
                type="button"
                aria-label={accessibleLabel}
                className="inline-flex size-8 shrink-0 cursor-help items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-amber-100 hover:text-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              >
                <Info className="size-4" aria-hidden="true" />
              </button>
            </Popover.Trigger>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content sideOffset={6} collisionPadding={16} className={hintClassName}>
              {description}
              <Tooltip.Arrow className="fill-[#17231f]" />
            </Tooltip.Content>
          </Tooltip.Portal>
          <Popover.Portal>
            <Popover.Content
              sideOffset={6}
              collisionPadding={16}
              aria-label={accessibleLabel}
              aria-describedby={descriptionId}
              onOpenAutoFocus={(event) => event.preventDefault()}
              className={hintClassName}
            >
              <p id={descriptionId}>{description}</p>
              <Popover.Arrow className="fill-[#17231f]" />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
