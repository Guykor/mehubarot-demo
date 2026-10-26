import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, X } from "lucide-react";

interface CityHeatMapProps {
  users: { city?: string }[];
  selectedCity?: string | null;
  onCitySelect?: (city: string | null) => void;
}

export function CityHeatMap({ users, selectedCity, onCitySelect }: CityHeatMapProps) {
  const cityDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    users.forEach((user) => {
      if (user.city) {
        counts[user.city] = (counts[user.city] || 0) + 1;
      }
    });
    
    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1]);
    
    const maxCount = sorted.length > 0 ? sorted[0][1] : 0;
    
    return sorted.map(([city, count]) => ({
      city,
      count,
      percentage: maxCount > 0 ? (count / maxCount) * 100 : 0,
    }));
  }, [users]);

  if (cityDistribution.length === 0) {
    return null;
  }

  const getHeatColor = (percentage: number, isSelected: boolean) => {
    if (isSelected) return "bg-primary ring-2 ring-primary-foreground ring-offset-2 ring-offset-background";
    if (percentage >= 80) return "bg-primary";
    if (percentage >= 60) return "bg-primary/80";
    if (percentage >= 40) return "bg-primary/60";
    if (percentage >= 20) return "bg-primary/40";
    return "bg-primary/20";
  };

  const handleCityClick = (city: string) => {
    if (onCitySelect) {
      onCitySelect(selectedCity === city ? null : city);
    }
  };

  return (
    <Card className="shadow-soft animate-fade-in">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            התפלגות לפי עיר
          </CardTitle>
          {selectedCity && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onCitySelect?.(null)}
              className="h-7 text-xs"
            >
              <X className="h-3 w-3 ml-1" />
              נקה סינון
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {cityDistribution.map(({ city, count, percentage }) => {
            const isSelected = selectedCity === city;
            return (
              <button
                key={city}
                onClick={() => handleCityClick(city)}
                className={`relative rounded-lg p-3 ${getHeatColor(percentage, isSelected)} transition-all hover:scale-105 cursor-pointer text-right`}
              >
                <div className="text-primary-foreground">
                  <p className="font-medium text-sm truncate">{city}</p>
                  <p className="text-xs opacity-90">{count} משתתפים</p>
                </div>
              </button>
            );
          })}
        </div>
        
        {/* Legend */}
        <div className="flex items-center justify-center gap-2 mt-4 text-xs text-muted-foreground">
          <span>פחות</span>
          <div className="flex gap-1">
            <div className="w-4 h-4 rounded bg-primary/20" />
            <div className="w-4 h-4 rounded bg-primary/40" />
            <div className="w-4 h-4 rounded bg-primary/60" />
            <div className="w-4 h-4 rounded bg-primary/80" />
            <div className="w-4 h-4 rounded bg-primary" />
          </div>
          <span>יותר</span>
        </div>
      </CardContent>
    </Card>
  );
}
