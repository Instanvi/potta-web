"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@potta/components/shadcn/tabs";
import { cn } from "@potta/lib/utils";

type TabItem = {
  label: string;
  value: string;
  href: string;
  count?: number;
};

interface AccountPayablesTabsProps {
  tabs?: TabItem[];
  className?: string;
}

const defaultTabs: TabItem[] = [
  { label: "Transaction", value: "transactions", href: "/account_payables/transactions" },
  { label: "Bills", value: "bills", href: "/account_payables/bills" },
  { label: "Reimbursements", value: "reimbursements", href: "/account_payables/re-imbursements" },
  { label: "Terminals", value: "terminals", href: "/payments/terminals" },
];

export function AccountPayablesTabs({
  tabs = defaultTabs,
  className,
}: AccountPayablesTabsProps) {
  const pathname = usePathname();
  const router = useRouter();

  const activeTab =
    tabs.find((tab) => pathname.startsWith(tab.href))?.value ?? tabs[0]?.value;

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => {
        const selected = tabs.find((tab) => tab.value === value);
        if (selected) {
          router.push(selected.href);
        }
      }}
      className={cn("w-full", className)}
    >
      <TabsList>
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-medium tabular-nums",
                  activeTab === tab.value
                    ? "bg-primary text-primary-foreground"
                    : "bg-black/10 text-muted-foreground"
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
