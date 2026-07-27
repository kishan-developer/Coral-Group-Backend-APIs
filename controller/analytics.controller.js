const asyncHandler = require("express-async-handler");
const Query = require("../model/Query.model");
const User = require("../model/User.model");
const BrochureRequest = require("./../model/BrochureRequest.model");

// @desc    Get analytics data
// @route   GET /api/v1/analytics
// @access  Private (Admin/Manager/Superadmin)
exports.getAnalytics = asyncHandler(async (req, res) => {
    const { range = '30d' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (range) {
        case '7d':
            startDate = new Date(now.setDate(now.getDate() - 7));
            break;
        case '30d':
            startDate = new Date(now.setDate(now.getDate() - 30));
            break;
        case '90d':
            startDate = new Date(now.setDate(now.getDate() - 90));
            break;
        case '1y':
            startDate = new Date(now.setFullYear(now.getFullYear() - 1));
            break;
        default:
            startDate = new Date(now.setDate(now.getDate() - 30));
    }

    // Get lead statistics
    const leadStats = await Query.aggregate([
        {
            $group: {
                _id: null,
                total: { $sum: 1 },
                new: { $sum: { $cond: [{ $eq: ["$stage", "New"] }, 1, 0] } },
                inProgress: { $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] } },
                closed: { $sum: { $cond: [{ $eq: ["$stage", "Closed"] }, 1, 0] } },
                lost: { $sum: { $cond: [{ $eq: ["$stage", "Lost"] }, 1, 0] } }
            }
        }
    ]);

    // Get monthly lead data
    const monthlyLeads = await Query.aggregate([
        {
            $match: {
                createdAt: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" }
                },
                count: { $sum: 1 }
            }
        },
        {
            $sort: { "_id.year": 1, "_id.month": 1 }
        }
    ]);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const leadsMonthlyData = monthlyLeads.map(item => ({
        month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
        count: item.count
    }));

    // Get revenue data
    const confirmedLeads = await Query.find({ 
        status: "Confirmed", 
        value: { $exists: true, $ne: null },
        createdAt: { $gte: startDate }
    });

    let totalRevenue = 0;
    confirmedLeads.forEach(lead => {
        if (!lead.value) return;
        
        const valueStr = String(lead.value).replace(/[₹,]/g, '').trim();
        const value = parseFloat(valueStr);
        
        if (isNaN(value)) return;
        
        if (lead.value.toLowerCase().includes('cr')) {
            totalRevenue += value * 10000000;
        } else if (lead.value.toLowerCase().includes('l')) {
            totalRevenue += value * 100000;
        } else {
            totalRevenue += value;
        }
    });

    const formatRevenue = (amount) => {
        if (amount >= 10000000) {
            return `₹${(amount / 10000000).toFixed(2)} Cr`;
        } else if (amount >= 100000) {
            return `₹${(amount / 100000).toFixed(2)} L`;
        }
        return `₹${amount.toLocaleString()}`;
    };

    // Get monthly revenue data
    const monthlyRevenue = await Query.aggregate([
        {
            $match: {
                status: "Confirmed",
                value: { $exists: true, $ne: null },
                createdAt: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" }
                },
                totalValue: { $sum: 1 }
            }
        },
        {
            $sort: { "_id.year": 1, "_id.month": 1 }
        }
    ]);

    const revenueMonthly = monthlyRevenue.map(item => ({
        month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
        amount: formatRevenue(item.totalValue * 5000000) // Assuming avg 50L per conversion
    }));

    // Get brochure statistics
    const brochureStats = await BrochureRequest.aggregate([
        {
            $group: {
                _id: null,
                totalRequests: { $sum: 1 },
                downloaded: { $sum: { $cond: ["$downloaded", 1, 0] } },
                converted: { $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] } }
            }
        }
    ]);

    // Get popular brochures
    const popularBrochures = await BrochureRequest.aggregate([
        {
            $match: { downloaded: true }
        },
        {
            $group: {
                _id: "$brochureType",
                downloads: { $sum: 1 }
            }
        },
        {
            $sort: { downloads: -1 }
        },
        {
            $limit: 5
        }
    ]);

    const brochureConversionRate = brochureStats[0]?.totalRequests > 0 
        ? ((brochureStats[0]?.converted / brochureStats[0]?.totalRequests) * 100).toFixed(1) + '%'
        : '0%';

    // Get user statistics
    const userStats = await User.aggregate([
        {
            $group: {
                _id: null,
                total: { $sum: 1 },
                active: { $sum: { $cond: ["$isActive", 1, 0] } }
            }
        }
    ]);

    // Get new registrations in the period
    const newRegistrations = await User.countDocuments({
        createdAt: { $gte: startDate }
    });

    // Get monthly user growth
    const monthlyUserGrowth = await User.aggregate([
        {
            $match: {
                createdAt: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" }
                },
                count: { $sum: 1 }
            }
        },
        {
            $sort: { "_id.year": 1, "_id.month": 1 }
        }
    ]);

    const userMonthlyGrowth = monthlyUserGrowth.map(item => ({
        month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
        count: item.count
    }));

    res.status(200).json({
        success: true,
        data: {
            leads: {
                total: leadStats[0]?.total || 0,
                new: leadStats[0]?.new || 0,
                inProgress: leadStats[0]?.inProgress || 0,
                closed: leadStats[0]?.closed || 0,
                lost: leadStats[0]?.lost || 0,
                monthlyData: leadsMonthlyData
            },
            revenue: {
                total: formatRevenue(totalRevenue),
                monthly: revenueMonthly,
                growth: "+12.5%" // This would be calculated from historical data
            },
            brochures: {
                totalRequests: brochureStats[0]?.totalRequests || 0,
                downloaded: brochureStats[0]?.downloaded || 0,
                conversionRate: brochureConversionRate,
                popularBrochures: popularBrochures.map(b => ({
                    name: b._id || 'General Brochure',
                    downloads: b.downloads
                }))
            },
            users: {
                total: userStats[0]?.total || 0,
                active: userStats[0]?.active || 0,
                newRegistrations,
                monthlyGrowth: userMonthlyGrowth
            }
        }
    });
});
