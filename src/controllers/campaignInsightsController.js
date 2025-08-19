const facebookService = require('../services/facebookService');
const { FB_API_VERSION } = require('../config');

exports.getCampaignInsights = async (req, res) => {
  const { campaignId } = req.params;
  console.log('Comapin insight is',campaignId);
  try {
    const accessToken = req.headers['x-facebook-token'];
    console.log('Access Token',accessToken);
    
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const { time_range, since, until, fields } = req.query;
    const insights = await facebookService.getCampaignInsights(campaignId,accessToken, {
      apiVersion: FB_API_VERSION,
      fields: fields ? fields.split(',') : undefined,
      time_range: time_range ? JSON.parse(time_range) : undefined,
      since,
      until,
    });

    // Process insights to calculate VTR and CPV
    const data = insights.data && insights.data[0] ? insights.data[0] : {};
    const processedData = {
      campaign_id: data.campaign_id || campaignId,
      impressions: data.impressions || 0,
      reach: data.reach || 0,
      clicks: data.clicks || 0,
      inline_link_clicks: data.inline_link_clicks || 0,
      spend: data.spend || 0,
      cpc: data.cpc || 0,
      cpm: data.cpm || 0,
      ctr: data.ctr || 0,
      frequency: data.frequency || 0,
      bid_amount: data.bid_amount || 0,
      daily_budget: data.daily_budget || 0,
      lifetime_budget: data.lifetime_budget || 0,
      budget_remaining: data.budget_remaining || 0,
      video_views: data.video_views || 0,
      view_through_rate: data.video_30_sec_watched_actions && data.impressions
        ? ((data.video_30_sec_watched_actions.find(a => a.action_type === 'video_view')?.value || 0) / data.impressions * 100).toFixed(2) + '%'
        : '0%',
      average_view_duration: data.video_avg_time_watched_actions?.find(a => a.action_type === 'video_view')?.value || 0,
      cost_per_view: data.video_views && data.spend
        ? (data.spend / data.video_views).toFixed(2)
        : 0,
      actions: data.actions || [],
      action_values: data.action_values || [],
      cost_per_action_type: data.cost_per_action_type || []
    };

    return res.json({ data: processedData, paging: insights.paging });
  } catch (err) {
    console.error('Failed to fetch campaign insights:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_campaign_insights' });
  }
};