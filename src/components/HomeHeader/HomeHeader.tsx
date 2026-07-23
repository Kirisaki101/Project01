import { useState } from "react";
import SearchIcon from "@/assets/search.svg";
import BannerImage from "@/assets/banner-oranges-219b2c.png";

export default function HomeHeader() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <header className="bg-surface-white">
      <div className="px-4 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-h1 text-primary">Hey, Kev!</h1>
        </div>
        <div className="w-10 h-10 rounded-full bg-brand-primary-light flex items-center justify-center">
          <span className="font-body-bold text-brand-primary">K</span>
        </div>
      </div>
      <div className="px-4 pb-4">
        <div className="relative">
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-3 pl-12 bg-surface-dark rounded-full font-body text-primary placeholder-secondary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 transition-all"
          />
          <img src={SearchIcon} alt="Search" className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-secondary" />
        </div>
      </div>
      <div className="px-4 pb-4">
        <div className="relative rounded-xl overflow-hidden h-48">
          <img src={BannerImage} alt="Banner" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent flex flex-col justify-end p-4">
            <h2 className="font-h2 text-invert mb-2">Everyday Low Price</h2>
            <button className="self-start px-6 py-2 bg-brand-primary text-invert font-body-bold rounded-full">
              Get 20% off
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
