// Small display helpers shared by the calendar, lists, and dialogs.
export const uid = () => crypto.randomUUID();
export const friendly = (value) =>
  new Date(value + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
