/**
 * The settings schema → the model the settings shell renders from.
 *
 * Lives here rather than in SettingsPage because two screens mount that shell:
 * the settings pages themselves and Get Help, which shows the same rail so the
 * section list does not vanish when you open it. One model, one behaviour.
 *
 * `pro` rides along on every node: a locked section is drawn with its PRO chip
 * in the rail and its fields shown as a preview, so the flag has to survive the
 * flattening or the lock disappears with it.
 */
export function buildModel(schema) {
  const panels = [];
  const rail = [];
  schema.forEach((tab) => {
    const soleField =
      tab.fields && tab.fields.length === 1 ? tab.fields[0] : null;
    if (soleField?.type === "section_tab" && Array.isArray(soleField.tabs)) {
      soleField.tabs.forEach((sub) => {
        rail.push({
          type: "item",
          id: sub.id,
          title: sub.title,
          icon: sub.icon,
          pro: sub.pro,
          dependency: sub.dependency,
        });
        panels.push({
          id: sub.id,
          title: sub.title,
          fields: sub.fields,
          pro: sub.pro,
          dependency: sub.dependency,
        });
      });
      return;
    }
    if (tab.subs && tab.subs.length) {
      rail.push({
        type: "group",
        id: tab.id,
        title: tab.title,
        icon: tab.icon,
        children: tab.subs.map((sub) => ({
          id: sub.id,
          title: sub.title,
          icon: sub.icon,
          pro: sub.pro,
        })),
      });
      tab.subs.forEach((sub) =>
        panels.push({ id: sub.id, title: sub.title, fields: sub.fields, pro: sub.pro }),
      );
    } else {
      rail.push({ type: "item", id: tab.id, title: tab.title, icon: tab.icon, pro: tab.pro });
      panels.push({ id: tab.id, title: tab.title, fields: tab.fields, pro: tab.pro });
    }
  });
  return { panels, rail };
}
