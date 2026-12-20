import express from 'express';
import mongoose from 'mongoose';
import { BLOOD_GROUPS } from '../models/User.js';
import { Campaign, computeCampaignStatus } from '../models/Campaign.js';
import { Registration } from '../models/Registration.js';
import { attachOptionalUser, requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

/**
 * Generates the next sequential campaign code (e.g. CAM-009).
 */
async function generateNextCampaignCode() {
  const docs = await Campaign.find({ code: /^CAM-\d+$/ }).select('code').lean();
  let max = 0;
  for (const doc of docs) {
    const num = Number.parseInt(doc.code.slice(4), 10);
    if (!Number.isNaN(num) && num > max) {
      max = num;
    }
  }
  return `CAM-${String(max + 1).padStart(3, '0')}`;
}

/**
 * Validates campaign payload and returns normalized fields or an error message.
 */
function validateCampaignPayload(body) {
  const title = String(body?.title || '').trim();
  const organizer = String(body?.organizer || '').trim();
  const location = String(body?.location || '').trim();
  const date = String(body?.date || '').trim();
  const startTime = String(body?.startTime || '').trim();
  const endTime = String(body?.endTime || '').trim();
  const capacity = Number(body?.capacity);
  const description = String(body?.description || '').trim();
  const contact = String(body?.contact || '').trim();
  const requiredBloodGroups = Array.isArray(body?.requiredBloodGroups)
    ? [...new Set(body.requiredBloodGroups.map((g) => String(g).trim()))]
    : [];

  if (title.length < 3 || title.length > 120) {
    return { error: 'Campaign title must be between 3 and 120 characters.' };
  }
  if (organizer.length < 2 || organizer.length > 100) {
    return { error: 'Organizer name must be between 2 and 100 characters.' };
  }
  if (location.length < 3 || location.length > 140) {
    return { error: 'Location must be between 3 and 140 characters.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Date must be in YYYY-MM-DD format.' };
  }
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
    return { error: 'Start time and end time must be in HH:MM format.' };
  }
  if (endTime <= startTime) {
    return { error: 'End time must be later than start time.' };
  }
  if (
    requiredBloodGroups.length === 0 ||
    !requiredBloodGroups.every((g) => BLOOD_GROUPS.includes(g))
  ) {
    return { error: 'Please select at least one valid blood group.' };
  }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000) {
    return { error: 'Capacity must be a whole number between 1 and 5000.' };
  }
  if (description.length < 10 || description.length > 1500) {
    return { error: 'Description must be between 10 and 1500 characters.' };
  }
  if (contact.length < 5 || contact.length > 120) {
    return { error: 'Contact information must be between 5 and 120 characters.' };
  }

  return {
    data: {
      title,
      organizer,
      location,
      date,
      startTime,
      endTime,
      requiredBloodGroups,
      capacity,
      description,
      contact,
    },
  };
}

/**
 * Checks for venue + date + overlapping time conflicts.
 */
