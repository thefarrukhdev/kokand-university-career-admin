export function getQuarterRange(year: number, quarter: 1 | 2 | 3 | 4): { start: string; end: string } {
  const startMonth = (quarter - 1) * 3 + 1;
  const endMonth = startMonth + 2;

  const pad = (n: number) => n.toString().padStart(2, "0");
  const lastDay = new Date(year, endMonth, 0).getDate();

  return {
    start: `${year}-${pad(startMonth)}-01`,
    end: `${year}-${pad(endMonth)}-${pad(lastDay)}`
  };
}
