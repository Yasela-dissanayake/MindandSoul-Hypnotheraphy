import Link from "next/link";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// In-person sessions aren't booked online: Rangika arranges them after an enquiry.
// Shown wherever a client would otherwise pick an in-person time.

export function InPersonEnquiry({ href, className }: { href: string; className?: string }) {
  return (
    <div className={cn("space-y-3 rounded-xl bg-sage-50 p-5 ring-1 ring-sage-200", className)}>
      <p className="flex items-center gap-2 font-serif text-lg text-stone-800">
        <MapPin className="h-5 w-5 shrink-0 text-sage-600" aria-hidden /> Prefer an In-Person Session?
      </p>
      <p className="text-sm leading-relaxed text-stone-700">
        We&apos;d love to hear from you! In-person sessions are available by enquiry. Please complete our Enquiry Form and we&apos;ll get in
        touch to discuss your requirements, availability and booking arrangements.
      </p>
      <Button asChild className="bg-sage-600 text-white hover:bg-sage-700">
        <Link href={href}>Complete our Enquiry Form</Link>
      </Button>
    </div>
  );
}
