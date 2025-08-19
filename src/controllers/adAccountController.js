const facebookService = require('../services/facebookService');
const { FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, OAUTH_REDIRECT_URI, FB_API_VERSION } = require('../config');

exports.getAdAccounts = async (req, res) => {
  try {
    const accessToken = req.headers['x-facebook-token'];
    
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const adAccounts = await facebookService.listAdAccounts(accessToken, {
      apiVersion: FB_API_VERSION,
      fields: ['name', 'account_id', 'status']
    });
    return res.json(adAccounts);
  } catch (err) {
    console.error('Failed to fetch ad accounts:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_ad_accounts' });
  }
};

exports.getAdAccountDetails = async (req, res) => {
  try {
     const accessToken = req.headers['x-facebook-token'];
     const { accountId } = req.params;
     console.log('Facebook Token is',accessToken);
     console.log('Account Id is',accountId);
     
     
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const fields = req.query.fields ? req.query.fields.split(',') : ['name', 'business_name', 'account_status', 'balance', 'currency'];
    const details = await facebookService.getAdAccountDetails(`act_${accountId}`,accessToken, {
      apiVersion: FB_API_VERSION,
      fields
    });
    return res.json(details);  
  } catch (err) {
    console.error('Failed to fetch ad account details:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_ad_account_details' });
  }
};