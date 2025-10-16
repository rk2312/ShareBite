const express = require('express');
const { Donations } = require('../models/donations');
const { Recipients } = require('../models/recipients');
const authenticateJwt = require('../middlewares/authentication')
const router = express.Router();
const { User } = require('../models/user');
const { sendEmail } = require('../utils/email');
const https = require('https');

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

router.put('/match-donation', authenticateJwt, async (req, res) => {
    try {
        console.log(req.body);
        const updateBody = { ...req.body };
        if (updateBody.addressFrom) {
            const fromLocation = await geocodeAddress(updateBody.addressFrom);
            if (fromLocation) updateBody.fromLocation = fromLocation;
        }
        if (updateBody.addressTo) {
            const toLocation = await geocodeAddress(updateBody.addressTo);
            if (toLocation) updateBody.toLocation = toLocation;
        }
        const request = await Recipients.findByIdAndUpdate(req.headers.request_id, updateBody, { new: true });
        if (request) {
            try {
                const donor = await User.findById(updateBody.donor_id);
                const recipient = await User.findById(request.recipient_id);
                if (recipient?.email) {
                    await sendEmail({
                        to: recipient.email,
                        subject: 'Your request has been accepted',
                        text: `Donor ${donor?.name || donor?.username || ''} accepted your request.`
                    });
                }
            } catch {}
            res.json({ message: 'Matched Successfully!' });
        } else {
            res.status(404).json({ message: 'Not found.' });
        }
    }
    catch {
        res.status(404).json({ message: "Failed." })
    }
});

router.put('/match-recipient', authenticateJwt, async (req, res) => {
    try {
        const updateBody = { ...req.body };
        if (updateBody.addressFrom) {
            const fromLocation = await geocodeAddress(updateBody.addressFrom);
            if (fromLocation) updateBody.fromLocation = fromLocation;
        }
        if (updateBody.addressTo) {
            const toLocation = await geocodeAddress(updateBody.addressTo);
            if (toLocation) updateBody.toLocation = toLocation;
        }
        const request = await Donations.findByIdAndUpdate(req.headers.request_id, updateBody, { new: true });
        if (request) {
            try {
                const donor = await User.findById(request.donor_id);
                const recipient = await User.findById(updateBody.recipient_id);
                if (donor?.email) {
                    await sendEmail({
                        to: donor.email,
                        subject: 'Your donation has been accepted',
                        text: `Recipient ${recipient?.name || recipient?.username || ''} accepted your donation.`
                    });
                }
            } catch {}
            res.json({ message: 'Matched Successfully!' });
        } else {
            res.status(404).json({ message: 'Not found.' });
        }
    }
    catch {
        res.status(404).json({ message: "Failed." })
    }
});

module.exports = router;
