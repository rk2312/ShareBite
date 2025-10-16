const mongoose = require('mongoose');

const AddressSchema = {
  street: String,
  city: String,
  state: String,
  postalcode: String,
  country: String,
};

// GeoJSON Point schema for 2dsphere indexing
const PointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    // [longitude, latitude]
    coordinates: {
      type: [Number],
      default: undefined,
    },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema({
  serves: Number,
  category: String,
  description: String,
  addressFrom: AddressSchema,
  addressTo: AddressSchema,
  // Origin of donation (donor address) as GeoJSON point
  fromLocation: { type: PointSchema, index: '2dsphere' },
  // Destination (recipient address) as GeoJSON point
  toLocation: { type: PointSchema, index: '2dsphere' },
  date: Date,
  completed: Boolean,
  donor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  recipient_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

// Ensure 2dsphere indexes exist
donationSchema.index({ fromLocation: '2dsphere' });
donationSchema.index({ toLocation: '2dsphere' });

const Donations = mongoose.model('Donations', donationSchema);

module.exports = { Donations }