import { TurnSender } from "@/store/modules/assistant/types";

/** "Mara Jensen", or "Someone" when nobody is recorded. */
export const senderName = (sender: TurnSender | null | undefined): string =>
  [sender?.firstName, sender?.lastName].filter(Boolean).join(" ") || "Someone";

export const senderInitials = (sender: TurnSender | null | undefined): string =>
  `${sender?.firstName?.charAt(0) ?? ""}${
    sender?.lastName?.charAt(0) ?? ""
  }`.toUpperCase() || "?";
