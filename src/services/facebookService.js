const axios = require('axios');

// /**
//  * Generate Facebook OAuth URL with valid standard scopes only.
//  * @param { id, redirectUri, apiVersion }
//  */
exports.generateAuthUrl = ({ id, redirectUri, apiVersion }) => {
  return `https://www.facebook.com/${apiVersion}/dialog/oauth` +
    `?client_id=${id}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=public_profile,email,ads_management,business_management` +
    `&response_type=code`;
};

/**
 * Exchange authorization code for a long-lived access token.
 * @param code Authorization code returned from callback
 * @param { id, secret, redirectUri, apiVersion }
 */
exports.exchangeToken = async (code, { id, secret, redirectUri, apiVersion }) => {
  const short = await axios.get(`https://graph.facebook.com/${apiVersion}/oauth/access_token`, {
    params: {
      client_id: id,
      client_secret: secret,
      redirect_uri: redirectUri,
      code
    }
  });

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

/**
 * List ad accounts for the enticated user.
 * @param accessToken User access token
 * @param { apiVersion, fields }
 */
exports.listAdAccounts = async (accessToken, { apiVersion, fields }) => {
  const response = await axios.get(`https://graph.facebook.com/${apiVersion}/me/adaccounts`, {
    params: {
      access_token: accessToken,
      fields: fields ? fields.join(',') : 'name,account_id,status'
    }
  });
  return response.data;
};

/**
 * Get details of a specific ad account.
 * @param accountId Ad account ID (e.g., act_123456)
 * @param { apiVersion, fields }
 */
exports.getAdAccountDetails = async (accountId, accessToken, { apiVersion, fields }) => {
  const response = await axios.get(`https://graph.facebook.com/${apiVersion}/${accountId}`, {
    params: {
      access_token: accessToken,
      fields: fields ? fields.join(',') : 'name,business_name,account_status,balance,currency'
    }
  });
  return response.data;
};

/**
 * Get campaigns for an ad account.
 * @param accountId Ad account ID (e.g., act_123456)
 * @param { apiVersion, fields }
 */
exports.getCampaigns = async (accountId, accessToken, { apiVersion, fields }) => {
  // Always include lifetime_budget
  const defaultFields = ['name', 'id', 'status', 'objective', 'lifetime_budget'];
  const finalFields = fields && fields.length > 0
    ? [...new Set([...fields, 'lifetime_budget'])] // merge and dedupe
    : defaultFields;

  const response = await axios.get(
    `https://graph.facebook.com/${apiVersion}/${accountId}/campaigns`,
    {
      params: {
        access_token: accessToken,
        fields: finalFields.join(',')
      }
    }
  );

  console.log('--', response.data);
  return response.data;
};

/**
 * Create a new campaign.
 * @param accountId Ad account ID (e.g., act_123456)
 * @param { apiVersion, name, objective, status }
 */
exports.createCampaign = async (accountId, { apiVersion, name, objective, status }) => {
  const response = await axios.post(`https://graph.facebook.com/${apiVersion}/${accountId}/campaigns`, {
    name,
    objective,
    status,
    access_token: accessToken
  });
  return response.data;
};

/**
 * Get ad sets for a campaign.
 * @param campaignId Campaign ID
 * @param { apiVersion, fields }
 */
exports.getAdSets = async (campaignId, accessToken, { apiVersion, fields }) => {
  const response = await axios.get(`https://graph.facebook.com/${apiVersion}/${campaignId}/adsets`, {
    params: {
      access_token: accessToken,
      fields: fields ? fields.join(',') : 'name,id,status,daily_budget,targeting'
    }
  });
  return response.data;
};

/**
 * Get activities for an ad set.
 * @param adSetId Ad set ID
 * @param { apiVersion, fields, time_range, since, until, limit, after }
 */
exports.getAdSetActivities = async (adSetId, accessToken, { apiVersion, fields, time_range, since, until, limit, after }) => {
  const params = {
    access_token: accessToken,
    fields: fields ? fields.join(',') : 'event_time,actor_name,translated_event_type'
  };
  if (time_range) params.time_range = JSON.stringify(time_range);
  else {
    if (since) params.since = since;
    if (until) params.until = until;
  }
  if (limit) params.limit = limit;
  if (after) params.after = after;

  const response = await axios.get(`https://graph.facebook.com/${apiVersion}/${adSetId}/activities`, { params });
  return response.data;
};

/**
 * Get ads for an ad set.
 * @param adSetId Ad set ID
 * @param { apiVersion, fields }
 */
exports.getAds = async (adSetId, { apiVersion, fields }) => {
  const response = await axios.get(`https://graph.facebook.com/${apiVersion}/${adSetId}/ads`, {
    params: {
      access_token: accessToken,
      fields: fields ? fields.join(',') : 'name,id,status,creative'
    }
  });
  return response.data;
};

/**
 * Create a new ad.
 * @param adSetId Ad set ID
 * @param { apiVersion, name, creative, status }
 */
exports.createAd = async (adSetId, { apiVersion, name, creative, status }) => {
  const response = await axios.post(`https://graph.facebook.com/${apiVersion}/${adSetId}/ads`, {
    name,
    adset_id: adSetId,
    creative,
    status,
    access_token: accessToken
  });
  return response.data;
};

/**
 * Get video ad insights for KPIs like views, impressions, reach, VTR, and average view duration.
 * @param adId Ad ID
 * @param { apiVersion, fields, time_range, since, until }
 */
exports.getVideoAdInsights = async (adId, { apiVersion, fields, time_range, since, until }) => {
  const params = {
    access_token: accessToken,
    fields: fields ? fields.join(',') : 'video_views,impressions,reach,video_30_sec_watched_actions,video_avg_time_watched_actions',
    level: 'ad'
  };
  if (time_range) params.time_range = JSON.stringify(time_range);
  else {
    if (since) params.since = since;
    if (until) params.until = until;
  }

  const response = await axios.get(`https://graph.facebook.com/${apiVersion}/${adId}/insights`, { params });
  return response.data;
};

/**
 * Get campaign insights for specified KPIs, including video metrics.
 * @param campaignId Campaign ID
 * @param { apiVersion, fields, time_range, since, until }
 */
exports.getCampaignInsights = async (campaignId, accessToken, { apiVersion, fields, time_range, since, until }) => {
  console.log('Get compains Called');

  const defaultFields = [
    'campaign_id', 'adset_id', 'ad_id', 'impressions', 'reach', 'clicks', 'inline_link_clicks',
    'spend', 'actions', 'action_values', 'cost_per_action_type', 'cpc', 'cpm', 'ctr', 'frequency',
    // 'bid_amount', 'daily_budget', 'lifetime_budget', 'budget_remaining',
    // 'video_views', 'video_30_sec_watched_actions', 'video_avg_time_watched_actions'
  ];
  const params = {
    access_token: accessToken,
    fields: fields ? fields.join(',') : defaultFields.join(','),
    // level: 'campaign'
    breakdowns: "gender",
    level: "adset"
  };
  if (time_range) params.time_range = JSON.stringify(time_range);
  else {
    if (since) params.since = since;
    if (until) params.until = until;
  }

  const response = await axios.get(`https://graph.facebook.com/${apiVersion}/${campaignId}/insights`, { params });
  return response.data;
};

exports.getInsightsbyAccountId = async (
  adAccountId,
  accessToken,
  { apiVersion, fields, time_range, since, until, breakdowns, level }
) => {

  const defaultFields = [
    "campaign_id",
    "adset_id",
    "ad_id",
    "impressions",
    "reach",
    "clicks",
    "inline_link_clicks",
    "spend",
    "actions",
    "action_values",
    "cost_per_action_type",
    "cpc",
    "cpm",
    "ctr",
    "frequency",
  ];

  const params = {
    access_token: accessToken,
    fields: fields ? fields.join(",") : defaultFields.join(","),
  };

  if (level) params.level = level;
  if (breakdowns) params.breakdowns = breakdowns;

  if (time_range) {
    params.time_range = JSON.stringify(time_range);
  } else {
    if (since) params.since = since;
    if (until) params.until = until;
  }


  const response = await axios.get(
    `https://graph.facebook.com/${apiVersion}/${adAccountId}/insights`,
    { params }
  );
  return response.data;
};

exports.getAdsetDetails = async (adsetId, accessToken, apiVersion = "v21.0") => {
  const url = `https://graph.facebook.com/${apiVersion}/${adsetId}`;
  const params = {
    fields: "bid_strategy,budget_remaining",
    access_token: accessToken,
  };

  const response = await axios.get(url, { params });
  return response.data;
};