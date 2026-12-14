import "server-only";
import { db } from "./db";
import { sendMail } from "./mail";
import { env } from "./env";

export async function notifyUser(userId: string, title: string, body: string, link?: string, email = true) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, disabledAt: true } });
  if (!user || user.disabledAt) return;
  await db.notification.create({ data: { userId, title, body, link } });
  if (email) {
    await sendMail({ to: user.email, subject: title, text: `${body}${link ? `\n\n${env.appUrl}${link}` : ""}` }).catch((e) =>
      console.error("[notify] mail failed", e),
    );
  }
}

export async function notifyCustomer(customerId: string, title: string, body: string, link?: string) {
  const c = await db.customer.findUnique({ where: { id: customerId }, select: { userId: true } });
  if (c) await notifyUser(c.userId, title, body, link);
}

export async function notifyStaff(roles: string[], title: string, body: string, link?: string) {
  const staff = await db.user.findMany({ where: { role: { in: roles as never }, disabledAt: null }, select: { id: true } });
  if (staff.length) await db.notification.createMany({ data: staff.map((s) => ({ userId: s.id, title, body, link })) });
}
