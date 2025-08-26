const axios = require("axios");

const getImpressionsByAd = async (req, res) => {
  console.log("In getImpressionsByAd");
  console.log("req.headers:", req.headers);

  const { adId } = req.params;
  const { fbToken } = req.query;

  if (!adId || !fbToken) {
    return res.status(400).json({ error: "Missing adId or token" });
  }

  try {
    const insightsRes = await axios.get(
      `https://graph.facebook.com/v22.0/${adId}/insights`,
      {
        params: {
          access_token: fbToken,
          fields: "impressions,spend,clicks,cpc,cpm,actions", 
          date_preset: "last_30d",
        },
      }
    );

    const insights = insightsRes.data.data?.[0] || {};

    let linkClicks = 0;
    if (insights.actions) {
      insights.actions.forEach((a) => {
        if (a.action_type === "link_click") {
          linkClicks += Number(a.value || 0);
        }
      });
    }

    const dataSummary = {
      impressions: Number(insights.impressions || 0),
      spend: Number(insights.spend || 0),
      clicks: Number(insights.clicks || 0),
      linkClicks,
      cpc: insights.cpc ? parseFloat(insights.cpc).toFixed(2) : null,
      cpm: insights.cpm ? parseFloat(insights.cpm).toFixed(2) : null,
    };

    const creativeRes = await axios.get(
      `https://graph.facebook.com/v22.0/${adId}`,
      {
        params: {
          access_token: fbToken,
          fields:
            "creative{image_url,thumbnail_url,object_type,object_story_spec}",
        },
      }
    );

    const creative = creativeRes.data.creative || {};
    let mediaUrl = null;

    if (creative.image_url) {
      mediaUrl = creative.image_url;
    } else if (creative.thumbnail_url) {
      mediaUrl = creative.thumbnail_url;
    } else if (
      creative.object_story_spec?.video_data?.image_url
    ) {
      mediaUrl = creative.object_story_spec.video_data.image_url;
    }

    return res.json({
      adId,
      ...dataSummary,
      creative: {
        type: creative.object_type || "unknown",
        mediaUrl,
      },
    });
  } catch (error) {
    console.error(
      "Facebook Ad Insights API error:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      error: error.response?.data?.error?.message || error.message,
    });
  }
};

module.exports = getImpressionsByAd;
