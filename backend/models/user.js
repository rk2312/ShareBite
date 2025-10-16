const mongoose = require('mongoose');

const AddressSchema = {
  street: String,
  city: String,
  state: String,
  postalcode: String,
  country: String,
};

const PointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    // [longitude, latitude]
    coordinates: { type: [Number], default: undefined },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema({
  name: String,
  mobileno: String,
  email: String,
  username: String,
  password: String,
  profilePicture: String,
  address: AddressSchema,
  location: { type: PointSchema, index: '2dsphere' },
});

userSchema.index({ location: '2dsphere' });

const User = mongoose.model('User', userSchema);

module.exports = { User };
