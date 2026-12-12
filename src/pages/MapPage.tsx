import MapView from "@/components/MapView";
import Header from "@/components/Header";

export default function MapPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-6">
        <h1 className="font-cute text-4xl font-semibold">Matcha Spots</h1>
        <p className="text-sm text-muted-foreground">
          Explore real Sydney cafés and sample listings.
        </p>
        <MapView />
      </div>
    </div>
  );
}
