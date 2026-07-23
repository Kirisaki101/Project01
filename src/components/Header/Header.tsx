import { useState } from "react";
import SearchIcon from "@/assets/search.svg";
import ShoppingBagIcon from "@/assets/shopping-bag.svg";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <header className="bg-surface-white px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-h1 text-primary">Products</h1>
        <div className="w-11 h-11 rounded-full bg-brand-primary-light flex items-center justify-center">
          <img src={ShoppingBagIcon} alt="Shopping Bag" className="w-6 h-6 text-brand-primary" />
        </div>
      </div>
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
    </header>
  );
}
