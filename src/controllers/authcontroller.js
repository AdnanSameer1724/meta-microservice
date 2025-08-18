const facebookService = require('../services/facebookService');
const { FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, OAUTH_REDIRECT_URI, FB_API_VERSION } = require('../config');

exports.login = (req, res) => {
  const { state } = req.query;
  const authUrl = facebookService.generateAuthUrl({
    id: FACEBOOK_APP_ID,
    redirectUri: OAUTH_REDIRECT_URI,
    apiVersion: FB_API_VERSION,
    state
  });
  return res.redirect(authUrl);
};

exports.callback = async (req, res) => {
  const { code, error, error_description } = req.query;
  console.log("code:", code);
  try {
    const { accessToken, expiresIn } = await facebookService.exchangeToken(code, {
      id: FACEBOOK_APP_ID,
      secret: FACEBOOK_APP_SECRET,
      redirectUri: OAUTH_REDIRECT_URI,
      apiVersion: FB_API_VERSION
    });
    console.log("accessToken:", accessToken);
    return res.json({ accessToken: accessToken, expiresIn: expiresIn });
  } catch (err) {
    console.error('Token exchange failed:', err.response?.data || err.message);
    return res.status(500).json({ error: 'token_exchange_failed' });
  }
};
