import type { FaqItem } from "@/lib/seo";

export function QuickAnswers({ items }: { items: FaqItem[] }) {
  return (
    <section className="mt-10 border-t border-[rgba(255,255,255,0.07)] pt-8">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Quick answers</h2>
      <dl className="mt-4 space-y-4">
        {items.map((item) => (
          <div key={item.question}>
            <dt className="text-sm text-ink">{item.question}</dt>
            <dd className="mt-1 text-sm leading-6 text-muted">{item.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
