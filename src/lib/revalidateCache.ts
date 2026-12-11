import { revalidatePath } from "next/cache";

export function revalidateDestinationCache(
  destSlug?: string | null,
  placeSlug?: string | null
) {
  try {
    revalidatePath("/");
    revalidatePath("/destinations");
    revalidatePath("/sitemap.xml");
    if (destSlug) {
      revalidatePath(`/destinations/${destSlug}`);
      if (placeSlug) {
        revalidatePath(`/destinations/${destSlug}/${placeSlug}`);
      }
    }
  } catch {
    // Ignore when executed outside Next.js request context (e.g. CLI checks)
  }
}
