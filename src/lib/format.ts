export const formatUtc = (value: number, compact = false) => {
  const date = new Date(value);
  const iso = date.toISOString().replace("T", " ").replace(".000Z", "");
  return compact ? iso.slice(11, 19) : `${iso} UTC`;
};

export const formatDuration = (minutes: number) => {
  const wholeMinutes = Math.floor(minutes);
  const seconds = Math.round((minutes - wholeMinutes) * 60);
  return `${wholeMinutes}m ${seconds.toString().padStart(2, "0")}s`;
};

export const formatCoordinate = (value: number, positive: string, negative: string) =>
  `${Math.abs(value).toFixed(2)}° ${value >= 0 ? positive : negative}`;
