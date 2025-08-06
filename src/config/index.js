require('dotenv').config();

module.exports = {
  FACEBOOK_APP_ID: process.env.FACEBOOK_APP_ID,
  FACEBOOK_APP_SECRET: process.env.FACEBOOK_APP_SECRET,
  OAUTH_REDIRECT_URI: process.env.OAUTH_REDIRECT_URI,
  FB_API_VERSION: process.env.FB_API_VERSION || 'v22.0'
};
