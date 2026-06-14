import { Card } from "@/components/ui/Card";
import { PROTEIN_REFERENCE } from "@/lib/constants";

const CATEGORY_ORDER = ["Dals & Legumes", "Dairy", "Eggs & Meat", "Grains", "Other"];

export default function ProteinReferencePage() {
  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    items: PROTEIN_REFERENCE.filter((item) => item.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Protein Reference</h1>
        <p className="mt-1 text-sm text-gray-500">Approximate protein content of common foods.</p>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        This table is for general informational purposes only and is not medical or dietary advice. Please
        consult your doctor or dietitian for guidance tailored to your specific health needs.
      </div>

      <div className="space-y-6">
        {grouped.map(({ category, items }) => (
          <Card key={category}>
            <h2 className="mb-3 text-base font-semibold text-gray-900">{category}</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400">
                  <th className="pb-2 font-medium">Food</th>
                  <th className="pb-2 font-medium">Serving size</th>
                  <th className="pb-2 text-right font-medium">Protein (g)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.food} className="border-t border-gray-100">
                    <td className="py-1.5 text-gray-900">{item.food}</td>
                    <td className="py-1.5 text-gray-500">{item.servingSize}</td>
                    <td className="py-1.5 text-right font-medium text-gray-900">{item.proteinGrams}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ))}
      </div>
    </div>
  );
}
