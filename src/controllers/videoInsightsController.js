const facebookService = require('../services/facebookService');
const { FB_API_VERSION } = require('../config');

exports.getVideoAdInsights = async (req, res) => {
  const { adId } = req.params;
  try {
    const accessToken = req.headers['authorization']?.split('Bearer ')[1];
    if (!accessToken) {
      return res.status(401).json({ error: 'missing_access_token' });
    }
    const { time_range, since, until, fields } = req.query;
    const insights = await facebookService.getVideoAdInsights(adId, {
      apiVersion: FB_API_VERSION,
      fields: fields ? fields.split(',') : undefined,
      time_range: time_range ? JSON.parse(time_range) : undefined,
      since,
      until
    });

    // Calculate VTR and Completion Rate if relevant fields are included
    const data = insights.data && insights.data[0] ? insights.data[0] : {};
    const processedData = {
      video_views: data.video_views || 0,
      impressions: data.impressions || 0,
      reach: data.reach || 0,
      view_through_rate: data.video_30_sec_watched_actions && data.impressions
        ? ((data.video_30_sec_watched_actions[0]?.value || 0) / data.impressions * 100).toFixed(2) + '%'
        : '0%',
      average_view_duration: data.video_avg_time_watched_actions?.[0]?.value || 0,
      // Note: Completion rate requires video length, which isn't available in insights.
      // You may need to store video length separately or fetch from creative details.
    };

    return res.json({ data: processedData, paging: insights.paging });
  } catch (err) {
    console.error('Failed to fetch video ad insights:', err.response?.data || err.message);
    return res.status(500).json({ error: 'failed_to_fetch_video_insights' });
  }
};