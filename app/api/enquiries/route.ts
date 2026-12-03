import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { PRACTITIONER_EMAIL, enquiryEmail, sendMail } from "@/lib/mail";
import { notifyAdmins } from "@/lib/notifications";
import { TOO_MANY, clientIp, overLimit } from "@/lib/rate-limit";
import { ENQUIRY_ABOUT } from "@/lib/enquiry-topics";

// Public contact forms on the website (components/site/enquiry-forms.tsx):
//   Free Consultation (hypnotherapy): name, email, phone, preferred contact, "Support With", anything else.
//   General Enquiry (all services):   name, email, phone (optional), "Enquiry About", message.
// Every message is saved (so Rangika sees it in the dashboard under Enquiries), then emailed to her.

const text = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const schema = z.discriminatedUnion("formType", [
  z.object({
    formType: z.literal("consultation"),
    firstName: z.string().trim().min(1, "Please enter your first name.").max(100),
    lastName: z.string().trim().min(1, "Please enter your last name.").max(100),
    email: z.string().trim().email("Please enter a valid email address.").max(200),
    phone: z.string({ required_error: "Please enter your phone number." }).trim().min(5, "Please enter your phone number.").max(40),
    contactMethod: text(40),
    supportWith: text(150), // "What Would You Like Support With?"
    workOn: text(150), // the same, from a page opened before this change
    details: text(5000), // "Anything Else You'd Like Us to Know?"
    website: z.string().optional(), // hidden field: real people leave it empty
  }),
  z.object({
    formType: z.literal("question"),
    // The General Enquiry form sends first + last name; a page opened before this change sends "name".
    firstName: text(100),
    lastName: text(100),
    name: text(150),
    email: z.string().trim().email("Please enter a valid email address.").max(200),
    phone: z.string().trim().max(40).optional().transform((v) => v || null),
    about: z.enum(ENQUIRY_ABOUT, { errorMap: () => ({ message: "Please choose what your enquiry is about." }) }).optional(), // "Enquiry About"
    regarding: text(150), // the class or service they came from
    subject: text(200), // older page
    message: text(5000),
    question: text(5000), // older page
    website: z.string().optional(),
  }),
]);

// A few messages per visitor in 10 minutes is plenty for a person; more is almost certainly spam.

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check the form and try again." }, { status: 400 });
  }
  const d = parsed.data;
  // General Enquiry: the required fields (checked here because they have older alternatives above).
  if (d.formType === "question") {
    const missing = !d.firstName && !d.name ? "Please enter your first name." : !d.lastName && !d.name ? "Please enter your last name." : !d.message && !d.question ? "Please write your message." : null;
    if (missing) return NextResponse.json({ error: missing }, { status: 400 });
  }
  // Bots fill in every field, including the hidden one. Pretend it worked.
  if (d.website) return NextResponse.json({ ok: true });

  if (overLimit(`enquiry:${clientIp(req.headers)}`, 5, 10 * 60_000) || overLimit(`enquiry-email:${d.email.toLowerCase()}`, 5, 60 * 60_000)) {
    return NextResponse.json({ error: "Too many messages. Please try again in a few minutes." }, { status: 429 });
  }

  const data =
    d.formType === "consultation"
      ? {
          kind: "CONSULTATION" as const,
          name: `${d.firstName} ${d.lastName}`,
          email: d.email.toLowerCase(),
          phone: d.phone,
          contactMethod: d.contactMethod,
          topic: d.supportWith ?? d.workOn,
          message: d.details,
        }
      : {
          kind: "QUESTION" as const,
          name: d.firstName ? `${d.firstName} ${d.lastName ?? ""}`.trim() : d.name!,
          email: d.email.toLowerCase(),
          phone: d.phone,
          // "Reiki Training: Reiki Level 2 – Okuden" when they came from a class's page.
          topic: d.about ? (d.regarding ? `${d.about}: ${d.regarding}` : d.about) : d.subject,
          message: d.message ?? d.question,
        };

  try {
    await db.enquiry.create({ data });
  } catch (e) {
    console.error("Could not save enquiry", e);
    return NextResponse.json({ error: "Sorry, your message couldn't be sent. Please try again or email us directly." }, { status: 500 });
  }

  await notifyAdmins({
    kind: "ENQUIRY",
    title: data.kind === "QUESTION" ? `New enquiry from ${data.name}` : `Free consultation request: ${data.name}`,
    body: data.topic ?? (data.message ? (data.message.length > 90 ? `${data.message.slice(0, 87)}…` : data.message) : null),
    href: "/admin/enquiries",
  });

  // Saved already, so a failed email doesn't lose the message.
  const mail = await sendMail({ to: PRACTITIONER_EMAIL, replyTo: data.email, ...enquiryEmail(data) }).catch(() => ({ ok: false }));
  if (!mail.ok) console.error("Enquiry email to Rangika failed (the enquiry is saved in the dashboard).");

  return NextResponse.json({ ok: true });
}
