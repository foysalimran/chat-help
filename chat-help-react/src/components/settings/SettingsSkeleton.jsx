import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * The settings shell as a placeholder: rail, toolbar, and field cards on the
 * grey ground.
 *
 * Shared so a screen that gates the settings page (WooCommerceGate, which has
 * its own status request to make first) can show the SAME placeholder while it
 * waits. Two different skeletons back to back read as the page loading twice.
 */
export default function SettingsSkeleton() {
  return (
      <div className="">
        <Card className="overflow-clip rounded-none p-0">
          <div className="grid md:min-h-[calc(100vh-var(--ch-chrome,96px))] md:grid-cols-[230px_1fr]">
            <div className="border-b bg-card p-3 md:border-b-0 md:border-r">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2 px-3 py-2.5">
                  <Skeleton className="size-4 rounded" />
                  <Skeleton className="h-3 w-28" />
                </div>
              ))}
            </div>
            <div className="flex min-w-0 flex-col">
              {/* Toolbar, then the grey body with its field cards — the shape
                  the loaded page actually has. */}
              <div className="flex min-h-15.25 items-center justify-between gap-3 border-b bg-card px-4 py-2">
                <Skeleton className="h-4 w-32" />
                <div className="flex items-center gap-2">
                  <Skeleton className="h-9 w-32 rounded-md" />
                  <Skeleton className="h-9 w-24 rounded-md" />
                </div>
              </div>
              <div className="bg-muted px-5 pt-5 pb-10 dark:bg-background">
                <div className="mx-auto flex w-full max-w-200 flex-col gap-5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex flex-col gap-2 rounded-xl border border-border bg-card px-5 py-5"
                    >
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-64" />
                      <Skeleton className="mt-1 h-9 w-full max-w-md rounded-md" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
  );
}
