import BottomNav from "@/components/BottomNav/BottomNav";

export default function Special() {
  return (
    <div className="min-h-screen bg-surface-default flex flex-col">
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-h1 text-primary mb-4">Special Offers</h1>
          <p className="font-body text-secondary">Check back for exclusive deals!</p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
