import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './User.js';

const campaignSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Campaign title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    organizer: {
      type: String,
      required: [true, 'Organizer name is required'],
      trim: true,
      minlength: [2, 'Organizer name must be at least 2 characters'],
      maxlength: [100, 'Organizer name cannot exceed 100 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [3, 'Location must be at least 3 characters'],
      maxlength: [140, 'Location cannot exceed 140 characters'],
    },
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^\d{2}:\d{2}$/, 'Start time must be in HH:MM format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^\d{2}:\d{2}$/, 'End time must be in HH:MM format'],
    },
    requiredBloodGroups: {
      type: [String],
      required: [true, 'At least one required blood group must be selected'],
      validate: {
        validator(arr) {
          return (
            Array.isArray(arr) &&
            arr.length > 0 &&
            arr.every((g) => BLOOD_GROUPS.includes(g))
          );
        },
        message: 'Select at least one valid blood group',
      },
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [5000, 'Capacity cannot exceed 5000'],
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    contact: {
      type: String,
      required: [true, 'Contact info is required'],
      trim: true,
      minlength: [5, 'Contact must be at least 5 characters'],
      maxlength: [120, 'Contact cannot exceed 120 characters'],
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Computes campaign status dynamically from date, registeredCount, and capacity.
 */
export function computeCampaignStatus(dateStr, registeredCount, capacity) {
  const todayStr = new Date().toISOString().slice(0, 10);
  if (dateStr < todayStr) {
    return 'Completed';
  }
  if (registeredCount >= capacity) {
    return 'Full';
  }
  return 'Upcoming';
}

campaignSchema.methods.toClientJSON = function toClientJSON(currentUser = null) {
  const ownerIdStr = this.ownerId?._id
    ? this.ownerId._id.toString()
    : this.ownerId.toString();
  const canManage = Boolean(
    currentUser &&
      (currentUser.role === 'admin' ||
        (currentUser.role === 'organizer' && ownerIdStr === currentUser.id))
  );

  return {
    id: this._id.toString(),
    code: this.code,
    ownerId: ownerIdStr,
    title: this.title,
    organizer: this.organizer,
    location: this.location,
    date: this.date,
    startTime: this.startTime,
    endTime: this.endTime,
    requiredBloodGroups: this.requiredBloodGroups,
    capacity: this.capacity,
    registeredCount: this.registeredCount,
    description: this.description,
    contact: this.contact,
    status: computeCampaignStatus(this.date, this.registeredCount, this.capacity),
    canManage,
    createdAt: this.createdAt,
  };
};

export const Campaign = mongoose.model('Campaign', campaignSchema);
