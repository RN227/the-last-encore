import type { FaqItem } from "@/lib/seo";

export function QuickAnswers({ items }: { items: FaqItem[] }) {
  return (
    <section id="how-we-score" className="mt-10 scroll-mt-8 border-t border-hairline pt-8">
      <h2 className="label-mono label-mono-wide text-muted">Quick answers</h2>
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
