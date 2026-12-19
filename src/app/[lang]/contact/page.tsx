import { Container } from "@/components/ui/Container";
import { getDictionary, hasLocale } from "../dictionaries";
import { notFound } from "next/navigation";

export default async function ContactPage({
  params,
}: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary();

  const rows: Array<{ label: string; value: string; href?: string }> = [
    { label: dict.contact.phoneLabel, value: "+20 100 000 0000" },
    { label: dict.contact.whatsapp, value: "+20 100 000 0000" },
    {
      label: dict.contact.instagram,
      value: "@crav.eeg",
      href: "https://www.instagram.com/crav.eeg?cnvx=eDhocnFyMHV2eGJ0&utm_source=qr",
    },
    { label: dict.contact.email, value: "hello@crave-eg.com" },
  ];

  return (
    <div className="bg-white py-16 text-black md:py-24">
      <Container className="max-w-3xl">
        <p className="mb-3 font-eb text-xs font-bold tracking-[0.3em] text-black/50 uppercase">
          {dict.contact.title}
        </p>
        <h1 className="font-eb text-4xl font-bold text-black md:text-5xl">
          {dict.contact.heading}
        </h1>
        <p className="mt-4 font-eb text-lg text-black/60">
          {dict.contact.subtitle}
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {rows.map((r) => (
            <div
              key={r.label}
              className="border border-neutral-200 bg-white p-6"
            >
              <p className="font-eb text-xs font-bold tracking-[0.2em] text-black/50 uppercase">
                {r.label}
              </p>
              {r.href ? (
                <a
                  href={r.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block font-eb text-xl font-bold text-black underline-offset-4 hover:underline"
                >
                  {r.value} ↗
                </a>
              ) : (
                <p className="mt-2 font-eb text-xl font-bold text-black">
                  {r.value}
                </p>
              )}
            </div>
          ))}
        </div>

        <p className="mt-8 font-eb text-sm text-black/50">
          {dict.contact.hours}
        </p>
      </Container>
    </div>
  );
}
