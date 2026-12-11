"use client";

import { useClientViewer } from "@/components/site/viewer-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  Calendar,
  CheckCircle,
  Star,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ConsultationForm, GeneralEnquiryForm } from "@/components/site/enquiry-forms";
import { isEnquiryAbout } from "@/lib/enquiry-topics";


/**
 * The Contact page. `supportOptions`: the Free Consultation's "Support With" list (hypnotherapy sessions).
 * Links choose the form and what's selected in it:
 *   /contact?form=consultation&support=<session>#enquiry   Free Consultation (hypnotherapy)
 *   /contact?form=enquiry&about=<topic>&re=<class or service>#enquiry   General Enquiry
 */
export function ContactView({ supportOptions }: { supportOptions: string[] }) {
  const [tab, setTab] = useState<"consultation" | "question">("consultation");
  const [pre, setPre] = useState<{ support?: string; about?: string; re?: string }>({});
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const get = (k: string) => q.get(k)?.trim().slice(0, 150) || undefined;
    const support = get("support"), about = get("about"), re = get("re");
    // Older links (/contact?about=<service>) still work: a hypnotherapy session opens the consultation.
    if (q.get("form") === "enquiry" || (!q.get("form") && about && !supportOptions.includes(about))) {
      setTab("question");
      // An old link's "about" may be a class or service name: keep it as "Regarding" under "Other".
      setPre(isEnquiryAbout(about) ? { about, re } : { about: "Other", re: re ?? about });
    } else if (q.get("form") === "consultation" || support || about) {
      setTab("consultation");
      setPre({ support: support ?? about });
    }
  }, [supportOptions]);

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Hero Section */}
      <section className="py-20 lg:py-32 bg-gradient-to-br from-stone-100 to-sage-50">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <Badge className="bg-sage-100 text-sage-700">
                  Get In Touch
                </Badge>
                <h1 className="text-4xl lg:text-6xl font-serif text-stone-800 leading-tight">
                  Ready to Begin Your
                  <span className="text-sage-600"> Transformation?</span>
                </h1>
                <p className="text-lg text-stone-600 leading-relaxed">
                  Take the first step towards positive change. Book your free
                  15-minute consultation today and discover how hypnotherapy can help you
                  achieve your goals.
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-sage-600" />
                  <span className="text-sm text-stone-600">
                    Free 15-minute consultation
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-sage-600" />
                  <span className="text-sm text-stone-600">No obligation</span>
                </div>
              </div>
            </div>
            {/* Same size as the About page photo (500 × 600). Cropped a little from the top,
                which also hides the video app's watermark in its corner. */}
            <div className="relative mx-auto w-full max-w-[500px]">
              <div className="relative h-[600px] w-full overflow-hidden rounded-2xl shadow-2xl">
                <Image
                  src="/rangika1.jpeg"
                  alt="Rangika, your hypnotherapist and Reiki practitioner"
                  fill
                  priority
                  sizes="(min-width: 1024px) 500px, 100vw"
                  className="object-cover object-[center_55%]"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 bg-white rounded-xl p-4 shadow-lg border border-stone-200">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {/* Placeholder portraits (AI-generated, not real people); swap for real client photos (with their permission). */}
                    {[1, 2, 3].map((i) => (
                      <Image
                        key={i}
                        src={`/avatars/client-${i}.jpg`}
                        alt=""
                        width={32}
                        height={32}
                        className="w-8 h-8 rounded-full border-2 border-white bg-sage-200 object-cover"
                      />
                    ))}
                  </div>
                  <div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          className="w-4 h-4 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-stone-600">50+ Happy Clients</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Methods */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl lg:text-4xl font-serif text-stone-800">
              Multiple Ways to Connect
            </h2>
            <p className="text-stone-600 max-w-2xl mx-auto">
              Choose the method that feels most comfortable for you. I'm here to
              answer your questions and help you get started.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: Phone,
                title: "Phone Call",
                description: "Speak directly for immediate answers",
                contact: "+61 429 940 130",
                action: "Call Now",
                available: "Mon-Sat: 8AM-6.30PM",
                link: "tel:+61429940130",
              },
              {
                icon: Mail,
                title: "Email",
                description: "Send detailed questions anytime",
                contact: "mindandsoulworksau@gmail.com",
                action: "Send Email",
                available: "Response within 24 hours",
                link: "mailto:mindandsoulworksau@gmail.com",
              },
              {
                icon: MessageCircle,
                title: "Text Message",
                description: "Quick questions via SMS",
                contact: "+61 429 940 130",
                action: "Send SMS",
                available: "Response same day",
                link: "tel:+61429940130",
              },
              {
                icon: Calendar,
                title: "Online Booking",
                description: "Book your service",
                contact: "Book instantly online",
                action: "Book Now",
                available: "Available 24/7",
                link: "/booking",
              },
            ].map((method, index) => (
              <Card
                key={index}
                className="border-stone-200 hover:shadow-lg transition-shadow text-center"
              >
                <CardContent className="p-6 space-y-4">
                  <div className="mx-auto w-12 h-12 bg-sage-100 rounded-lg flex items-center justify-center">
                    <method.icon className="h-6 w-6 text-sage-600" />
                  </div>
                  <h3 className="font-semibold text-stone-800">
                    {method.title}
                  </h3>
                  <p className="text-stone-600 text-sm">{method.description}</p>
                  <div className="text-sage-600 font-medium text-sm">
                    {method.contact}
                  </div>
                  <div className="text-xs text-stone-500">
                    {method.available}
                  </div>
                  <Link href={method.link}>
                    <Button className="w-full bg-sage-600 hover:bg-sage-700 text-white">
                      {method.action}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Forms ("#enquiry" is linked from the client portal: "Not sure where to start?") */}
      <section id="enquiry" className="scroll-mt-24 py-20 bg-stone-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl lg:text-4xl font-serif text-stone-800">
                Send Me a Message
              </h2>
              <p className="text-stone-600">
                Choose the type of inquiry that best matches your needs.
              </p>
            </div>

            <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="consultation">
                  Free 15-Minute Consultation
                </TabsTrigger>
                <TabsTrigger value="question">General Enquiry</TabsTrigger>
                {/* <TabsTrigger value="booking">Book Session</TabsTrigger> */}
              </TabsList>

              <TabsContent value="consultation" className="mt-8">
                <Card className="border-stone-200">
                  <CardContent className="p-8">
                    <div className="space-y-6">
                      <div className="text-center space-y-2">
                        <h3 className="text-xl font-semibold text-stone-800">
                          Book Your Free 15-Minute Consultation
                        </h3>
                        <p className="text-stone-600 text-sm">For Clinical Hypnotherapy. For Reiki, training or anything else, use the General Enquiry.</p>
                      </div>
                      <ConsultationForm options={supportOptions} initialSupport={pre.support} />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="question" className="mt-8">
                <Card className="border-stone-200">
                  <CardContent className="p-8">
                    <div className="space-y-6">
                      <div className="text-center space-y-2">
                        <h3 className="text-xl font-semibold text-stone-800">General Enquiry</h3>
                        <p className="text-stone-600 text-sm">Questions about any of our services, training, pricing or bookings.</p>
                      </div>
                      <GeneralEnquiryForm initialAbout={pre.about} regarding={pre.re} />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* <TabsContent value="booking" className="mt-8">
                <Card className="border-stone-200">
                  <CardContent className="p-8">
                    <div className="space-y-6">
                      <div className="text-center space-y-2">
                        <h3 className="text-xl font-semibold text-stone-800">
                          Book a Session
                        </h3>
                        <p className="text-stone-600 text-sm">
                          Ready to start? Book your first hypnotherapy session
                          directly.
                        </p>
                      </div>

                      <form className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-stone-700 mb-2">
                              First Name *
                            </label>
                            <input suppressHydrationWarning
                              type="text"
                              required
                              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sage-500"
                              placeholder="Your first name"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-stone-700 mb-2">
                              Last Name *
                            </label>
                            <input suppressHydrationWarning
                              type="text"
                              required
                              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sage-500"
                              placeholder="Your last name"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-stone-700 mb-2">
                            Service Needed *
                          </label>
                          <select suppressHydrationWarning
                            required
                            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sage-500"
                          >
                            <option value="">Select a service</option>
                            <option>Anxiety & Stress Relief ($120)</option>
                            <option>Confidence Building ($120)</option>
                            <option>Habit Change ($120)</option>
                            <option>Weight Management ($120)</option>
                            <option>Sleep Improvement ($120)</option>
                            <option>Pain Management ($120)</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-stone-700 mb-2">
                              Preferred Date
                            </label>
                            <input suppressHydrationWarning
                              type="date"
                              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sage-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-stone-700 mb-2">
                              Preferred Time
                            </label>
                            <select suppressHydrationWarning className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sage-500">
                              <option>Morning (9AM-12PM)</option>
                              <option>Afternoon (12PM-5PM)</option>
                              <option>Evening (5PM-7PM)</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-stone-700 mb-2">
                            Session Type
                          </label>
                          <select suppressHydrationWarning className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sage-500">
                            <option>In-Person (Perth)</option>
                            <option>Online Session</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-stone-700 mb-2">
                            Additional Information
                          </label>
                          <textarea suppressHydrationWarning
                            rows={3}
                            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sage-500"
                            placeholder="Any specific concerns or goals you'd like to share..."
                          />
                        </div>

                        <Button className="w-full bg-sage-600 hover:bg-sage-700 text-white">
                          Book Session
                        </Button>
                      </form>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent> */}
            </Tabs>
          </div>
        </div>
      </section>

      {/* Contact details, hours and online sessions */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-sage-100 rounded-lg">
                <MapPin className="h-5 w-5 text-sage-600" />
              </div>
              <div>
                <div className="font-semibold text-stone-800">Address</div>
                <div className="text-stone-600">
                  Victoria Park
                  <br />
                  Perth, WA, 6100
                </div>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 bg-sage-100 rounded-lg">
                <Phone className="h-5 w-5 text-sage-600 mx-auto" />
              </div>
              <div>
                <div className="font-semibold text-stone-800">Phone</div>
                <a href="tel:+61429940130" className="text-stone-600 hover:text-sage-700">
                  +61 429 940 130
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 bg-sage-100 rounded-lg">
                <Mail className="h-5 w-5 text-sage-600 mx-auto" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-stone-800">Email</div>
                <a href="mailto:mindandsoulworksau@gmail.com" className="break-words text-stone-600 hover:text-sage-700">
                  mindandsoulworksau@gmail.com
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 bg-sage-100 rounded-lg">
                <Clock className="h-5 w-5 text-sage-600" />
              </div>
              <div>
                <div className="font-semibold text-stone-800">Practice Hours</div>
                <div className="text-stone-600 space-y-1">
                  <div>
                    Monday - Saturday: <span className="whitespace-nowrap">9:00 AM - 6:30 PM</span>
                  </div>
                  <div>Sunday: Closed</div>
                  <div className="text-sage-600 text-sm mt-2">Evening appointments available by request</div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 bg-sage-100 rounded-lg">
                <Users className="h-5 w-5 text-sage-600" />
              </div>
              <div>
                <div className="font-semibold text-stone-800">Online Sessions</div>
                <div className="text-stone-600">
                  Available worldwide via secure video call
                  <br />
                  Same quality care from the comfort of your home
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-stone-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl lg:text-4xl font-serif text-stone-800">
                Common Questions
              </h2>
              <p className="text-stone-600">
                Quick answers to help you feel confident about taking the next
                step.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {[
                {
                  question: "How long is the free consultation?",
                  answer:
                    "The free consultation is 15 minutes via phone or video call. It's a no-pressure conversation to discuss your goals and see if we're a good fit.",
                },
                {
                  question: "Do you offer online sessions?",
                  answer:
                    "Yes! Online sessions are just as effective as in-person sessions. I work with clients across the world via secure video calls.",
                },
                {
                  question: "What should I expect in my first session?",
                  answer:
                    "Your sessions begin with a relaxed conversation in a safe judgements free space. I'll briefly explain how hypnotherapy works, explore your specific needs and create a plan tailored to you.",
                },
                {
                  question: "How do I prepare for a session?",
                  answer:
                    "Just come online with an open mind. I'll guide you through everything.",
                },
                {
                  question: "What if I can't be hypnotized?",
                  answer:
                    "Almost everyone can experience hypnosis to some degree. It's simply a natural state of focused relaxation that we all experience daily.",
                },
                {
                  question: "Is everything confidential?",
                  answer:
                    "Absolutely. Everything we discuss is completely confidential and protected by professional privacy standards.",
                },
              ].map((faq, index) => (
                <Card key={index} className="border-stone-200">
                  <CardContent className="p-6">
                    <h3 className="font-semibold text-stone-800 mb-3">
                      {faq.question}
                    </h3>
                    <p className="text-stone-600 text-sm leading-relaxed">
                      {faq.answer}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Contact */}
      {/* <section className="py-12 bg-amber-50 border-t border-amber-200">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center space-y-4">
            <h3 className="text-xl font-semibold text-amber-800">
              Need Immediate Support?
            </h3>
            <p className="text-amber-700">
              If you're experiencing a mental health emergency, please contact:
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <div className="text-amber-800">
                <strong>Lifeline:</strong> 13 11 14
              </div>
              <div className="text-amber-800">
                <strong>Emergency:</strong> 000
              </div>
              <div className="text-amber-800">
                <strong>Beyond Blue:</strong> 1300 22 4636
              </div>
            </div>
          </div>
        </div>
      </section> */}
    </div>
  );
}
