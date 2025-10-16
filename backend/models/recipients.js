const mongoose = require('mongoose');

const AddressSchema = new mongoose.Schema({
  street: String,
  city: String,
  state: String,
  postalcode: String,
  country: String,
});

// GeoJSON Point schema for 2dsphere indexing
const PointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    // [longitude, latitude]
    coordinates: { type: [Number], default: undefined },
  },
  { _id: false }
);

const recipientSchema = new mongoose.Schema({
  toServe: Number,
  category: String,
  description: String,
  addressFrom: AddressSchema,
  addressTo: AddressSchema,
  // Where the food should be delivered
  toLocation: { type: PointSchema, index: '2dsphere' },
  // Where the food originates from (if provided for pickup)
  fromLocation: { type: PointSchema, index: '2dsphere' },
  date: Date,
  completed: Boolean,
  donor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  recipient_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

recipientSchema.index({ toLocation: '2dsphere' });
recipientSchema.index({ fromLocation: '2dsphere' });

const Recipients = mongoose.model('Recipients', recipientSchema);

module.exports = { Recipients }