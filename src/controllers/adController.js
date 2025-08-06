const facebookService = require('../services/facebookService');
const { FB_API_VERSION } = require('../config');

exports.getAds = async (req, res) => {
  const { adSetId } = req.params;
  try {
    const accessToken = req.headers['authorization']?.split('Bearer ')[1];
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const fields = req.query.fields ? req.query.fields.split(',') : ['name', 'id', 'status', 'creative'];
    const ads = await facebookService.getAds(adSetId, {
      apiVersion: FB_API_VERSION,
      fields
    });
    return res.json(ads);
  } catch (err) {
    console.error('Failed to fetch ads:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_ads' });
  }
};

exports.createAd = async (req, res) => {
  const { adSetId } = req.params;
  const { name, creative, status } = req.body;
  try {
    const accessToken = req.headers['authorization']?.split('Bearer ')[1];
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    if (!name || !creative) {
      return res.status(400).json({ error: 'missing_required_fields' });
    }
    const ad = await facebookService.createAd(adSetId, {
      apiVersion: FB_API_VERSION,
      name,
      creative,
      status: status || 'PAUSED'
    });
    return res.status(201).json(ad);
  } catch (err) {
    console.error('Failed to create ad:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_create_ad' });
  }
};