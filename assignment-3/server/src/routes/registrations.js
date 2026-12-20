import express from 'express';
import mongoose from 'mongoose';
import { BLOOD_GROUPS } from '../models/User.js';
import { Campaign, computeCampaignStatus } from '../models/Campaign.js';
import { Registration } from '../models/Registration.js';
import { attachOptionalUser, requireAuth } from '../middleware/auth.js';

const router = express.Router();

async function generateNextRegistrationCode() {
  const docs = await Registration.find({ code: /^REG-\d+$/ }).select('code').lean();
  let max = 0;
  for (const doc of docs) {
    const num = Number.parseInt(doc.code.slice(4), 10);
    if (!Number.isNaN(num) && num > max) {
      max = num;
    }
  }
  return `REG-${String(max + 1).padStart(3, '0')}`;
}

// GET /api/registrations/mine — Logged-in user's registrations
router.get('/mine', attachOptionalUser, requireAuth, async (req, res, next) => {
  try {
    const docs = await Registration.find({
      $or: [{ userId: req.user.id }, { donorEmail: req.user.email }],
      status: 'Confirmed',
    })
      .populate('campaignId', 'code title location date startTime endTime organizer')
      .sort({ registeredAt: -1 });

    const registrations = docs.map((doc) => ({
      ...doc.toClientJSON(),
      campaign: doc.campaignId
        ? {
            id: doc.campaignId._id.toString(),
            code: doc.campaignId.code,
            title: doc.campaignId.title,
            location: doc.campaignId.location,
            date: doc.campaignId.date,
            startTime: doc.campaignId.startTime,
            endTime: doc.campaignId.endTime,
            organizer: doc.campaignId.organizer,
          }
        : null,
    }));

    res.json({
      success: true,
      registrations,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/registrations — Register a donor for a campaign
router.post('/', attachOptionalUser, async (req, res, next) => {
  try {
    const campaignId = String(req.body?.campaignId || '').trim();
    const donorName = String(req.body?.name || req.user?.name || '').trim();
    const donorEmail = String(req.body?.email || req.user?.email || '')
      .trim()
      .toLowerCase();
    const donorPhone = String(req.body?.phone || req.user?.phone || '').trim();
    const bloodGroup = String(req.body?.bloodGroup || req.user?.bloodGroup || '').trim();

    if (!mongoose.Types.ObjectId.isValid(campaignId)) {
      return res.status(404).json({
        success: false,
        message: 'Selected campaign could not be found.',
      });
    }
    if (donorName.length < 2 || donorName.length > 100) {
      return res.status(422).json({
        success: false,
        message: 'Donor name must be between 2 and 100 characters.',
      });
    }
    if (!/^\S+@\S+\.\S+$/.test(donorEmail)) {
      return res.status(422).json({
        success: false,
        message: 'Please provide a valid donor email address.',
      });
    }
    if (donorPhone.length < 7 || donorPhone.length > 30) {
      return res.status(422).json({
        success: false,
        message: 'Please provide a valid phone number (7–30 characters).',
      });
    }
    if (!BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(422).json({
        success: false,
        message: 'Please select a valid blood group.',
      });
    }

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Selected campaign could not be found.',
      });
    }

    const status = computeCampaignStatus(
      campaign.date,
      campaign.registeredCount,
      campaign.capacity
    );

    if (status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'This campaign has already completed. Registrations are closed.',
      });
    }

    if (status === 'Full' || campaign.registeredCount >= campaign.capacity) {
      return res.status(400).json({
        success: false,
        message: `This campaign has reached its maximum donor capacity (${campaign.capacity}).`,
      });
    }

    if (
      Array.isArray(campaign.requiredBloodGroups) &&
      campaign.requiredBloodGroups.length > 0 &&
      !campaign.requiredBloodGroups.includes(bloodGroup)
    ) {
      return res.status(422).json({
        success: false,
        message: `This campaign is requesting blood groups: ${campaign.requiredBloodGroups.join(', ')}. Your blood group (${bloodGroup}) does not match.`,
      });
    }

    const duplicate = await Registration.findOne({
      campaignId: campaign._id,
      donorEmail,
      status: 'Confirmed',
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `You have already registered for '${campaign.title}' with this email address.`,
      });
    }

    const code = await generateNextRegistrationCode();
    const registration = await Registration.create({
      code,
      campaignId: campaign._id,
      userId: req.user ? req.user.id : null,
      donorName,
      donorEmail,
      donorPhone,
      bloodGroup,
      status: 'Confirmed',
    });

    campaign.registeredCount += 1;
    await campaign.save();

    return res.status(201).json({
      success: true,
      message: `Thank you, ${donorName}! Your registration (${code}) for '${campaign.title}' is confirmed.`,
      registration: registration.toClientJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/registrations/:id — Cancel own registration (or campaign owner / admin)
router.delete('/:id', attachOptionalUser, requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }

    const registration = await Registration.findById(req.params.id);
    if (!registration || registration.status === 'Cancelled') {
      return res.status(404).json({ success: false, message: 'Registration not found.' });
    }

    const campaign = await Campaign.findById(registration.campaignId);
    const isOwner =
      (registration.userId && registration.userId.toString() === req.user.id) ||
      registration.donorEmail === req.user.email;
    const isCampaignOwner =
      campaign && campaign.ownerId.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCampaignOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only cancel your own registration.',
      });
    }

    registration.status = 'Cancelled';
    await registration.save();

    if (campaign && campaign.registeredCount > 0) {
      campaign.registeredCount -= 1;
      await campaign.save();
    }

    return res.json({
      success: true,
      message: `Registration ${registration.code} has been cancelled.`,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
