const facebookService = require('../services/facebookService');
const { FB_API_VERSION } = require('../config');

exports.getAdSets = async (req, res) => {
  const { campaignId } = req.params;
  try {
    const accessToken = req.headers['authorization']?.split('Bearer ')[1];
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const fields = req.query.fields ? req.query.fields.split(',') : ['name', 'id', 'status', 'daily_budget', 'targeting'];
    const adSets = await facebookService.getAdSets(campaignId, {
      apiVersion: FB_API_VERSION,
      fields
    });
    return res.json(adSets);
  } catch (err) {
    console.error('Failed to fetch ad sets:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_ad_sets' });
  }
};

exports.getAdSetActivities = async (req, res) => {
  const { adSetId } = req.params;
  try {
    const accessToken = req.headers['authorization']?.split('Bearer ')[1];
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const fields = req.query.fields ? req.query.fields.split(',') : ['event_time', 'actor_name', 'translated_event_type'];
    const { time_range, since, until, limit, after } = req.query;
    const activities = await facebookService.getAdSetActivities(adSetId, {
      apiVersion: FB_API_VERSION,
      fields,
      time_range: time_range ? JSON.parse(time_range) : undefined,
      since,
      until,
      limit: limit ? parseInt(limit) : undefined,
      after
    });
    return res.json(activities);
  } catch (err) {
    console.error('Failed to fetch ad set activities:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_ad_set_activities' });
  }
};