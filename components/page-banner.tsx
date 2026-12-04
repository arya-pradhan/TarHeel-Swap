// The band under the nav that opens the listing form pages (white in light mode, black in dark).
export function PageBanner({ title, description }: { title: string; description: string }) {
  return (
    <section className="border-b bg-band">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-8 sm:pt-14">
        <h1 className="text-4xl leading-none font-extrabold tracking-tight font-stretch-expanded motion-safe:animate-rise sm:text-6xl">
          {title}
        </h1>
        <p className="mt-3 max-w-lg text-muted-foreground motion-safe:animate-rise motion-safe:[animation-delay:120ms]">
          {description}
        </p>
      </div>
    </section>
  );
}