async function findSchedulingConflict({ location, date, startTime, endTime, excludeId = null }) {
  const query = {
    location: { $regex: new RegExp(`^${location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    date,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  return Campaign.findOne(query).lean();
}

// GET /api/campaigns/analytics/summary — New Feature: Blood Group Demand & Capacity Analytics
router.get('/analytics/summary', async (_req, res, next) => {
  try {
    const campaigns = await Campaign.find().lean();

    let totalCapacity = 0;
    let totalRegistered = 0;
    let upcomingCount = 0;
    let fullCount = 0;
    let completedCount = 0;

    const demandMap = Object.fromEntries(
      BLOOD_GROUPS.map((bg) => [bg, { bloodGroup: bg, activeCampaigns: 0, openSlots: 0 }])
    );

    for (const camp of campaigns) {
      const status = computeCampaignStatus(camp.date, camp.registeredCount, camp.capacity);
      totalCapacity += camp.capacity;
      totalRegistered += camp.registeredCount;

      if (status === 'Upcoming') upcomingCount += 1;
      else if (status === 'Full') fullCount += 1;
      else completedCount += 1;

      if (status === 'Upcoming') {
        const remaining = Math.max(0, camp.capacity - camp.registeredCount);
        for (const bg of camp.requiredBloodGroups) {
          if (demandMap[bg]) {
            demandMap[bg].activeCampaigns += 1;
            demandMap[bg].openSlots += remaining;
          }
        }
      }
    }

    const fillRatePercent =
      totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0;

    const bloodGroupDemand = Object.values(demandMap).sort(
      (a, b) => b.activeCampaigns - a.activeCampaigns || b.openSlots - a.openSlots
    );

    res.json({
      success: true,
      summary: {
        totalCampaigns: campaigns.length,
        upcomingCount,
        fullCount,
        completedCount,
        totalCapacity,
        totalRegistered,
        fillRatePercent,
        bloodGroupDemand,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/campaigns — List & filter campaigns
router.get('/', attachOptionalUser, async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const bloodGroup = String(req.query.bloodGroup || '').trim();
    const statusFilter = String(req.query.status || '').trim();
    const dateFilter = String(req.query.date || '').trim();
    const sortBy = String(req.query.sort || 'soonest').trim();

    const filter = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { organizer: regex }, { location: regex }];
    }
    if (bloodGroup && BLOOD_GROUPS.includes(bloodGroup)) {
      filter.requiredBloodGroups = bloodGroup;
    }
    if (dateFilter && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      filter.date = dateFilter;
    }

    const docs = await Campaign.find(filter).sort({ date: 1, startTime: 1 });
    let campaigns = docs.map((doc) => doc.toClientJSON(req.user));

    if (statusFilter && ['Upcoming', 'Full', 'Completed'].includes(statusFilter)) {
      campaigns = campaigns.filter((c) => c.status === statusFilter);
    }

    if (sortBy === 'slots') {
      campaigns.sort(
        (a, b) => b.capacity - b.registeredCount - (a.capacity - a.registeredCount)
      );
    } else if (sortBy === 'registered') {
      campaigns.sort((a, b) => b.registeredCount - a.registeredCount);
    }

    const totalDonors = campaigns.reduce((acc, c) => acc + c.registeredCount, 0);
    const activeCount = campaigns.filter((c) => c.status === 'Upcoming').length;

    res.json({
      success: true,
      campaigns,
      stats: {
        totalCampaigns: campaigns.length,
        activeCampaigns: activeCount,
        totalDonors,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/campaigns/:id — Campaign detail + confirmed donors
router.get('/:id', attachOptionalUser, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    const registrations = await Registration.find({
      campaignId: campaign._id,
      status: 'Confirmed',
    })
      .sort({ registeredAt: -1 })
      .lean();

    const donors = registrations.map((r) => ({
      id: r._id.toString(),
      code: r.code,
      name: r.donorName,
      bloodGroup: r.bloodGroup,
      registeredAt: r.registeredAt,
    }));

    return res.json({
      success: true,
      campaign: campaign.toClientJSON(req.user),
      donors,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/campaigns — Create a new campaign (organizer or admin)
router.post(
  '/',
  attachOptionalUser,
  requireAuth,
  requireRole('organizer', 'admin'),
  async (req, res, next) => {
    try {
      const { error, data } = validateCampaignPayload(req.body);
      if (error) {
        return res.status(422).json({ success: false, message: error });
      }

      const conflict = await findSchedulingConflict(data);
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Scheduling conflict: '${conflict.title}' (${conflict.code}) is already booked at ${data.location} on ${data.date} (${conflict.startTime}–${conflict.endTime}).`,
        });
      }

      const code = await generateNextCampaignCode();
      const campaign = await Campaign.create({
        ...data,
        code,
        ownerId: req.user.id,
        registeredCount: 0,
      });

      return res.status(201).json({
        success: true,
        message: `Campaign '${campaign.title}' (${campaign.code}) created successfully.`,
        campaign: campaign.toClientJSON(req.user),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/campaigns/:id — Update campaign (owner organizer or admin)
router.put(
  '/:id',
  attachOptionalUser,
  requireAuth,
  requireRole('organizer', 'admin'),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Campaign not found.' });
      }

      const campaign = await Campaign.findById(req.params.id);
      if (!campaign) {
        return res.status(404).json({ success: false, message: 'Campaign not found.' });
      }

      if (
        req.user.role !== 'admin' &&
        campaign.ownerId.toString() !== req.user.id
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You can only edit campaigns that you created.',
        });
      }

      const { error, data } = validateCampaignPayload(req.body);
      if (error) {
        return res.status(422).json({ success: false, message: error });
      }

      if (data.capacity < campaign.registeredCount) {
        return res.status(422).json({
          success: false,
          message: `Capacity (${data.capacity}) cannot be lower than already registered donors (${campaign.registeredCount}).`,
        });
      }

      const conflict = await findSchedulingConflict({
        ...data,
        excludeId: campaign._id,
      });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Scheduling conflict with '${conflict.title}' (${conflict.code}) at ${data.location}.`,
        });
      }

      Object.assign(campaign, data);
      await campaign.save();

      return res.json({
        success: true,
        message: `Campaign '${campaign.title}' updated successfully.`,
        campaign: campaign.toClientJSON(req.user),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/campaigns/:id — Delete campaign (owner organizer or admin)
router.delete(
  '/:id',
  attachOptionalUser,
  requireAuth,
  requireRole('organizer', 'admin'),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Campaign not found.' });
      }

      const campaign = await Campaign.findById(req.params.id);
      if (!campaign) {
        return res.status(404).json({ success: false, message: 'Campaign not found.' });
      }

      if (
        req.user.role !== 'admin' &&
        campaign.ownerId.toString() !== req.user.id
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You can only delete campaigns that you created.',
        });
      }

      await Registration.deleteMany({ campaignId: campaign._id });
      await campaign.deleteOne();

      return res.json({
        success: true,
        message: `Campaign '${campaign.title}' deleted successfully.`,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
