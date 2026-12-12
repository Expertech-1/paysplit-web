import { z } from "zod";

export const notificationsSchema = z.object({ activityEmails: z.boolean() });

export type NotificationsValues = z.infer<typeof notificationsSchema>;
