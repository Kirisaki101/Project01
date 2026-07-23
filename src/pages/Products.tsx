import Header from "@/components/Header/Header";
import CategoryTabs from "@/components/CategoryTabs/CategoryTabs";
import ProductGrid from "@/components/ProductGrid/ProductGrid";
import BottomNav from "@/components/BottomNav/BottomNav";

export default function Products() {
  return (
    <div className="min-h-screen bg-surface-default">
      <Header />
      <CategoryTabs />
      <ProductGrid />
      <BottomNav />
    </div>
  );
}
