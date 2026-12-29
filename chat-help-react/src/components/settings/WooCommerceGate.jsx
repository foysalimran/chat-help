import { useEffect, useState } from "react";
import { Loader2, ShoppingCart } from "lucide-react";

import { Card } from "@/components/ui/card";
import SettingsSkeleton from "@/components/settings/SettingsSkeleton";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { restUrl } from "@/lib/utils";
import { __ } from "@/lib/i18n";

const cfg = window.chatHelpAdmin || {};

/**
 * Guards the WooCommerce settings page.
 *
 * Every field on that page configures a button on a shop, product, cart,
 * checkout or thank-you page — none of which exist without WooCommerce, so
 * with the plugin missing the form was a screen of controls that could not
 * affect anything. This renders the reason and the way out of it instead, and
 * hands over to the real page once WooCommerce is active.
 */
export default function WooCommerceGate({ children }) {
  const { toast } = useToast();
  const [status, setStatus] = useState(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(restUrl(cfg.restUrl, "/woocommerce/status"), {
      headers: { "X-WP-Nonce": cfg.nonce },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d) => {
        if (!cancelled) setStatus(d);
      })
      .catch(() => {
        // Unreachable status is not a reason to withhold the settings: fall
        // through to the page rather than stranding the user on a gate.
        if (!cancelled) setStatus({ active: true });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const install = () => {
    setInstalling(true);
    fetch(restUrl(cfg.restUrl, "/woocommerce/install"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
    })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.message || "");
        return d;
      })
      .then((d) => {
        toast({
          title: __("Success", "chat-help"),
          description: __("WooCommerce is active.", "chat-help"),
        });
        setStatus(d);
        // The settings schema for this page is built server-side against
        // WooCommerce's own pages, so it has to be fetched in a request that
        // has WooCommerce loaded.
        window.location.reload();
      })
      .catch((e) =>
        toast({
          title: __("Error", "chat-help"),
          description:
            e.message ||
            __("WooCommerce could not be installed.", "chat-help"),
          variant: "destructive",
        }),
      )
      .finally(() => setInstalling(false));
  };

  // The settings page's own placeholder, not one of this gate's own: the page
  // that follows shows exactly this while it loads its schema, so the two
  // requests read as one wait instead of two.
  if (status === null) return <SettingsSkeleton />;

  if (status.active) return children;

  const installed = !!status.installed;

  return (
    <div className="mx-auto w-full max-w-[1350px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6">
      <Card className="mx-auto max-w-2xl rounded-xl px-6 py-14 text-center ">
        <ShoppingCart className="mx-auto size-8 text-muted-foreground" />
        <h2 className="m-0 mt-5 text-xl font-semibold text-foreground">
          {installed
            ? __("WooCommerce isn't active", "chat-help")
            : __("WooCommerce isn't installed", "chat-help")}
        </h2>
        <p className="mx-auto mt-2 mb-0 max-w-md text-base text-muted-foreground">
          {installed
            ? __(
                "These settings apply to WooCommerce product, cart, and checkout pages. Activate WooCommerce to configure them.",
                "chat-help",
              )
            : __(
                "These settings apply to WooCommerce product, cart, and checkout pages. Install and activate WooCommerce to configure them.",
                "chat-help",
              )}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          {status.canInstall ? (
            <Button onClick={install} disabled={installing}>
              {installing ? <Loader2 className="animate-spin" /> : null}
              {installing
                ? installed
                  ? __("Activating…", "chat-help")
                  : __("Installing…", "chat-help")
                : installed
                  ? __("Activate WooCommerce", "chat-help")
                  : __("Install WooCommerce", "chat-help")}
            </Button>
          ) : (
            // Without the caps there is no button to offer: say who can do it
            // rather than showing a control that would only ever fail.
            <p className="m-0 text-sm text-muted-foreground">
              {__(
                "Ask an administrator to install WooCommerce for this site.",
                "chat-help",
              )}
            </p>
          )}
          <a
            href="https://wordpress.org/plugins/woocommerce/"
            target="_blank"
            rel="noreferrer"
            className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {__("Learn more", "chat-help")}
          </a>
        </div>
      </Card>
    </div>
  );
}
