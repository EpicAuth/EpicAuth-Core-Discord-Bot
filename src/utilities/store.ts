import { prisma } from "./db";

export const applicationStore = {
  list(discordUserId: string) {
    return prisma.application.findMany({
      where: { discordUserId },
      orderBy: { createdAt: "asc" },
    });
  },

  get(discordUserId: string, sellerKey: string) {
    return prisma.application.findUnique({
      where: { discordUserId_sellerKey: { discordUserId, sellerKey } },
    });
  },

  save(discordUserId: string, sellerKey: string, name: string) {
    return prisma.application.upsert({
      where: { discordUserId_sellerKey: { discordUserId, sellerKey } },
      create: { discordUserId, sellerKey, name },
      update: { name },
    });
  },

  activate(discordUserId: string, sellerKey: string) {
    return prisma.activeApplication.upsert({
      where: { discordUserId },
      create: { discordUserId, sellerKey },
      update: { sellerKey },
    });
  },

  rename(discordUserId: string, sellerKey: string, name: string) {
    return prisma.application.update({
      where: { discordUserId_sellerKey: { discordUserId, sellerKey } },
      data: { name },
    });
  },

  async remove(discordUserId: string, sellerKey: string): Promise<{ wasActive: boolean }> {
    return prisma.$transaction(async (tx) => {
      const active = await tx.activeApplication.findUnique({ where: { discordUserId } });
      const wasActive = active?.sellerKey === sellerKey;

      await tx.application.delete({
        where: { discordUserId_sellerKey: { discordUserId, sellerKey } },
      });

      if (wasActive) {
        await tx.activeApplication.deleteMany({ where: { discordUserId } });
      }

      return { wasActive };
    });
  },
};

export const activeApplicationStore = {
  get(discordUserId: string) {
    return prisma.activeApplication.findUnique({ where: { discordUserId } });
  },
  clear(discordUserId: string) {
    return prisma.activeApplication.deleteMany({ where: { discordUserId } });
  },
};

export const licenseMaskStore = {
  get(discordUserId: string, sellerKey: string) {
    return prisma.licenseMask.findUnique({
      where: { discordUserId_sellerKey: { discordUserId, sellerKey } },
    });
  },
  set(discordUserId: string, sellerKey: string, mask: string) {
    return prisma.licenseMask.upsert({
      where: { discordUserId_sellerKey: { discordUserId, sellerKey } },
      create: { discordUserId, sellerKey, mask },
      update: { mask },
    });
  },
};
