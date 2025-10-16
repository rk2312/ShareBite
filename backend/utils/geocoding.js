const https = require('https');

const buildAddressString = (address) => {
  if (!address) return '';
  const parts = [
    address.street,
    address.city,
    address.state,
    address.postalcode,
    address.country,
  ].filter(Boolean);
  return parts.join(', ');
};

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
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      console.warn('GOOGLE_MAPS_API_KEY not set; skipping geocoding');
      return null;
    }
    const q = buildAddressString(address);
    if (!q) return null;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(q)}&key=${apiKey}`;
    const data = await httpGetJson(url);
    const result = data?.results?.[0];
    const loc = result?.geometry?.location;
    if (!loc) return null;
    return { type: 'Point', coordinates: [loc.lng, loc.lat] };
  } catch (err) {
    console.error('Geocoding failed:', err);
    return null;
  }
}

module.exports = { geocodeAddress, buildAddressString };
