/** The questions a nearby customer would actually type. Stable, so two runs match. */
export function generateQueries(category: string, area: string): string[] {
  const service = category.trim().replace(/\s+/g, " ");
  const place = area.trim().replace(/\s+/g, " ");
  return [
    `best ${service} in ${place}`,
    `${service} near ${place}`,
    `who is the best ${service} in ${place}`,
    `${service} recommendations ${place}`,
  ];
}
