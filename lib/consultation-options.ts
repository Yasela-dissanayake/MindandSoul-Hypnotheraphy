import { db } from "@/lib/db";
import { NOT_SURE } from "@/lib/enquiry-topics";

/**
 * "What Would You Like Support With?" in the Free Consultation form: "Not sure yet", then every
 * hypnotherapy session on the website (in Rangika's order), then "Other". New sessions appear by themselves.
 * Enquiry-only services (e.g. corporate) use the General Enquiry form instead.
 */
export async function consultationOptions(): Promise<string[]> {
  try {
    const services = await db.sessionService.findMany({
      where: { published: true, category: "HYPNOTHERAPY", enquiryOnly: false },
      orderBy: [{ order: "asc" }, { title: "asc" }],
      select: { title: true },
    });
    return [NOT_SURE, ...services.map((s) => s.title), "Other"];
  } catch (e) {
    // The form must always work, even if the database is busy for a moment.
    console.error("Could not load the consultation options:", e);
    return [NOT_SURE, "Other"];
  }
}
