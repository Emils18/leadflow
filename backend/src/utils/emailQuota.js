import prisma from './db.js';

export const DAILY_EMAIL_LIMIT = 500;
export const EMAIL_WARNING_THRESHOLD = 490;

export async function getTodayEmailCount() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  return prisma.emailLog.count({
    where: { sent_at: { gte: startOfDay } },
  });
}
