const axios = require("axios");

const BATCH_SIZE = 50; // Facebook allows up to 50 IDs per request

// Utility to fetch multiple objects by IDs in batches
const batchFetch = async (ids, fbToken, fields) => {
  let results = [];

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batchIds = ids.slice(i, i + BATCH_SIZE);
    const res = await axios.get(`https://graph.facebook.com/v19.0/`, {
      params: {
        access_token: fbToken,
        ids: batchIds.join(","),
        fields: fields,
      },
    });
    results.push(...Object.values(res.data));
  }

  return results;
};

const getCreativeByAccount = async (req, res) => {
  const { accountId } = req.params;
  const fbToken = req.headers["x-facebook-token"];
  const conversionEvent = req.query.conversionEvent || "lead";

  if (!accountId || !fbToken) {
    return res.status(400).json({ error: "Missing accountId or token" });
  }

  try {
    // Step 1: Fetch all paginated insights
    let allInsights = [];
    let nextUrl = `https://graph.facebook.com/v19.0/act_${accountId}/insights`;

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

    // Step 2: Batch fetch all ad objects
    const adIds = allInsights.map((insight) => insight.ad_id);
    const ads = await batchFetch(adIds, fbToken, "id,name,creative");

    // Step 3: Batch fetch all creative objects
    const creativeIds = ads.map((a) => a.creative?.id).filter(Boolean);
    const creatives = await batchFetch(
      creativeIds,
      fbToken,
      "id,name,thumbnail_url,object_story_spec,asset_feed_spec"
    );

    // Map creatives by ID for quick lookup
    const creativeMap = {};
    creatives.forEach((c) => (creativeMap[c.id] = c));

    // Step 4: Map insights + creative data
    const adsWithMetrics = allInsights.map((insight) => {
      const adObj = ads.find((a) => a.id === insight.ad_id);
      const creativeId = adObj?.creative?.id || "N/A";
      const creativeData = creativeMap[creativeId];

      let creativeName = "N/A";
      let creativeType = "UNKNOWN";
      let hook = "N/A";
      let cta = "N/A";
      let body = "N/A";
      let thumbnailUrl = null;
      let title = "N/A";

      if (creativeData) {
        creativeName = creativeData.name || "N/A";
        thumbnailUrl = creativeData.thumbnail_url || null;

        const storySpec = creativeData.object_story_spec;
        const assetFeed = creativeData.asset_feed_spec;

        if (assetFeed) {
          creativeType = "DYNAMIC";
          const headlines =
            assetFeed.titles?.map((t) => t.text).filter(Boolean) || [];
          const bodies =
            assetFeed.bodies?.map((b) => b.text).filter(Boolean) || [];
          const desc =
            assetFeed.descriptions?.map((d) => d.text).filter(Boolean) || [];
          const ctas =
            assetFeed.call_to_actions
              ?.map((c) => c.value?.link_caption || c.value?.type)
              .filter(Boolean) || [];

          title = headlines[0] || desc[0] || "Dynamic Ad";
          hook = headlines.join(" | ") || "Dynamic Creative";
          body = bodies.join(" | ") || desc.join(" | ") || "Dynamic Creative";
          cta = ctas.join(" | ") || "Dynamic CTA";

          if (creativeName.includes("{{")) creativeName = title;
        } else if (storySpec) {
          if (storySpec.video_data) {
            creativeType = "VIDEO";
            title = storySpec.video_data.title || "Video Ad";
            body = storySpec.video_data.message || "N/A";
            cta = storySpec.video_data?.call_to_action?.type || "N/A";
            hook = title;
          } else if (storySpec.link_data) {
            creativeType = "IMAGE/LINK";
            title = storySpec.link_data.name || "Link Ad";
            body = storySpec.link_data.message || "N/A";
            cta = storySpec.link_data?.call_to_action?.type || "N/A";
            hook = title;
          } else if (storySpec.photo_data) {
            creativeType = "PHOTO";
            title = storySpec.photo_data.caption || "Photo Ad";
            hook = title;
          } else if (storySpec.carousel_data) {
            creativeType = "CAROUSEL";
            title = "Carousel Ad";
            hook =
              storySpec.carousel_data.children
                ?.map((c) => c.link || "")
                .join(" | ") || "N/A";
          }
        }
      }

      // Step 5: Calculate conversions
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
        creativeId,
        creativeName,
        //title,
        creativeType,
       // hook,
        cta,
       // body,
        thumbnailUrl,
        device: insight.device_platform || "UNKNOWN",
        ctr: Number(insight.ctr || 0).toFixed(2),
        cvr: Number(cvr || 0).toFixed(2),
        spend: Number(insight.spend || 0),
        dateStart: insight.date_start,
        dateStop: insight.date_stop,
      };
    });

    console.log('All Metric',adsWithMetrics);
    console.log('All Metric size',adsWithMetrics.length);
    
    return res.json(adsWithMetrics);
  } catch (error) {
    console.error("Facebook API error:", error.response?.data || error.message);
    return res.status(500).json({
      error: error.response?.data?.error?.message || error.message,
    });
  }
};

module.exports = getCreativeByAccount;
