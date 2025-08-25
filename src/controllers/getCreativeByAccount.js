const axios = require("axios");

const getCreativeByAccount = async (req, res) => {
  const { accountId } = req.params;
  const fbToken = req.headers["x-facebook-token"];
  const conversionEvent = req.query.conversionEvent || "lead";

  if (!accountId || !fbToken) {
    return res.status(400).json({ error: "Missing accountId or token" });
  }

  try {
    let allInsights = [];
    let nextUrl = `https://graph.facebook.com/v19.0/act_${accountId}/insights`;

    // Step 1: Fetch all paginated insights first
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
          breakdowns: "device_platform",
        },
      });

      allInsights = allInsights.concat(insightsRes.data.data || []);
      nextUrl = insightsRes.data.paging?.next || null;
    }

    // Step 2: Fetch all creative data concurrently after getting all insights
    const adsWithMetrics = await Promise.all(
      allInsights.map(async (insight) => {
        let creative = "No creative found";
        let creativeType = "UNKNOWN";
        let hook = "N/A";
        let cta = "N/A";
        let body = "N/A";
        let thumbnailUrl = null;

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

          const creativeData = adCreativeRes.data.creative;
          if (creativeData) {
            thumbnailUrl = creativeData.thumbnail_url || null;

            const storySpec = creativeData.object_story_spec;
            if (storySpec) {
              hook = storySpec.link_data?.name || storySpec.video_data?.title || "N/A";
              body = storySpec.link_data?.message || storySpec.video_data?.call_to_action?.value?.link_caption || "N/A";
              cta = storySpec.link_data?.call_to_action?.type || storySpec.video_data?.call_to_action?.type || "N/A";

              if (storySpec.video_data) creativeType = "VIDEO";
              else if (storySpec.link_data) creativeType = "IMAGE/LINK";
              else if (storySpec.photo_data) creativeType = "PHOTO";
              else if (storySpec.carousel_data) creativeType = "CAROUSEL";
            }
            if (creativeData.asset_feed_spec) {
              creativeType = "DYNAMIC";
              const headlines = creativeData.asset_feed_spec.titles?.map(t => t.text) || [];
              const bodies = creativeData.asset_feed_spec.bodies?.map(b => b.text) || [];
              const ctas = creativeData.asset_feed_spec.call_to_actions?.map(c => c.value?.link_caption) || [];

              hook = headlines.join(" | ");
              body = bodies.join(" | ");
              cta = ctas.join(" | ");
            }
            creative = JSON.stringify(creativeData);
          }
        } catch (e) {
          console.warn(`Failed to fetch creative for ad ${insight.ad_id}`);
        }

        // conversions by action Type Lead
        let conversions = 0;
        if (insight.actions) {
          insight.actions.forEach((a) => {
            if (a.action_type.toLowerCase() === conversionEvent.toLowerCase()) {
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
          // creative,
          creativeType,
          hook,
          cta,
          body,
          thumbnailUrl,
          device: insight.device_platform || "UNKNOWN",
          ctr: Number(insight.ctr || 0).toFixed(2),
          cvr:Number(cvr || 0).toFixed(2),
          spend: Number(insight.spend || 0),
          dateStart: insight.date_start,
          dateStop: insight.date_stop,
        };
      })
    );
    console.log('Ads With Metrics...',adsWithMetrics);
    return res.json(adsWithMetrics);
  } catch (error) {
    console.error("Facebook API error:", error.response?.data || error.message);
    return res.status(500).json({
      error: error.response?.data?.error?.message || error.message,
    });
  }
};

module.exports = getCreativeByAccount;