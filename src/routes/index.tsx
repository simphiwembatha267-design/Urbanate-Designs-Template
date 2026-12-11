import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ILoveMyBlunts — Durban Streetwear" },
      {
        name: "description",
        content:
          "Streetwear crafted with purpose in Durban. Heavyweight tracksuits, boxy tees, clean polos and headwear.",
      },
      { property: "og:title", content: "ILoveMyBlunts — Durban Streetwear" },
      {
        property: "og:description",
        content: "Streetwear crafted with purpose in Durban.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { catalog } = useStore();
  const heroImage = `${import.meta.env.BASE_URL}hero.webp`;
  const videoSource = `${import.meta.env.BASE_URL}video.mp4`;

  // New arrivals: Prioritizes newly added drops, items with "New" badge, or top of catalog
  const newArrivals = catalog.filter(
    (p) => p.badge === "New" || p.createdAt > 100 || p.createdAt >= 4,
  );
  const displayArrivals = newArrivals.length > 0 ? newArrivals : catalog.slice(0, 8);

  // Best sellers: items flagged as Best Seller or with high sales
  const bestSellers = catalog.filter((p) => p.badge === "Best Seller" || p.sold >= 150);
  const displayBestSellers = bestSellers.length > 0 ? bestSellers : catalog.slice(0, 8);

  return (
    <div className="space-y-16 pb-24 sm:space-y-24 sm:pb-32">
      {/* Hero section */}
      <section className="relative flex h-[100svh] min-h-[100svh] flex-col justify-end overflow-hidden bg-hero text-white">
        <img
          src={heroImage}
          alt="ILoveMyBlunts campaign hero"
          className="absolute inset-0 h-full w-full object-cover object-center"
          loading="eager"
          decoding="async"
        />
        <div className="absolute inset-0 hero-shade" />

        <div className="relative mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
          <div className="max-w-2xl">
            <p className="eyebrow text-white/70">
              Durban, South Africa · Autumn/Winter Drop
            </p>
            <p className="mt-3 text-sm text-white/90 sm:text-base">
              Heavyweight cotton, architectural silhouettes, zero compromise. Built for those who
              live with intention.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="gap-2">
                <Link to="/shop">
                  Shop Drop <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/20">
                <Link to="/collections">View Collections</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee ticker */}
      <div className="border-y border-border/60 bg-surface/40 py-3 backdrop-blur overflow-hidden">
        <div className="flex select-none gap-8 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground animate-marquee">
          <span>Nationwide Courier · R95 Flat Rate</span>
          <span>·</span>
          <span>Free delivery over R1,500</span>
          <span>·</span>
          <span>Durban Atelier Design</span>
          <span>·</span>
          <span>Limited numbered runs</span>
          <span>·</span>
          <span>Nationwide Courier · R95 Flat Rate</span>
          <span>·</span>
          <span>Free delivery over R1,500</span>
          <span>·</span>
          <span>Durban Atelier Design</span>
          <span>·</span>
          <span>Limited numbered runs</span>
        </div>
      </div>

      {/* New Arrivals — Sideways Sliding Carousel */}
      <Section eyebrow="Just landed" title="New arrivals" href="/shop" linkLabel="View all drops">
        <Carousel opts={{ align: "start", dragFree: true }} className="w-full">
          <div className="relative">
            <CarouselContent className="-ml-3 md:-ml-4">
              {displayArrivals.map((product) => (
                <CarouselItem
                  key={product.id}
                  className="basis-[70%] pl-3 sm:basis-[42%] md:basis-1/3 md:pl-4 lg:basis-1/4"
                >
                  <ProductCard product={product} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <div className="hidden md:flex items-center justify-end gap-2 pt-4">
              <CarouselPrevious className="static translate-y-0 h-9 w-9 border-border bg-surface/80 backdrop-blur" />
              <CarouselNext className="static translate-y-0 h-9 w-9 border-border bg-surface/80 backdrop-blur" />
            </div>
          </div>
        </Carousel>
      </Section>

      {/* Video Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="h-[460px] w-full object-cover sm:h-[540px] lg:h-[620px]"
          >
            <source src={videoSource} type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10 lg:p-16">
            <div className="max-w-xl">
              <p className="eyebrow text-primary">Motion · Vision</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                ILoveMyBlunts
              </h2>
              <p className="mt-3 text-sm text-neutral-300 sm:text-base">
                Crafted for those who move with intention. Designed in Durban, worn everywhere.
              </p>
              <div className="mt-6 flex items-center gap-3">
                <Button asChild size="lg" className="gap-2">
                  <Link to="/collections">
                    Explore collections <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <Section eyebrow="Browse by silhouette" title="The Wardrobe" href="/shop" linkLabel="Full catalog">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Tracksuits", count: "4 styles", href: "/shop?category=Tracksuits" },
            { title: "Tees", count: "3 styles", href: "/shop?category=Tees" },
            { title: "Polos", count: "1 style", href: "/shop?category=Polos" },
            { title: "Headwear", count: "2 styles", href: "/shop?category=Headwear" },
          ].map((cat) => (
            <Link
              key={cat.title}
              to={cat.href}
              className="group relative flex min-h-[160px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-all hover:border-primary/50 hover:bg-surface/80"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Drop
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {cat.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">{cat.count}</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* Best Sellers — Sideways Sliding Carousel */}
      <Section eyebrow="Proven essentials" title="Best sellers" href="/shop" linkLabel="View all">
        <Carousel opts={{ align: "start", dragFree: true }} className="w-full">
          <div className="relative">
            <CarouselContent className="-ml-3 md:-ml-4">
              {displayBestSellers.map((product) => (
                <CarouselItem
                  key={product.id}
                  className="basis-[70%] pl-3 sm:basis-[42%] md:basis-1/3 md:pl-4 lg:basis-1/4"
                >
                  <ProductCard product={product} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <div className="hidden md:flex items-center justify-end gap-2 pt-4">
              <CarouselPrevious className="static translate-y-0 h-9 w-9 border-border bg-surface/80 backdrop-blur" />
              <CarouselNext className="static translate-y-0 h-9 w-9 border-border bg-surface/80 backdrop-blur" />
            </div>
          </div>
        </Carousel>
      </Section>

      {/* Studio Callout */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-8 sm:p-12 lg:p-16">
          <div className="max-w-2xl space-y-4">
            <p className="eyebrow text-primary">Made in Durban</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Streetwear built for presence.
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Every drop is cut from premium heavyweight cotton, constructed with reinforced seams,
              and produced in limited runs. No mass repeats.
            </p>
            <div className="pt-2">
              <Button asChild size="lg">
                <Link to="/about">Our Philosophy</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Section({
  eyebrow,
  title,
  href,
  linkLabel,
  children,
}: {
  eyebrow: string;
  title: string;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Reveal>
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-border/60 pb-4">
          <div>
            <p className="eyebrow text-primary">{eyebrow}</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
          </div>
          <Link
            to={href}
            className="group hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
          >
            {linkLabel} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </Reveal>
      {children}
    </section>
  );
}
