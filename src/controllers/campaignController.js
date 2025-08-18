const facebookService = require('../services/facebookService');
const { FB_API_VERSION } = require('../config');

exports.getCampaigns = async (req, res) => {
  const { accountId } = req.params;
  console.log("accountId in camp:", accountId);
  try {
    const accessToken = req.headers['x-facebook-token'];
    console.log("accessToken in micro campaign:", accessToken);
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const fields = req.query.fields ? req.query.fields.split(',') : ['name', 'id', 'status', 'objective'];
    const campaigns = await facebookService.getCampaigns(`act_${accountId}`, accessToken, {
      apiVersion: FB_API_VERSION,
      fields,
    });
    console.log("campaigns result:", campaigns);
    return res.json(campaigns);
  } catch (err) {
    console.error('Failed to fetch campaigns:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_campaigns' });
  }
};

exports.createCampaign = async (req, res) => {
  const { accountId } = req.params;
  const { name, objective, status } = req.body;
  try {
    const accessToken = req.headers['x-facebook-token'];
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    if (!name || !objective) {
      return res.status(400).json({ error: 'missing_required_fields' });
    }
    const campaign = await facebookService.createCampaign(`act_${accountId}`, {
      apiVersion: FB_API_VERSION,
      name,
      objective,
      status: status || 'PAUSED'
    });
    return res.status(201).json(campaign);
  } catch (err) {
    console.error('Failed to create campaign:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_create_campaign' });
  }
};