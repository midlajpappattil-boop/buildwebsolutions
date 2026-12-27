import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AppWindow,
  ArrowUpRight,
  Briefcase,
  Image as ImageIcon,
  type LucideIcon,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Pill,
  RefreshCw,
  Search,
  Shirt,
  ShoppingCart,
  Sparkles,
  Utensils,
  Wrench,
} from "lucide-react";
import { useState } from "react";

import finance from "@/assets/portfolio-finance.jpg.asset.json";
import food from "@/assets/portfolio-food.jpg.asset.json";
import herbal from "@/assets/portfolio-herbal.jpg.asset.json";
import pharmacy from "@/assets/portfolio-pharmacy.jpg.asset.json";
import restaurant from "@/assets/portfolio-restaurant.jpg.asset.json";
import shoes from "@/assets/portfolio-shoes.jpg.asset.json";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { Logo } from "@/components/site/Logo";
import { Reveal } from "@/components/site/Reveal";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { lovable } from "@/integrations/lovable-client";
import { PROJECT_STAGES } from "@/lib/roles";
import { getSiteContent } from "@/lib/site.functions";

const PHONE = "+91 73561 41260";
const PHONE_LINK = "+917356141260";
const EMAIL = "buildwebsolution9@gmail.com";

const siteContent = queryOptions({ queryKey: ["site-content"], queryFn: () => getSiteContent() });

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteContent),
  head: () => ({
    meta: [
      { title: "BuildWeb Solutions — We Build Your Digital Future" },
      {
        name: "description",
        content:
          "Modern websites and smart web solutions from Malappuram, Kerala: business sites, online stores, pharmacy, restaurant and fashion websites, web apps and SEO.",
      },
      { property: "og:title", content: "BuildWeb Solutions — We Build Your Digital Future" },
      { property: "og:description", content: "Modern Websites. Smart Solutions. Grow Your Business Online." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const NAV = [
  ["About Us", "#about"],
  ["Services", "#services"],
  ["Portfolio", "#portfolio"],
  ["Our Process", "#process"],
  ["FAQ", "#faq"],
  ["Contact", "#contact"],
] as const;

const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  "shopping-cart": ShoppingCart,
  pill: Pill,
  utensils: Utensils,
  shirt: Shirt,
  image: ImageIcon,
  "app-window": AppWindow,
  "refresh-cw": RefreshCw,
  wrench: Wrench,
  search: Search,
};

const THUMBS: Record<string, string> = {
  pharmacy: pharmacy.url,
  shoes: shoes.url,
  food: food.url,
  herbal: herbal.url,
  restaurant: restaurant.url,
  finance: finance.url,
};

const FAQS = [
  {
    q: "What kinds of websites do you build?",
    a: "Business websites, online stores, pharmacy, restaurant, shoe and fashion websites, portfolios and custom web applications. We also redesign and maintain existing websites and help with SEO.",
  },
  {
    q: "How do I get a quote?",
    a: "Send the enquiry form below, or call, email or WhatsApp us. Tell us about your business and what the website should do, and we will prepare a proposal and quotation for you.",
  },
  {
    q: "Can I follow my project while it is being built?",
    a: "Yes. Customers sign in to their own dashboard, on the website or in our phone app, to see project progress, previews, invoices and support requests.",
  },
  {
    q: "Where are you based?",
    a: "We are in Malappuram, Kerala, India, and work with businesses online wherever they are.",
  },
];

const brandButton = "bg-brand text-primary-foreground shadow-glow hover:opacity-90";

function Header() {
  const { data: session } = lovable.auth.useSession();
  const [open, setOpen] = useState(false);
  const account = session ? (
    <Button asChild className={brandButton}>
      <Link to="/dashboard">Dashboard</Link>
    </Button>
  ) : (
    <Button asChild className={brandButton}>
      <Link to="/login">Login</Link>
    </Button>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3">
        <a href="#top" className="flex min-w-0 items-center gap-3">
          <Logo priority className="shrink-0" />
          <span className="truncate font-display text-lg font-semibold">BuildWeb Solutions</span>
        </a>
        <div className="flex items-center gap-2">
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
                {label}
              </a>
            ))}
          </nav>
          <div className="hidden sm:block">{account}</div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-6">
              <SheetTitle>Menu</SheetTitle>
              <nav aria-label="Mobile" className="mt-4 flex flex-col gap-1">
                {NAV.map(([label, href]) => (
                  <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-base hover:bg-accent">
                    {label}
                  </a>
                ))}
              </nav>
              <div className="mt-6">{account}</div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold tracking-widest text-cyan uppercase">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">{title}</h2>
      {text ? <p className="mt-4 text-muted-foreground">{text}</p> : null}
    </div>
  );
}

