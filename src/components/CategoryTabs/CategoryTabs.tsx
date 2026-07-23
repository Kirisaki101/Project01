import { useState } from "react";

const categories = [
  { id: "fruits", name: "Fruits" },
  { id: "vegies", name: "Vegies" },
  { id: "bakery", name: "Bakery" },
  { id: "seafood", name: "Seafood" },
  { id: "nuts", name: "Nuts" },
];

export default function CategoryTabs() {
  const [activeCategory, setActiveCategory] = useState("fruits");

  return (
    <div className="flex gap-2 overflow-x-auto px-4 pb-4 scrollbar-hide">
      {categories.map((category) => (
        <button
          key={category.id}
          onClick={() => setActiveCategory(category.id)}
          className={`px-5 py-2 rounded-full whitespace-nowrap transition-all duration-200 ${
            activeCategory === category.id
              ? "bg-brand-primary-light text-brand-primary font-body-bold"
              : "bg-surface-white text-primary font-body"
          }`}
        >
          {category.name}
        </button>
      ))}
    </div>
  );
}
