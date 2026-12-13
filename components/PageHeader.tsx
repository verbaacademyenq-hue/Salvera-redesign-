export default function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="hero-bg on-dark"><div className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
      <p className="eyebrow-light rise">{eyebrow}</p>
      <h1 className="rise d1 mt-3 max-w-3xl text-3xl text-white sm:text-5xl">{title}</h1>
      {children && <p className="rise d2 mt-5 max-w-2xl text-lg text-white/80">{children}</p>}
    </div></section>
  );
}
