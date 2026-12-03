"use client";

import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useClientViewer } from "@/components/site/viewer-context";
import { EnquirySent, sentFrom, type SentEnquiry } from "@/components/site/enquiry-sent";
import { CONTACT_METHODS, ENQUIRY_ABOUT, NOT_SURE, isEnquiryAbout } from "@/lib/enquiry-topics";
import { friendlyError } from "@/lib/friendly-error";

// The website's two contact forms, used on the Contact page and (Free Consultation) on the home page.
//   Free Consultation: hypnotherapy only.  General Enquiry: every service.

const inputCls = "w-full px-3 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sage-500";
const labelCls = "block text-sm font-medium text-stone-700 mb-2";

/** Sends a form to /api/enquiries; on success the form is replaced by a thank-you message. */
function useEnquiry(type: SentEnquiry["type"]) {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<SentEnquiry | null>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const body: Record<string, FormDataEntryValue> = Object.fromEntries(new FormData(form).entries());
    body.formType = type;
    try {
      const res = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) {
        form.reset();
        setSent(sentFrom(type, body));
      } else {
        toast.error("Your message wasn't sent", { description: (await res.json().catch(() => ({}))).error || "Please check your details and try again." });
      }
    } catch (err) {
      console.error(err);
      toast.error("Your message wasn't sent", { description: friendlyError(err, "We couldn't send your message. Please try again in a moment.") });
    } finally {
      setLoading(false);
    }
  };
  return { loading, sent, again: () => setSent(null), submit };
}

/** First name, last name, email and phone (phone required or optional), filled in when signed in. */
function PersonFields({ phoneRequired }: { phoneRequired: boolean }) {
  const me = useClientViewer();
  const id = useId();
  return (
    <>
      {/* Hidden from people; bots fill it in and are ignored. */}
      <input suppressHydrationWarning type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-first`} className={labelCls}>First Name *</label>
          <input suppressHydrationWarning id={`${id}-first`} type="text" required name="firstName" autoComplete="given-name" maxLength={100} defaultValue={me?.firstName ?? undefined} className={inputCls} placeholder="Your first name" />
        </div>
        <div>
          <label htmlFor={`${id}-last`} className={labelCls}>Last Name *</label>
          <input suppressHydrationWarning id={`${id}-last`} type="text" required name="lastName" autoComplete="family-name" maxLength={100} defaultValue={me?.lastName ?? undefined} className={inputCls} placeholder="Your last name" />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-email`} className={labelCls}>Email Address *</label>
        <input suppressHydrationWarning id={`${id}-email`} type="email" required name="email" autoComplete="email" maxLength={200} defaultValue={me?.email ?? undefined} className={inputCls} placeholder="your.email@example.com" />
      </div>
      <div>
        <label htmlFor={`${id}-phone`} className={labelCls}>{phoneRequired ? "Phone Number *" : "Phone Number (optional)"}</label>
        <input suppressHydrationWarning id={`${id}-phone`} type="tel" required={phoneRequired} name="phone" autoComplete="tel" maxLength={40} defaultValue={me?.phone ?? undefined} className={inputCls} placeholder="+61 xxx xxx xxx" />
      </div>
    </>
  );
}

/**
 * Free Consultation (hypnotherapy only). `options`: "Not sure yet", the hypnotherapy sessions, "Other".
 * `initialSupport`: the session chosen when the visitor came from that session's page.
 */
export function ConsultationForm({ options, initialSupport }: { options: string[]; initialSupport?: string | null }) {
  const { loading, sent, again, submit } = useEnquiry("consultation");
  const id = useId();
  const list = initialSupport && !options.includes(initialSupport) ? [options[0] ?? NOT_SURE, initialSupport, ...options.slice(1)] : options;
  const [support, setSupport] = useState(initialSupport || list[0] || NOT_SURE);
  useEffect(() => {
    if (initialSupport) setSupport(initialSupport);
  }, [initialSupport]);

  if (sent) return <EnquirySent sent={sent} onAgain={again} />;
  return (
    <form onSubmit={submit} className="space-y-4">
      <PersonFields phoneRequired />
      <div>
        <label htmlFor={`${id}-method`} className={labelCls}>Preferred Contact Method</label>
        <select suppressHydrationWarning id={`${id}-method`} name="contactMethod" className={inputCls}>
          {CONTACT_METHODS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-support`} className={labelCls}>What Would You Like Support With?</label>
        <select suppressHydrationWarning id={`${id}-support`} name="supportWith" value={support} onChange={(e) => setSupport(e.target.value)} className={inputCls}>
          {list.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-else`} className={labelCls}>Anything Else You&apos;d Like Us to Know?</label>
        <textarea suppressHydrationWarning id={`${id}-else`} rows={4} name="details" maxLength={5000} className={inputCls} placeholder="Share what you'd like to achieve, and any questions you have…" />
      </div>
      <Button type="submit" disabled={loading} className="w-full bg-sage-600 text-white hover:bg-sage-700">
        {loading ? "Sending…" : "Request Free 15-Minute Consultation"}
      </Button>
    </form>
  );
}

/**
 * General Enquiry (all services). `initialAbout` chooses "Enquiry About"; `regarding` is the exact
 * class or service the visitor came from (shown, and saved with the enquiry; it can be removed).
 */
export function GeneralEnquiryForm({ initialAbout, regarding: initialRegarding }: { initialAbout?: string | null; regarding?: string | null }) {
  const { loading, sent, again, submit } = useEnquiry("question");
  const id = useId();
  const [about, setAbout] = useState<string>(isEnquiryAbout(initialAbout) ? initialAbout : ENQUIRY_ABOUT[0]);
  const [regarding, setRegarding] = useState(initialRegarding ?? "");
  useEffect(() => {
    if (isEnquiryAbout(initialAbout)) setAbout(initialAbout);
    setRegarding(initialRegarding ?? "");
  }, [initialAbout, initialRegarding]);

  if (sent) return <EnquirySent sent={sent} onAgain={again} />;
  return (
    <form onSubmit={submit} className="space-y-4">
      <PersonFields phoneRequired={false} />
      <div>
        <label htmlFor={`${id}-about`} className={labelCls}>Enquiry About</label>
        <select suppressHydrationWarning id={`${id}-about`} name="about" value={about} onChange={(e) => setAbout(e.target.value)} className={inputCls}>
          {ENQUIRY_ABOUT.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        {regarding && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sage-50 py-1 pl-3 pr-1.5 text-sm text-sage-800 ring-1 ring-sage-200">
            Regarding: <span className="font-medium">{regarding}</span>
            <button suppressHydrationWarning type="button" onClick={() => setRegarding("")} aria-label="Remove" className="rounded-full p-0.5 text-sage-700 hover:bg-sage-100">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
            <input suppressHydrationWarning type="hidden" name="regarding" value={regarding} />
          </p>
        )}
      </div>
      <div>
        <label htmlFor={`${id}-message`} className={labelCls}>Your Message *</label>
        <textarea suppressHydrationWarning id={`${id}-message`} rows={6} required name="message" maxLength={5000} className={inputCls} placeholder="How can we help?" />
      </div>
      <Button type="submit" disabled={loading} className="w-full bg-sage-600 text-white hover:bg-sage-700">
        {loading ? "Sending…" : "Send Enquiry"}
      </Button>
    </form>
  );
}
