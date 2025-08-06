const axios = require('axios');

/**
 * Generate Facebook OAuth URL with valid standard scopes only.
 * @param { id, redirectUri, apiVersion }
 */
exports.generateAuthUrl = ({ id, redirectUri, apiVersion }) => {
  return `https://www.facebook.com/${apiVersion}/dialog/oauth` +
    `?client_id=${id}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=public_profile,email` +
    `&response_type=code`;
};

/**
 * Exchange authorization code for a long-lived access token.
 * @param code Authorization code returned from callback
 * @param { id, secret, redirectUri, apiVersion }
 */
exports.exchangeToken = async (code, { id, secret, redirectUri, apiVersion }) => {
  // Step 1: Get short-lived token
  const short = await axios.get(`https://graph.facebook.com/${apiVersion}/oauth/access_token`, {
    params: {
      client_id: id,
      client_secret: secret,
      redirect_uri: redirectUri,
      code
    }
  });

  // Step 2: Exchange for long-lived token (~60 days)
  const long = await axios.get(`https://graph.facebook.com/${apiVersion}/oauth/access_token`, {
    params: {
      grant_type: 'fb_exchange_token',
      client_id: id,
      client_secret: secret,
      fb_exchange_token: short.data.access_token
    }
  });

  return {
    accessToken: long.data.access_token,
    expiresIn: long.data.expires_in
  };
};
