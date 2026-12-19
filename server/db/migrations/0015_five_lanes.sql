-- The Figma has five lanes (solo_stan, fandom_builder, community_fan, fact_checker, shipper); the old list had six.
-- Four old codes have a clear partner; the other two (builder, creator) have none, so their members are asked to pick again (lane = null).
UPDATE "membership" SET "lane" = CASE "lane"
  WHEN 'rider' THEN 'solo_stan'
  WHEN 'fandom_builder' THEN 'fandom_builder'
  WHEN 'analyst' THEN 'fact_checker'
  WHEN 'mutual' THEN 'community_fan'
  ELSE NULL
END
WHERE "lane" IS NOT NULL AND "lane" NOT IN ('solo_stan', 'fandom_builder', 'community_fan', 'fact_checker', 'shipper');
