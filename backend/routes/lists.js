const express = require('express');
const { Donations } = require('../models/donations');
const { Recipients } = require('../models/recipients');
const authenticateJwt = require('../middlewares/authentication')
const router = express.Router();

function parseNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

// Nearby recipient requests (for donors)
router.get('/donations-list', authenticateJwt, async (req, res) => {
  try {
    const { lat, lng, maxKm } = req.query;
    const userLat = parseNumber(lat, null);
    const userLng = parseNumber(lng, null);
    const radiusKm = parseNumber(maxKm, 25);

    let filter = { completed: false };
    if (userLat !== null && userLng !== null) {
      // 2dsphere near query in meters
      filter.toLocation = {
        $near: {
          $geometry: { type: 'Point', coordinates: [userLng, userLat] },
          $maxDistance: radiusKm * 1000,
        },
      };
    }

    const recipientRequests = await Recipients.find(filter).limit(200);
    res.json({ recipientRequests });
  } catch (e) {
    console.error(e);
    res.status(404).json({ message: 'Failed.' });
  }
});

// Nearby donations (for recipients)
router.get('/recipients-list', authenticateJwt, async (req, res) => {
  try {
    const { lat, lng, maxKm } = req.query;
    const userLat = parseNumber(lat, null);
    const userLng = parseNumber(lng, null);
    const radiusKm = parseNumber(maxKm, 25);

    let filter = { completed: false };
    if (userLat !== null && userLng !== null) {
      filter.fromLocation = {
        $near: {
          $geometry: { type: 'Point', coordinates: [userLng, userLat] },
          $maxDistance: radiusKm * 1000,
        },
      };
    }

    const donationRequests = await Donations.find(filter).limit(200);
    res.json({ donationRequests });
  } catch (e) {
    console.error(e);
    res.status(404).json({ message: 'Failed.' });
  }
});

module.exports = router;
