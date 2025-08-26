const fs = require("fs");
const axios = require("axios");

const API_VERSION = "v22.0";
const LIMIT = 100;
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`;

const sleep = (ms) => new Promise(res => setTimeout(res, ms));

const fetchAll = async (url, params) => {
  let results = [];
  let nextUrl = url;
  let requestParams = { ...params };

  while (nextUrl) {
    try {
      const res = await axios.get(nextUrl, { params: requestParams });
      results.push(...(res.data.data || []));
      nextUrl = res.data.paging?.next || null;
      requestParams = null;
    } catch (err) {
      console.warn(`[WARN] ${url} -> ${err.response?.status} ${err.response?.data?.slice?.(0, 200)}`);
      break;
    }
  }
  return results;
};

const chunks = (arr, size) => {
  const result = [];
  for (let i = 0; i < arr.length; i += size) result.push(arr.slice(i, i + size));
  return result;
};

const resolveImageHashes = async (ADIMAGES_URL, ACCESS_TOKEN, hashes, batchSize = 50, sleepMs = 0) => {
  const out = Object.fromEntries(hashes.map(h => [h, null]));
  if (!hashes.length) return out;

  for (const group of chunks(hashes, batchSize)) {
    try {
      const res = await axios.get(ADIMAGES_URL, {
        params: {
          access_token: ACCESS_TOKEN,
          fields: "hash,url",
          hashes: JSON.stringify(group),
          limit: group.length
        }
      });
      (res.data.data || []).forEach(item => {
        if (item.hash in out) out[item.hash] = item.url;
      });
    } catch (err) {
      console.warn(`[IMG WARN] /adimages -> ${err.response?.status} ${err.response?.data?.slice?.(0, 200)}`);
    }
    if (sleepMs) await sleep(sleepMs);
  }
  return out;
};

const resolveVideos = async (BASE_URL, ACCESS_TOKEN, videoIds, sleepMs = 0) => {
  const out = Object.fromEntries(videoIds.map(v => [v, { source: null, permalink_url: null }]));
  for (const vid of videoIds) {
    try {
      const res = await axios.get(`${BASE_URL}/${vid}`, {
        params: { fields: "source,permalink_url", access_token: ACCESS_TOKEN }
      });
      out[vid] = { source: res.data.source, permalink_url: res.data.permalink_url };
    } catch (err) {
      console.warn(`[VID WARN] ${vid}: ${err.response?.status} ${err.response?.data?.slice?.(0, 160)}`);
    }
    if (sleepMs) await sleep(sleepMs);
  }
  return out;
};

const getCreativeByAccount = async (req, res) => {
  const { accountId } = req.params;
  const ACCESS_TOKEN = req.headers["x-facebook-token"];
  console.log('Token is', accountId);

  if (!accountId || !ACCESS_TOKEN) {
    return res.status(400).json({ error: "Missing accountId or token" });
  }

  const INSIGHTS_URL = `${BASE_URL}/act_${accountId}/insights`;
  const ADS_URL = `${BASE_URL}/act_${accountId}/ads`;
  const ADIMAGES_URL = `${BASE_URL}/act_${accountId}/adimages`;

  try {
    // 1) Fetch Insights
    const insightsData = await fetchAll(INSIGHTS_URL, {
      access_token: ACCESS_TOKEN,
      level: "ad",
      fields: "ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,impressions,clicks,spend",
      limit: LIMIT
    });
    const insightsMap = Object.fromEntries(insightsData.map(row => [row.ad_id, row]));

    // 2) Fetch Ads
    const adsData = await fetchAll(ADS_URL, {
      access_token: ACCESS_TOKEN,
      fields: `
        id,name,configured_status,effective_status,created_time,updated_time,
        ad_review_feedback,issues_info,
        adset{id,name,status,effective_status,start_time,end_time},
        campaign{id,name,status,effective_status},
        adcreatives{id,name,asset_feed_spec{titles{text},bodies{text},images{hash},videos{video_id}}}
      `,
      limit: LIMIT
    });

    // 3) Merge data & collect media
    const merged = [];
    const allImageHashes = new Set();
    const allVideoIds = new Set();

    for (const ad of adsData) {
      const adId = ad.id;
      const creativeList = [];

      for (const creative of ad.adcreatives?.data || []) {
        const afs = creative.asset_feed_spec || {};
        const imgHashes = (afs.images || []).map(i => i.hash).filter(Boolean);
        imgHashes.forEach(h => allImageHashes.add(h));
        const vids = (afs.videos || []).map(v => v.video_id).filter(Boolean);
        vids.forEach(v => allVideoIds.add(v));

        creativeList.push({
          creative_id: creative.id,
          creative_name: creative.name,
          titles: (afs.titles || []).map(t => t.text).filter(Boolean),
          bodies: (afs.bodies || []).map(b => b.text).filter(Boolean),
          images: imgHashes,
          image_urls: [],
          video_ids: vids,
          videos_resolved: []
        });
      }

      const kpis = insightsMap[adId];
      const adset = ad.adset || {};
      const camp = ad.campaign || {};

      let deliveryClass = "NoKPIs";
      if (kpis) {
        const imp = parseInt(kpis.impressions || 0);
        const spend = parseFloat(kpis.spend || 0.0);
        deliveryClass = (imp === 0 && spend === 0.0) ? "HasKPIs: ZeroMetricsReturned" : "HasKPIs";
      } else {
        const parentInactive = [ad.effective_status, adset.effective_status, camp.effective_status].some(s => s && s !== "ACTIVE");
        deliveryClass = parentInactive ? "NoKPIs: NotDelivering" : "NoKPIs: NoDeliveryInWindow";
      }

      merged.push({
        ad_id: adId,
        ad_name: ad.name,
        configured_status: ad.configured_status,
        effective_status: ad.effective_status,
        campaign: { id: camp.id, name: camp.name, status: camp.status, effective_status: camp.effective_status },
        adset: { id: adset.id, name: adset.name, status: adset.status, effective_status: adset.effective_status, start_time: adset.start_time, end_time: adset.end_time },
        review_feedback: ad.ad_review_feedback,
        issues_info: ad.issues_info,
        kpis: kpis || {},
        delivery_class: deliveryClass,
        created_time: ad.created_time,
        updated_time: ad.updated_time,
        creatives: creativeList
      });
    }

    // 4) Resolve media
    const imageUrlMap = await resolveImageHashes(ADIMAGES_URL, ACCESS_TOKEN, [...allImageHashes]);
    const videoMetaMap = await resolveVideos(BASE_URL, ACCESS_TOKEN, [...allVideoIds]);

    for (const item of merged) {
      for (const cr of item.creatives) {
        cr.image_urls = cr.images.map(h => imageUrlMap[h]);
        cr.videos_resolved = cr.video_ids.map(vid => ({ video_id: vid, source: videoMetaMap[vid]?.source, permalink_url: videoMetaMap[vid]?.permalink_url }));
      }
    }
    const filtered = merged.filter(item => Object.keys(item.kpis).length > 0);

    // 6) Return as JSON
    return res.json({
      filteredMerged: filtered,
      summary: {
        ads_fetched: adsData.length,
        insights_rows: insightsData.length,
        unique_images: allImageHashes.size,
        unique_videos: allVideoIds.size,
        returned_ads: filtered.length
      },
      // merged,
    });

  } catch (error) {
    console.error("Facebook API error:", error.response?.data || error.message);
    return res.status(500).json({ error: error.response?.data?.error?.message || error.message });
  }
};

module.exports = getCreativeByAccount;
