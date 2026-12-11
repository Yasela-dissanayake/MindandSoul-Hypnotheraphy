import { HomePage } from "@/components/site/home-page";
import { homePromotion } from "@/lib/promotions";
import { consultationOptions } from "@/lib/consultation-options";

// The home page. Loaded fresh on every visit so a promotion appears (and disappears) on time.
export const dynamic = "force-dynamic";

export default async function Page() {
  const [promotion, supportOptions] = await Promise.all([homePromotion(), consultationOptions()]);
  return <HomePage promotion={promotion} supportOptions={supportOptions} />;
}
