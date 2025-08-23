const axios = require("axios");

const getCreativeByAccount = async (req, res) => {
  const { accountId } = req.params;
  const fbToken = req.headers["x-facebook-token"];
  const conversionEvent = req.query.conversionEvent || "lead";

  if (!accountId || !fbToken) {
    return res.status(400).json({ error: "Missing accountId or token" });
  }

  try {
    let allAds = [];
    let nextUrl = `https://graph.facebook.com/v19.0/act_${accountId}/insights`;

    // paginate through all ads at ad level
    while (nextUrl) {
      const insightsRes = await axios.get(nextUrl, {
        params: {
          access_token: fbToken,
          level: "ad",
          fields:
            "ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name," +
            "impressions,clicks,spend,actions,action_values,inline_link_clicks," +
            "cpm,ctr,unique_clicks,date_start,date_stop",
          date_preset: "last_30d",
        },
      });

      const data = insightsRes.data.data || [];

      const adsWithMetrics = await Promise.all(
        data.map(async (insight) => {
          let creativeUrl = "No creative found";
          let creativeType = "UNKNOWN";

          try {
            const adCreativeRes = await axios.get(
              `https://graph.facebook.com/v19.0/${insight.ad_id}`,
              {
                params: {
                  access_token: fbToken,
                  fields: "creative{object_story_spec,asset_feed_spec,thumbnail_url}",
                },
              }
            );

            const creativeData =
              adCreativeRes.data.creative?.object_story_spec || null;

            if (creativeData?.video_data?.video_id) {
              creativeType = "VIDEO";
              creativeUrl = `https://www.facebook.com/video.php?v=${creativeData.video_data.video_id}`;
            } else if (creativeData?.link_data?.image_hash) {
              creativeType = "IMAGE";
              creativeUrl = `https://www.facebook.com/ads/image/${creativeData.link_data.image_hash}/`;
            } else if (creativeData?.carousel_data) {
              creativeType = "CAROUSEL";
            } else if (creativeData?.photo_data?.image_url) {
              creativeType = "PHOTO";
              creativeUrl = creativeData.photo_data.image_url;
            } else if (adCreativeRes.data.creative?.asset_feed_spec) {
              creativeType = "DYNAMIC";
            }
          } catch (e) {
            console.warn(`Failed to fetch creative for ad ${insight.ad_id}`);
          }

          // Map action_values for ROI
          const actionValuesMap = {};
          if (insight.action_values) {
            insight.action_values.forEach((a) => {
              actionValuesMap[a.action_type] = Number(a.value || 0);
            });
          }

          // Calculate spend & ROI
          const spend = Number(insight.spend || 0);
          const roiD1 = spend
            ? (actionValuesMap[conversionEvent] || 0) / spend
            : 0;

          // Calculate CVR
          let conversions = 0;
          if (insight.actions) {
            insight.actions.forEach((a) => {
              if (a.action_type === conversionEvent) {
                conversions += Number(a.value || 0);
              }
            });
          }

          const clicks = Number(insight.clicks || 0);
          const cvr = clicks ? (conversions / clicks) * 100 : 0;

          return {
            adId: insight.ad_id,
            adSetId: insight.adset_id,
            campaignId: insight.campaign_id,
            adName: insight.ad_name,
            campaignName: insight.campaign_name,
            adSetName: insight.adset_name,
            creative: creativeUrl,
            creativeType: creativeType,
            roiD1: roiD1.toFixed(2),
            roiD7: roiD1.toFixed(2),
            ctr: Number(insight.ctr || 0).toFixed(2),
            cvr: cvr.toFixed(2),
            spend: spend.toFixed(2),
            impressions: Number(insight.impressions || 0),
            clicks: clicks,
            inlineLinkClicks: Number(insight.inline_link_clicks || 0),
            cpm: Number(insight.cpm || 0).toFixed(2),
            uniqueClicks: Number(insight.unique_clicks || 0),
            dateStart: insight.date_start,
            dateStop: insight.date_stop,
          };
        })
      );

      allAds = allAds.concat(adsWithMetrics);
      nextUrl = insightsRes.data.paging?.next || null;
    }

    return res.json(allAds);
  } catch (error) {
    console.error("Facebook API error:", error.response?.data || error.message);
    return res.status(500).json({
      error: error.response?.data?.error?.message || error.message,
    });
  }
};

module.exports = getCreativeByAccount;
