import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Fetch summary metrics for dashboards
 */
export async function getSummaryStats(req, res) {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // 1. Core KPIs
    const totalCount = await prisma.complaint.count();
    
    const activeCount = await prisma.complaint.count({
      where: {
        status: {
          notIn: ['RESOLVED', 'REJECTED']
        }
      }
    });

    const resolvedTodayCount = await prisma.complaint.count({
      where: {
        status: 'RESOLVED',
        updatedAt: {
          gte: todayStart
        }
      }
    });

    const pendingCount = await prisma.complaint.count({
      where: {
        status: {
          in: ['SUBMITTED', 'AI_ANALYZED']
        }
      }
    });

    // 2. Average Resolution Time (in hours)
    let avgResolutionSpeed = 24.5; // default fallback in hours
    try {
      const resolvedHistories = await prisma.statusHistory.findMany({
        where: { status: 'RESOLVED' },
        include: {
          complaint: {
            select: { createdAt: true }
          }
        }
      });

      if (resolvedHistories.length > 0) {
        let totalHours = 0;
        resolvedHistories.forEach((history) => {
          const hours = (new Date(history.createdAt) - new Date(history.complaint.createdAt)) / (1000 * 60 * 60);
          totalHours += hours;
        });
        avgResolutionSpeed = parseFloat((totalHours / resolvedHistories.length).toFixed(1));
      }
    } catch (err) {
      console.error('Error calculating average resolution time:', err);
    }

    // 3. Category Distribution (Pie Chart)
    const categoryAggregates = await prisma.complaint.groupBy({
      by: ['category'],
      _count: {
        id: true
      }
    });
    const categoriesData = categoryAggregates.map((item) => ({
      name: item.category,
      value: item._count.id
    }));

    // 4. Ward Performance Counts (Bar Chart)
    const wards = await prisma.ward.findMany({
      include: {
        _count: {
          select: { complaints: true }
        }
      }
    });

    const wardStatsData = await Promise.all(
      wards.map(async (w) => {
        const activeInWard = await prisma.complaint.count({
          where: { wardId: w.id, status: { notIn: ['RESOLVED', 'REJECTED'] } }
        });
        const resolvedInWard = await prisma.complaint.count({
          where: { wardId: w.id, status: 'RESOLVED' }
        });

        return {
          wardName: w.name.split(' - ')[1] || w.name,
          active: activeInWard,
          resolved: resolvedInWard,
          total: w._count.complaints
        };
      })
    );

    // 5. Daily Complaints Trend (Line Chart - Last 15 Days)
    const dailyTrend = [];
    for (let i = 14; i >= 0; i--) {
      const targetDate = new Date();
      targetDate.setDate(now.getDate() - i);
      const start = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
      const end = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate() + 1);

      const count = await prisma.complaint.count({
        where: {
          createdAt: {
            gte: start,
            lt: end
          }
        }
      });

      const dayName = targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyTrend.push({
        date: dayName,
        complaints: count
      });
    }

    // 6. Department Responders performance ranking
    const depts = await prisma.department.findMany({
      include: {
        complaints: {
          select: {
            status: true
          }
        }
      }
    });

    const deptPerformance = depts.map((d) => {
      const total = d.complaints.length;
      const resolved = d.complaints.filter((c) => c.status === 'RESOLVED').length;
      const rate = total > 0 ? Math.round((resolved / total) * 100) : 100;
      return {
        name: d.name.replace(' Department', ''),
        complaints: total,
        resolved,
        efficiency: rate
      };
    });

    return res.json({
      stats: {
        totalComplaints: totalCount,
        activeComplaints: activeCount,
        resolvedToday: resolvedTodayCount,
        pendingReview: pendingCount,
        avgResolutionTime: avgResolutionSpeed
      },
      charts: {
        categories: categoriesData,
        wards: wardStatsData,
        trend: dailyTrend,
        departments: deptPerformance
      }
    });
  } catch (error) {
    console.error('Analytics stats error:', error);
    return res.status(500).json({ error: 'Internal server error computing dashboard analytics.' });
  }
}

/**
 * Fetch geospatial heatmap array
 */
export async function getHeatmapData(req, res) {
  try {
    const complaints = await prisma.complaint.findMany({
      select: {
        id: true,
        title: true,
        category: true,
        latitude: true,
        longitude: true,
        status: true,
        aiPrediction: {
          select: {
            severity: true
          }
        }
      }
    });

    const coordinates = complaints.map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      lat: c.latitude,
      lng: c.longitude,
      status: c.status,
      severity: c.aiPrediction?.severity || 'MEDIUM'
    }));

    return res.json({ coordinates });
  } catch (error) {
    console.error('Heatmap fetch error:', error);
    return res.status(500).json({ error: 'Internal server error generating GIS coordinates.' });
  }
}
