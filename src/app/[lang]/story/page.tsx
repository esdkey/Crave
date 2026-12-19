import { Container } from "@/components/ui/Container";
import { getDictionary, hasLocale } from "../dictionaries";
import { notFound } from "next/navigation";

export default async function StoryPage({ params }: PageProps<"/[lang]/story">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary();

  return (
    <div className="bg-white py-16 text-black md:py-24">
      <Container className="max-w-3xl">
        <p className="mb-3 font-eb text-xs font-bold tracking-[0.3em] text-black/50 uppercase">
          {dict.story.title}
        </p>
        <h1 className="font-eb text-4xl font-bold text-black md:text-5xl">
          {dict.story.heading}
        </h1>
        <p className="mt-6 font-eb text-lg leading-relaxed text-black/80">
          {dict.story.paragraph1}
        </p>
        <p className="mt-4 font-eb text-base leading-relaxed text-black/70">
          {dict.story.paragraph2}
        </p>

        <div className="mt-12 border-s-4 border-black bg-neutral-50 p-8">
          <h2 className="font-eb text-sm font-bold tracking-[0.2em] text-black uppercase">
            {dict.story.missionTitle}
          </h2>
          <p className="mt-3 font-eb text-2xl leading-relaxed font-bold text-black">
            {dict.story.mission}
          </p>
        </div>
      </Container>
    </div>
  );
}