function Index() {
  const { data } = useSuspenseQuery(siteContent);
  const [requirements, setRequirements] = useState("");

  return (
    <div id="top" className="page-glow min-h-screen overflow-x-clip">
      <Header />
      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-20 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
          <div>
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-sm text-muted-foreground">
              <Sparkles className="size-4 text-cyan" aria-hidden="true" /> Web design and development · Kerala, India
            </p>
            <h1 className="animate-rise mt-6 text-4xl leading-tight font-bold sm:text-6xl" style={{ animationDelay: "120ms" }}>
              We Build Your <span className="text-brand">Digital Future.</span>
            </h1>
            <p className="animate-rise mt-5 max-w-xl text-lg text-muted-foreground" style={{ animationDelay: "240ms" }}>
              Modern Websites. Smart Solutions. Grow Your Business Online.
            </p>
            <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "360ms" }}>
              <Button asChild size="lg" className={brandButton}>
                <a href="#contact">Get a Free Quote</a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#portfolio">Explore Our Projects</a>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <a href={`tel:${PHONE_LINK}`}>Contact Us</a>
              </Button>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
            <div className="absolute inset-8 rounded-full bg-brand opacity-25 blur-3xl" />
            <div className="animate-float relative">
              <Logo priority className="mx-auto size-64 shadow-glow sm:size-80" />
            </div>
            <div className="glass animate-float absolute -bottom-4 left-0 w-44 rounded-2xl p-3" style={{ animationDelay: "-2s" }}>
              <img src={THUMBS["shoes"]} alt="" className="aspect-[3/2] w-full rounded-xl object-cover" />
            </div>
            <div className="glass animate-float absolute -top-2 right-0 w-40 rounded-2xl p-3" style={{ animationDelay: "-4s" }}>
              <img src={THUMBS["finance"]} alt="" className="aspect-[3/2] w-full rounded-xl object-cover" />
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="scroll-mt-20 px-4 py-20">
          <Reveal className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold tracking-widest text-cyan uppercase">About Us</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">A digital agency from Malappuram, building for businesses online</h2>
              <p className="mt-4 text-muted-foreground">
                BuildWeb Solutions designs and builds websites and web applications that help businesses present
                themselves well, sell online and manage their work. From the first enquiry to launch and maintenance,
                every project follows a clear process that you can follow from your own dashboard.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {[
                ["Made for your business", "Pharmacies, restaurants, shops, fashion brands and service businesses."],
                ["Clear process", "Fifteen steps from enquiry to launch and maintenance."],
                ["Your own dashboard", "Follow progress, invoices and support on web or phone."],
                ["English and Malayalam", "We work with you in the language you prefer."],
              ].map(([title, text]) => (
                <li key={title} className="glass rounded-2xl p-5">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        {/* Services */}
        <section id="services" className="scroll-mt-20 px-4 py-20">
          <Reveal>
            <SectionTitle eyebrow="Services" title="What we build" text="Pick a service to start an enquiry." />
          </Reveal>
          <ul className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.services.map((service) => {
              const Icon = ICONS[service.icon ?? ""] ?? Briefcase;
              return (
                <li key={service.id}>
                  <Reveal className="glass group flex h-full flex-col rounded-3xl p-6 hover:-translate-y-1 hover:shadow-glow">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-primary-foreground">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-semibold">{service.title}</h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{service.description}</p>
                    <Button asChild variant="outline" size="sm" className="mt-5 self-start">
                      <a href="#contact" onClick={() => setRequirements(service.title)}>
                        Enquire
                      </a>
                    </Button>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Portfolio */}
        <section id="portfolio" className="scroll-mt-20 px-4 py-20">
          <Reveal>
            <SectionTitle
              eyebrow="Portfolio"
              title="Six live demos"
              text="Open any project to see the real website. Card pictures are illustrative, not screenshots."
            />
          </Reveal>
          <ul className="mx-auto mt-12 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.portfolio.map((project) => (
              <li key={project.id}>
                <Reveal className="glass group flex h-full flex-col overflow-hidden rounded-3xl hover:-translate-y-1 hover:shadow-glow">
                  <div className="relative overflow-hidden">
                    <img
                      src={THUMBS[project.image_key ?? ""] ?? THUMBS["finance"]}
                      alt={`Illustration for ${project.title}, ${project.category}`}
                      loading="lazy"
                      width={1200}
                      height={800}
                      className="aspect-[3/2] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-background/80 px-3 py-1 text-xs backdrop-blur-md">Illustrative</span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs font-semibold tracking-wider text-cyan uppercase">{project.category}</p>
                    <h3 className="mt-2 text-lg font-semibold">{project.title}</h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{project.description}</p>
                    <Button asChild className={`${brandButton} mt-5 self-start`}>
                      <a href={project.url} target="_blank" rel="noopener noreferrer">
                        Live Demo <ArrowUpRight aria-hidden="true" />
                      </a>
                    </Button>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* Process */}
        <section id="process" className="scroll-mt-20 px-4 py-20">
          <Reveal>
            <SectionTitle eyebrow="Our Process" title="From enquiry to launch, step by step" />
          </Reveal>
          <ol className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PROJECT_STAGES.map((stage, index) => (
              <li key={stage}>
                <Reveal className="glass flex items-center gap-4 rounded-2xl p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-cyan/50 font-display text-sm font-semibold text-cyan">
                    {index + 1}
                  </span>
                  <span className="min-w-0 font-medium">{stage}</span>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 px-4 py-20">
          <Reveal>
            <SectionTitle eyebrow="FAQ" title="Questions we hear often" />
          </Reveal>
          <Reveal className="glass mx-auto mt-10 max-w-3xl rounded-3xl px-6">
            <Accordion type="single" collapsible>
              {FAQS.map((item) => (
                <AccordionItem key={item.q} value={item.q}>
                  <AccordionTrigger className="text-left text-base">{item.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </section>

        {/* Contact */}
        <section id="contact" className="scroll-mt-20 px-4 py-20">
          <Reveal>
            <SectionTitle eyebrow="Contact" title="Get a free quote" text="Tell us about your business and what you need." />
          </Reveal>
          <div className="mx-auto mt-12 grid max-w-6xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <Reveal className="flex flex-col gap-4">
              <a href={`tel:${PHONE_LINK}`} className="glass flex items-center gap-4 rounded-2xl p-5 hover:shadow-glow">
                <Phone className="size-6 shrink-0 text-cyan" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm text-muted-foreground">Call us</span>
                  <span className="block font-semibold">{PHONE}</span>
                </span>
              </a>
              <a href={`https://wa.me/${PHONE_LINK.slice(1)}`} target="_blank" rel="noopener noreferrer" className="glass flex items-center gap-4 rounded-2xl p-5 hover:shadow-glow">
                <MessageCircle className="size-6 shrink-0 text-cyan" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm text-muted-foreground">WhatsApp</span>
                  <span className="block font-semibold">Chat with us</span>
                </span>
              </a>
              <a href={`mailto:${EMAIL}`} className="glass flex items-center gap-4 rounded-2xl p-5 hover:shadow-glow">
                <Mail className="size-6 shrink-0 text-cyan" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm text-muted-foreground">Email</span>
                  <span className="block font-semibold break-all">{EMAIL}</span>
                </span>
              </a>
              <div className="glass flex items-center gap-4 rounded-2xl p-5">
                <MapPin className="size-6 shrink-0 text-cyan" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm text-muted-foreground">Location</span>
                  <span className="block font-semibold">Malappuram, Kerala, India</span>
                </span>
              </div>
            </Reveal>
            <Reveal>
              <EnquiryForm requirements={requirements} onRequirementsChange={setRequirements} />
            </Reveal>
          </div>
        </section>
      </main>
      <footer className="border-t border-border px-4 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 text-center text-sm text-muted-foreground sm:flex-row sm:justify-between sm:text-left">
          <div className="flex items-center gap-3">
            <Logo className="size-8" />
            <span>BuildWeb Solutions — We Build Your Digital Future.</span>
          </div>
          <Link to="/login" className="underline-offset-4 hover:underline">
            Customer, staff and admin login
          </Link>
        </div>
      </footer>
    </div>
  );
}
