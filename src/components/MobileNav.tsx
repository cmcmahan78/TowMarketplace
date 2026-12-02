import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import TabBar from "./TabBar";

export default async function MobileNav() {
  const user = await currentUser();
  const unread = user
    ? await db.message.count({
        where: { readAt: null, senderId: { not: user.id }, thread: { OR: [{ buyerId: user.id }, { sellerId: user.id }] } },
      })
    : 0;
  return <TabBar loggedIn={!!user} unread={unread} />;
}
