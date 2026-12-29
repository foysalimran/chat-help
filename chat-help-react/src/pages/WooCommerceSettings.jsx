import WooCommerceGate from "@/components/settings/WooCommerceGate";
import SettingsPage from "./SettingsPage";

/**
 * The WooCommerce settings route: the shared schema-driven settings page,
 * shown only once WooCommerce is actually there (see WooCommerceGate).
 */
export default function WooCommerceSettings() {
  return (
    <WooCommerceGate>
      <SettingsPage />
    </WooCommerceGate>
  );
}
