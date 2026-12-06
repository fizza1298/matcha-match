import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MapPin, MessageCircle, Star } from "lucide-react";
import Header from "@/components/Header";
import { mockMatchaPlaces } from "@/data/mockMatcha";
import hero from "@/assets/matcha_images/1.jpg";

const featured = [...mockMatchaPlaces].sort((a, b) => b.rating - a.rating).slice(0, 3);
const openGuide = () => window.dispatchEvent(new Event("openChatWidget"));

export default function AIFinder() {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("openChat") === "true") {
      openGuide();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  return (
    <div className="min-h-screen bg-[#f7f8ef] text-[#253b2d]">
      <Header />
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-7 sm:px-8 sm:pt-10">
        <section className="grid overflow-hidden rounded-[2rem] bg-[#dce9ce] lg:grid-cols-[1.05fr_1fr]">
          <div className="flex flex-col justify-center p-7 sm:p-12 lg:p-16">
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#365942]">
              <MapPin size={16} /> Sydney café guide
            </p>
            <h1 className="font-cute text-5xl font-semibold leading-[0.99] tracking-tight sm:text-7xl">
              Find your <span className="text-[#44744d]">matcha match.</span>
            </h1>
            <p className="mt-5 max-w-sm text-lg leading-relaxed text-[#3e5745]">
              Somewhere quiet to sip, a sweet treat with friends, or your next go-to latte. Find a spot that fits your mood.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/home" className="rounded-full bg-[#284b34] px-6 py-3 font-semibold text-white hover:bg-[#396245]">
                Explore cafés
              </Link>
              <button type="button" onClick={openGuide} className="inline-flex items-center gap-2 rounded-full border border-[#66866d] px-5 py-3 font-semibold hover:bg-white/40">
                <MessageCircle size={18} /> Ask the guide
              </button>
            </div>
          </div>
          <img src={hero} alt="A cup of matcha" className="h-64 w-full object-cover sm:h-80 lg:h-full lg:min-h-[28rem]" />
        </section>

        <section aria-labelledby="featured" className="mt-10 sm:mt-14">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="featured" className="font-cute text-3xl font-semibold sm:text-4xl">Top-rated spots</h2>
              <p className="mt-1 text-[#506757]">Sample cafés and ratings for the portfolio demo.</p>
            </div>
            <Link to="/map" className="inline-flex items-center gap-2 font-semibold text-[#365942] hover:underline">
              <MapPin size={18} /> View map
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            {featured.map((place) => (
              <Link key={place.id} to={`/home?q=${encodeURIComponent(place.name)}`} className="group overflow-hidden rounded-3xl border border-[#dce5d6] bg-white hover:border-[#729580]">
                <img src={place.image} alt="" loading="lazy" className="h-48 w-full object-cover" />
                <div className="flex items-start justify-between gap-2 p-5">
                  <div>
                    <h3 className="font-cute text-xl font-semibold group-hover:underline">{place.name}</h3>
                    <p className="mt-1 text-sm text-[#506757]">{place.tags[0]} · {place.priceRange}</p>
                  </div>
                  <span className="flex items-center gap-1 rounded-full bg-[#ecf2e4] px-2.5 py-1 text-sm font-semibold">
                    <Star className="size-3.5 fill-current" /> {place.rating.toFixed(1)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
