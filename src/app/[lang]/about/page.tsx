import { Container } from "@/components/ui/Container";
import { getDictionary, hasLocale } from "../dictionaries";
import { notFound } from "next/navigation";

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary();

  return (
    <div className="bg-white py-16 text-black md:py-24">
      <Container className="max-w-3xl">
        <p className="mb-3 font-eb text-xs font-bold tracking-[0.3em] text-black/50 uppercase">
          {dict.about.title}
        </p>
        <h1 className="font-eb text-4xl font-bold text-black md:text-5xl">
          {dict.about.heading}
        </h1>
        <p className="mt-6 font-eb text-lg leading-relaxed text-black/80">
          {dict.about.paragraph1}
        </p>
        <p className="mt-4 font-eb text-base leading-relaxed text-black/70">
          {dict.about.paragraph2}
        </p>

        <h2 className="mt-12 font-eb text-2xl font-bold text-black">
          {dict.about.valuesTitle}
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <Value title={dict.about.value1Title} text={dict.about.value1Text} />
          <Value title={dict.about.value2Title} text={dict.about.value2Text} />
          <Value title={dict.about.value3Title} text={dict.about.value3Text} />
        </div>
      </Container>
    </div>
  );
}

function Value({ title, text }: { title: string; text: string }) {
  return (
    <div className="border border-neutral-200 bg-white p-6">
      <h3 className="font-eb text-lg font-bold text-black">{title}</h3>
      <p className="mt-2 font-eb text-base text-black/70">{text}</p>
    </div>
  );
}
