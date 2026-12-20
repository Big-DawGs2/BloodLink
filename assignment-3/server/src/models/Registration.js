import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './User.js';

const registrationSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    donorName: {
      type: String,
      required: [true, 'Donor name is required'],
      trim: true,
      minlength: [2, 'Donor name must be at least 2 characters'],
      maxlength: [100, 'Donor name cannot exceed 100 characters'],
    },
    donorEmail: {
      type: String,
      required: [true, 'Donor email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\d*\S+\.\S+$/, 'Please provide a valid donor email'],
    },
    donorPhone: {
      type: String,
      required: [true, 'Donor phone is required'],
      trim: true,
      minlength: [7, 'Phone number is too short'],
      maxlength: [30, 'Phone number is too long'],
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: {
        values: BLOOD_GROUPS,
        message: 'Invalid blood group',
      },
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Cancelled'],
      default: 'Confirmed',
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

registrationSchema.index(
  { campaignId: 1, donorEmail: 1 },
  { unique: true, partialFilterExpression: { status: 'Confirmed' } }
);

registrationSchema.methods.toClientJSON = function toClientJSON() {
  return {
    id: this._id.toString(),
    code: this.code,
    campaignId: this.campaignId?._id
      ? this.campaignId._id.toString()
      : this.campaignId.toString(),
    userId: this.userId ? this.userId.toString() : null,
    donorName: this.donorName,
    donorEmail: this.donorEmail,
    donorPhone: this.donorPhone,
    bloodGroup: this.bloodGroup,
    status: this.status,
    registeredAt: this.registeredAt,
  };
};

export const Registration = mongoose.model('Registration', registrationSchema);
