// "09:00" -> "9:00 AM"
export function to12h(hhmm: string) {
    const [h, m] = hhmm.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
  }
  
  // 30-minute steps from 6:00 to 22:00, as "HH:MM"
  export function timeOptions(fromHour = 6, toHour = 22) {
    const out: string[] = [];
    for (let h = fromHour; h <= toHour; h++) {
      for (const m of [0, 30]) {
        if (h === toHour && m === 30) continue;
        out.push(`${String(h).padStart(2, "0")}:${m === 0 ? "00" : "30"}`);
      }
    }
    return out;
  }
  
  // 90 -> "1 hr 30 min"
  export function durationLabel(min: number) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return [h ? `${h} hr` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
  }