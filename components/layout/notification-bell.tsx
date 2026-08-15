"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  relatedAppointmentId?: string;
  createdAt: string;
};

const APPOINTMENT_DESTINATIONS: Record<string, string> = {
  APPOINTMENT_BOOKED: "/dashboard/appointments",
  APPOINTMENT_CONFIRMED: "/dashboard/appointments",
  APPOINTMENT_CANCELLED: "/dashboard/appointments",
  APPOINTMENT_RESCHEDULED: "/dashboard/appointments",
};

export function NotificationBell({ role }: { role: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      const json = await res.json();
      if (res.ok) {
        setItems(json.data.notifications ?? []);
        setUnreadCount(json.data.unreadCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      try {
        const res = await fetch("/api/notifications");
        const json = await res.json();
        if (!cancelled && res.ok) {
          setItems(json.data.notifications ?? []);
          setUnreadCount(json.data.unreadCount ?? 0);
        }
      } catch {
        // ignore transient polling failures
      }
    }

    refresh();
    const interval = setInterval(refresh, 60_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  async function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) load();
  }

  async function handleItemClick(item: NotificationItem) {
    if (!item.read) {
      setItems((prev) => prev.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      fetch(`/api/notifications/${item._id}/read`, { method: "PATCH" }).catch(() => {});
    }
    setOpen(false);
    const base = role === "DOCTOR" ? "/doctor/appointments" : APPOINTMENT_DESTINATIONS[item.type] ?? "/dashboard";
    if (item.relatedAppointmentId) router.push(base);
  }

  async function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    fetch("/api/notifications/read-all", { method: "PATCH" }).catch(() => {});
  }

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative" />}>
        <Bell className="size-4.5" />
        {unreadCount > 0 && (
          <Badge className="absolute -right-1 -top-1 flex size-4.5 items-center justify-center rounded-full p-0 text-[10px]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </Badge>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2">
          <DropdownMenuLabel className="p-0 text-sm font-medium text-foreground">
            Notifications
          </DropdownMenuLabel>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="text-xs font-medium text-primary hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <ScrollArea className="h-80">
          {!loading && items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={BellOff}
                title="No notifications yet"
                description="You'll see appointment and account updates here."
              />
            </div>
          ) : (
            <div className="flex flex-col">
              {items.map((item) => (
                <button
                  key={item._id}
                  onClick={() => handleItemClick(item)}
                  className={cn(
                    "flex flex-col gap-0.5 border-b px-3 py-2.5 text-left text-sm last:border-b-0 hover:bg-accent",
                    !item.read && "bg-primary/5",
                  )}
                >
                  <div className="flex items-center gap-2">
                    {!item.read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                    <span className="font-medium">{item.title}</span>
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{item.body}</p>
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
