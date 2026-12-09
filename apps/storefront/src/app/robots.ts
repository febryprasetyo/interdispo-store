import type { MetadataRoute } from "next"
import { buildRobots } from "@/lib/seo/robots-rules"
import { getIndexability } from "@/lib/seo/site"

export const dynamic = "force-dynamic"

export default async function robots(): Promise<MetadataRoute.Robots> {
  return buildRobots(await getIndexability())
}
