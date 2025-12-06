import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SearchHeroProps {
  onSearch: (query: string) => void;
}

const SearchHero = ({ onSearch }: SearchHeroProps) => {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-16 md:py-24 space-y-6">
      <div className="text-center space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight bg-gradient-primary bg-clip-text text-transparent">
          ShadowStock
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl">
          Discover unlimited free images. Search. Download. Create.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200"
      >
        <div className="relative glass rounded-2xl p-2 shadow-glow">
          <Input
            type="text"
            placeholder="Search for anything..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-14 pl-6 pr-14 text-lg bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/60"
          />
          <Button
            type="submit"
            size="icon"
            className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-xl bg-gradient-primary hover:opacity-90 transition-opacity"
          >
            <Search className="h-5 w-5" />
          </Button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2 justify-center animate-in fade-in duration-700 delay-300">
        {["Nature", "Technology", "Architecture", "Abstract", "Animals"].map(
          (suggestion) => (
            <Button
              key={suggestion}
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery(suggestion);
                onSearch(suggestion);
              }}
              className="glass border-border/50 hover:border-primary/50 hover:bg-secondary/20 transition-all duration-300"
            >
              {suggestion}
            </Button>
          )
        )}
      </div>
    </div>
  );
};

export default SearchHero;
