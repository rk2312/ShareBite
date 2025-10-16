const express = require('express');
const { Recipients } = require('../models/recipients');
const { Donations } = require('../models/donations');
const authenticateJwt = require('../middlewares/authentication');
const { User } = require('../models/user');
const https = require('https');
const router = express.Router();
const { sendEmail } = require('../utils/email');

function httpGetJson(url) {
    return new Promise((resolve, reject) => {
        https
            .get(url, (res) => {
                let data = '';
                res.on('data', (chunk) => (data += chunk));
                res.on('end', () => {
                    try {
                        resolve(JSON.parse(data));
                    } catch (e) {
                        reject(e);
                    }
                });
            })
            .on('error', reject);
    });
}

async function geocodeAddress(address) {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) return null;
    const parts = [address?.street, address?.city, address?.state, address?.postalcode, address?.country]
        .filter(Boolean)
        .join(', ');
    if (!parts) return null;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(parts)}&key=${apiKey}`;
    try {
        const data = await httpGetJson(url);
        const result = data?.results?.[0];
        const loc = result?.geometry?.location;
        if (!loc) return null;
        return { type: 'Point', coordinates: [loc.lng, loc.lat] };
    } catch {
        return null;
    }
}

router.post('/new-donation', authenticateJwt, async (req, res) => {
    let newDonation = req.body;
    const currentUser = await User.findOne({ username: req.user.username });
    newDonation = {
        addressFrom: currentUser.address,
        donor_id: currentUser._id,
        completed: false,
        date: new Date(),
        ...newDonation
    }
    // attach coordinates
    const fromLocation = await geocodeAddress(newDonation.addressFrom);
    if (fromLocation) newDonation.fromLocation = fromLocation;
    if (newDonation.addressTo) {
        const toLocation = await geocodeAddress(newDonation.addressTo);
        if (toLocation) newDonation.toLocation = toLocation;
    }
    const newRequest = new Donations(newDonation);
    await newRequest.save();
    try {
        if (newRequest.fromLocation) {
            const nearbyUsers = await User.find({
                _id: { $ne: currentUser._id },
                location: {
                    $near: {
                        $geometry: newRequest.fromLocation,
                        $maxDistance: 25000, // 25 km
                    },
                },
            }).limit(50);
            for (const u of nearbyUsers) {
                if (!u.email) continue;
                await sendEmail({
                    to: u.email,
                    subject: 'New donation available near you',
                    text: `A new donation (${newRequest.category}) is available near ${newRequest.addressFrom?.city || 'you'}.`,
                });
            }
        }
    } catch {}
    res.json({ message: 'Created successfully' });
});

router.post('/new-request', authenticateJwt, async (req, res) => {
    let newRecipient = req.body;
    const currentUser = await User.findOne({ username: req.user.username });
    newRecipient = {
        recipient_id: currentUser._id,
        completed: false,
        date: new Date(),
        ...newRecipient
    }
    // attach coordinates
    if (newRecipient.addressFrom) {
        const fromLocation = await geocodeAddress(newRecipient.addressFrom);
        if (fromLocation) newRecipient.fromLocation = fromLocation;
    }
    if (newRecipient.addressTo) {
        const toLocation = await geocodeAddress(newRecipient.addressTo);
        if (toLocation) newRecipient.toLocation = toLocation;
    }
    const newRequest = new Recipients(newRecipient);
    await newRequest.save();
    try {
        if (newRequest.toLocation) {
            const nearbyUsers = await User.find({
                _id: { $ne: currentUser._id },
                location: {
                    $near: {
                        $geometry: newRequest.toLocation,
                        $maxDistance: 25000, // 25 km
                    },
                },
            }).limit(50);
            for (const u of nearbyUsers) {
                if (!u.email) continue;
                await sendEmail({
                    to: u.email,
                    subject: 'New food request near you',
                    text: `A new request (${newRequest.category}) needs help near ${newRequest.addressTo?.city || 'you'}.`,
                });
            }
        }
    } catch {}
    res.json({ message: 'Created successfully' });
});
router.get('/my-request', authenticateJwt, async (req, res) => {
    try{
    const currentUser = await User.findOne({ username: req.user.username });
    //  console.log(currentUser);
    const requests = await Recipients.find({ recipient_id: currentUser._id });
    // console.log(requests);
    res.json({ requests });
    }
    catch{
        res.status(404).json({ message: "Failed." })
    }
});
router.get('/my-donation', authenticateJwt, async (req, res) => {
    try {
        const currentUser = await User.findOne({ username: req.user.username });
        const donations = await Donations.find({ donor_id: currentUser._id });
        res.json({ donations });
    } catch (error) {
        console.error(error);
        res.status(404).json({ message: "Failed to fetch donations." });
    }
});

module.exports = router;