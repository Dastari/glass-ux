import { defineMessages, resolveMessages } from "../../lib/i18n/index.js";
import { getLocale } from "../../lib/locale/locale.js";

/** English defaults for milestone track. */
export const milestoneTrackMessages = defineMessages("milestoneTrack", {
  progressLabel: "Milestone progress",
  reached: "Reached",
  upcoming: "Upcoming",
  markerAnnouncement: ({
    label,
    value,
  }: {
    label: string;
    value: string;
  }) => `${label}: ${value}`,
});

declare module "../../lib/i18n/catalog.js" {
  interface MessageCatalog {
    milestoneTrack: typeof milestoneTrackMessages.defaults;
  }
}

/** Resolve milestone track wording outside React; pass the component's locale. */
export function getMilestoneTrackMessages(
  locale = getLocale(),
): typeof milestoneTrackMessages.defaults {
  return resolveMessages(
    milestoneTrackMessages.namespace,
    milestoneTrackMessages.defaults,
    locale,
  );
}
