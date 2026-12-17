export function BmiMeter({ bmi, category }: { bmi: number | null; category: string | null }) {
  return (
    <section aria-labelledby="bmi-heading" className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
      <h2 id="bmi-heading" className="text-lg font-semibold">Body mass index</h2>
      {bmi === null ? (
        <p className="mt-3 text-sm text-[#415d54]">Complete your eligible adult profile and record height and weight to view BMI.</p>
      ) : (
        <>
          <p className="mt-3 text-3xl font-semibold">{bmi.toFixed(2)} <span className="text-sm font-normal">kg/m²</span></p>
          <meter aria-label="Adult BMI" aria-valuetext={`${bmi.toFixed(2)}, ${category}`} min={0} max={Math.max(40, bmi)}
            low={18.5} high={25} optimum={22} value={bmi} className="my-3 h-4 w-full accent-[#159b80]" />
          <p className="text-sm font-medium">{category} · CDC reference 18.5 to less than 25</p>
        </>
      )}
      <p className="mt-3 text-sm text-[#415d54]">
        BMI is a screening measure based on height and weight. It cannot distinguish muscle from body fat, and risk can vary across individuals and populations.
      </p>
    </section>
  );
}
