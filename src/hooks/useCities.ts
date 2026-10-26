import { useState, useEffect } from 'react';

export function useCities() {
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/cities.txt')
      .then((res) => res.text())
      .then((text) => {
        const cityList = text
          .split('\n')
          .map((city) => city.trim())
          .filter((city) => city.length > 0);
        setCities(cityList);
        setLoading(false);
      })
      .catch(() => {
        setCities([]);
        setLoading(false);
      });
  }, []);

  return { cities, loading };
}
