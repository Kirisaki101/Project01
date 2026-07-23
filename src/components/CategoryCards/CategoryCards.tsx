import { useState } from "react";

const categories = [
  { id: "fruits", name: "Fruits", icon: "🍒" },
  { id: "seafood", name: "Seafood", icon: "🦀" },
  { id: "meat", name: "Meat", icon: "🥩" },
  { id: "bakery", name: "Bakery", icon: "🍞" },
  { id: "nuts", name: "Nuts", icon: "🥜" },
];

export default function CategoryCards() {
  const [activeCategory, setActiveCategory] = useState("fruits");

  return (
    <div className="px-4 py-4">
      <h2 className="font-h2 text-primary mb-4">Categories</h2>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => setActiveCategory(category.id)}
            className={`flex flex-col items-center gap-2 px-5 py-4 bg-surface-white rounded-xl min-w-[96px] transition-all duration-200 ${
              activeCategory === category.id
                ? "ring-2 ring-brand-primary"
                : ""
            }`}
          >
            <div className={`w-14 h-14 rounded-full flex items-center justify-center text-3xl ${
              category.id === "fruits" ? "bg-red-50" :
              category.id === "seafood" ? "bg-orange-50" :
              category.id === "meat" ? "bg-red-50" :
              category.id === "bakery" ? "bg-yellow-50" :
              "bg-green-50"
            }`}>
              {category.icon}
            </div>
            <span className="font-caption text-primary">{category.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
