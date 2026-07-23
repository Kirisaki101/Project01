import Header from "@/components/HomeHeader/HomeHeader";
import CategoryCards from "@/components/CategoryCards/CategoryCards";
import PopularProducts from "@/components/PopularProducts/PopularProducts";
import BottomNav from "@/components/BottomNav/BottomNav";

export default function Home() {
  return (
    <div className="min-h-screen bg-surface-default">
      <Header />
      <CategoryCards />
      <PopularProducts />
      <BottomNav />
    </div>
  );
}
