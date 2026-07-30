import prisma from '../utils/db.js';
import { isAdminUser } from '../middleware/auth.js';

export const loadMetrics = async (req, res) => {
  try {
    const isAdmin = isAdminUser(req.user);

    const activityLimit = Math.min(
      Math.max(parseInt(req.query.activityLimit || '5', 10), 5),
      50
    );

    const leadWhere = isAdmin
      ? { deleted_at: null }
      : { deleted_at: null, assigned_user_id: req.user.id };

    const totalLeads = await prisma.lead.count({
      where: leadWhere,
    });

    const emailedCount = await prisma.lead.count({
      where: {
        ...leadWhere,
        status: { status_name: 'Emailed' },
      },
    });

    const repliesCount = await prisma.lead.count({
      where: {
        ...leadWhere,
        status: { status_name: 'Replied' },
      },
    });

    const convertedCount = await prisma.lead.count({
      where: {
        ...leadWhere,
        status: { status_name: 'Converted' },
      },
    });

    const statusCounts = await prisma.leadStatus.findMany({
      orderBy: { display_order: 'asc' },
      include: {
        _count: {
          select: {
            leads: {
              where: leadWhere,
            },
          },
        },
      },
    });

    const activities = await prisma.leadActivity.findMany({
      take: activityLimit,
      orderBy: { created_at: 'desc' },
      where: {
        lead: leadWhere,
      },
      include: {
        lead: {
          select: {
            first_name: true,
            last_name: true,
            company_name: true,
          },
        },
        user: {
          select: {
            first_name: true,
            last_name: true,
            avatar_initials: true,
          },
        },
      },
    });

    // Calculate live Weekly Outreach data from EmailLog table
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyOutreachMap = {
      Mon: { day: 'Mon', sent: 0, replies: 0 },
      Tue: { day: 'Tue', sent: 0, replies: 0 },
      Wed: { day: 'Wed', sent: 0, replies: 0 },
      Thu: { day: 'Thu', sent: 0, replies: 0 },
      Fri: { day: 'Fri', sent: 0, replies: 0 },
      Sat: { day: 'Sat', sent: 0, replies: 0 },
      Sun: { day: 'Sun', sent: 0, replies: 0 },
    };

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const emailLogs = await prisma.emailLog.findMany({
      where: {
        sent_at: { gte: sevenDaysAgo },
        ...(isAdmin ? {} : { lead: { assigned_user_id: req.user.id } }),
      },
      select: { sent_at: true, status: true },
    });

    emailLogs.forEach((log) => {
      if (log.sent_at) {
        const dayName = days[new Date(log.sent_at).getDay()];
        if (weeklyOutreachMap[dayName]) {
          weeklyOutreachMap[dayName].sent += 1;
          if (String(log.status).toLowerCase() === 'replied') {
            weeklyOutreachMap[dayName].replies += 1;
          }
        }
      }
    });

    const weeklyOutreach = [
      weeklyOutreachMap.Mon,
      weeklyOutreachMap.Tue,
      weeklyOutreachMap.Wed,
      weeklyOutreachMap.Thu,
      weeklyOutreachMap.Fri,
      weeklyOutreachMap.Sat,
      weeklyOutreachMap.Sun,
    ];

    return res.json({
      scope: isAdmin ? 'admin' : 'staff',
      metrics: {
        totalLeads,
        emailedCount,
        repliesCount,
        convertedCount,
      },
      weeklyOutreach,
      funnel: statusCounts.map((st) => ({
        name: st.status_name,
        count: st._count.leads,
        percent:
          totalLeads > 0
            ? Math.round((st._count.leads / totalLeads) * 100)
            : 0,
      })),
      activities: activities.map((a) => ({
        id: a.id,
        user: `${a.user.first_name} ${a.user.last_name || ''}`.trim(),
        avatar: a.user.avatar_initials,
        lead: `${a.lead.first_name} ${a.lead.last_name}`,
        company: a.lead.company_name,
        description: a.description,
        created_at: a.created_at,
      })),
    });
  } catch (err) {
    console.error('Dashboard metrics error:', err);

    return res.status(500).json({
      error: 'Failed to process dashboard metrics.',
    });
  }
};