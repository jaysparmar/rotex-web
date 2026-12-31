import { CareerHeroSection } from "@/components/sections/career-hero-section";
import { CareerValuesSection } from "@/components/sections/career-values-section";
import { CareerGallerySection } from "@/components/sections/career-gallery-section";
import { CareerWhySection } from "@/components/sections/career-why-section";
import { CareerPortalSection } from "@/components/sections/career-portal-section";
import { CareerFormSection } from "@/components/sections/career-form-section";
import type { Metadata } from "next";
import { fetchCareerSection } from "@/lib/site-api";
import { prisma } from "@/lib/prisma";
import { getPageSeo, buildMetadata, SITE_METADATA_FALLBACK } from "@/lib/seo";
import { SeoJsonLd } from "@/components/seo/seo-json-ld";

type CtaButton = { label: string; href: string };
type HeroData = { title: string; description: string; cta: CtaButton };
type ValuesData = { heading: string; description: string; values: { icon: string; title: string; description: string }[] };
type GalleryData = { images: { src: string; alt: string; size: "wide" | "narrow" }[] };
type WhyData = { heading: string; description: string; cards: { title: string; description: string; image?: string }[] };
type PositionsData = { heading: string };
type FormData = { heading: string; description: string; benefits: string[]; experienceOptions: string[] };

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata(await getPageSeo("join-career"), SITE_METADATA_FALLBACK);
}

export default async function CareerPage() {
  const seo = await getPageSeo("join-career");
  const [hero, values, gallery, why, positions, form, jobRecords] = await Promise.all([
    fetchCareerSection<HeroData>("hero"),
    fetchCareerSection<ValuesData>("values"),
    fetchCareerSection<GalleryData>("gallery"),
    fetchCareerSection<WhyData>("why"),
    fetchCareerSection<PositionsData>("positions"),
    fetchCareerSection<FormData>("form"),
    prisma.jobPosting.findMany({ where: { published: true }, orderBy: { createdAt: "desc" } }),
  ]);

  const positionOptions = Array.from(new Set(jobRecords.map((j) => j.title)));

  return (
    <div>
      <SeoJsonLd schema={seo.schema} />
      {hero?.enabled && (
        <CareerHeroSection
          title={hero.title}
          description={hero.description}
          cta={hero.cta}
          hasOpenPositions={positions?.enabled}
        />
      )}

      {values?.enabled && (
        <CareerValuesSection heading={values.heading} description={values.description} values={values.values} />
      )}

      {gallery?.enabled && gallery.images.length > 0 && <CareerGallerySection images={gallery.images} />}

      {why?.enabled && (
        <CareerWhySection heading={why.heading} description={why.description} cards={why.cards} />
      )}

      {/* The in-house job list (CareerOpenPositionsSection) is hidden in favour of
          the ZingHR portal. */}
      {positions?.enabled && <CareerPortalSection heading={positions.heading} />}

      {form?.enabled && (
        <CareerFormSection
          heading={form.heading}
          description={form.description}
          benefits={form.benefits}
          experienceOptions={form.experienceOptions}
          positionOptions={positionOptions}
        />
      )}
    </div>
  );
}
