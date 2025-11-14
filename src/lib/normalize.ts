// Utility to normalize teacher names based on a provided dictionary
// - If a name exists in the dictionary aliases, return the canonical key in CAPITAL LETTERS
// - Otherwise, return the original trimmed name with basic normalization (single spaces)

export type TeacherAliases = Record<string, string[]>;

const RAW_ALIASES: TeacherAliases = {
  ABENI: ["ABENI","Abeni","abeni","Dr abeni","Dr. abeni","dr abeni","dr. abeni","Dr Abeni","Dr. Abeni","Abeni,","AbenI"],
  JOHN: ["John","john","Dr John","Dr. John","dr john","dr. john","Jhon","jhon","Johni","johni","Jo","jo","Joo","joo","Dr Jo","Dr. Jo","dr jo","James","james","Johni","johni"],
  ADDISU: ["ADDISU","Addisu","addisu","Dr Addisu","Dr. Addisu","dr addisu","dr. addisu","Dr Addis","Dr. Addis","Adissu","Adisu","dr adisu","Dr. Adisu","Dr. Adissu"],
  ANTENEH: ["ANTENEH","Anteneh","anteneh","Antene","antene","Dr anteneh","Dr. anteneh","dr anteneh","Dr. Anteneh","Dr. Antene","dr.antene","Dr.antene","dr.anteneh"],
  ABDI: ["Abdi","abdi"],
  ABEL: ["Abel","abel","Dr Abel","dr abel","Dr. Abel","dr.abel"],
  ABRAHAM: ["Abraham","abraham","Dr Abraham","Dr. Abraham","dr.abraham","Dr Abreham","Dr. Abreham","Mr Abreham","mr Abreham","Mr. Abreham","Dr Abrhm","Dr. Abrhm","dr abrhm","Abrhm","ABRHM","abrhm"],
  ABU: ["Abu","abu"],
  ANONYMOUS: ["Anonymous","anonymous","Someone","someone"],
  CAM: ["Cam","cam"],
  DR_TEDROS: ["Dr.Tedros","Dr Tedros","dr tedros","Dr.Tedros,","Dr Tedros and Dr Adisu"],
  FIRAYAD: ["FIRAYAD","Firayad","firayad","Frayad","Friyad","Mr. Firayad","Mr Firayad","Mr. Firayad","mr firayad"],
  "GASH TESHE": ["Gash teshe","Gash Teshe","gash teshe"],
  GETAHUN: ["Getahun","getahun","dr getahun","Dr. Getahun","Dr getahun","Gech","gech"],
  HIWOT: ["Hiwot","hiwot","Hiwi","hiwi"],
  HUSSEIN: ["Hussein","hussein","husen","Husen","hussen","Hussen","Mr Hussein","mr Hussein","mr. Hussein"],
  IBSA: ["Ibsa","ibsa","Mr. Ibsa","Mr Ibsa","mr ibsa"],
  JEMAL: ["Jemal","jemal","Mr jemal","Mr Jemal","mr jemal"],
  KAL: ["Kal","kal"],
  KALID: ["Kalid","kalid"],
  KUMA: ["Kuma","kuma","kuma l","Kuma L","Kumsa","kumsa","Mr kuma","Mr. kuma","mr kuma","mr kuma/chuma","mr kuma/chuma","mr kuma chuma","mr kuma chuma"],
  LIDS_G: ["Lids G","LIDS G","lids g"],
  MARKOS: ["Markos","markos"],
  MERGA: ["Merga","merga","Mr. Merga","Mr Merga","mr merga","Mr Merge","Mr. Merge","Merge","merge"],
  MOHAMED: ["Mohammed","Mohamed","mohamed","Mr Mohamed","mr mohamed","mohamed","Mohamed"],
  MONAS: ["Monas","monas"],
  MEKDEM: ["Mr Mekdem","Mr. Mekdem","mr mekdem"],
  WUBSHET: ["Mr wubshet","Mr. wubshet","Wubshet","wubshet","Webshet","webshet","wubesht","wubesh","Wubesh","wubesht","wubshet","WubShet","WUBSHET","wubeshet"],
  MULALEM: ["Mulalem","mulalem"],
  SALEEM: ["Saleem","saleem","Salim","salim","dr.saleem","dr saleem","Dr Saleem","dr.saleem","dr.saleem","dr saleem","Dr saleem","Dr. Saleem"],
  SHAMBEL: ["Shambel","shambel"],
  TADESE: ["Tadese","tadese"],
  TEFERA: ["Tefera","tefera","Tefe","tefe"],
  TEKA: ["Teka","teka","Mr. Teka","mr teka","mr. Teka","mr. Teka"],
  TAWAKKAL: ["Tawakkal","Tawakal","tawakal","Mr tawakal","Mr. tawakal","mr tawakal"],
  ANDUALEM: ["Andualem","andualem"],
  FIKRU: ["Fikru","fikru"],
  FIRA: ["Fira","fira"],
  KUMSA: ["Kumsa","kumsa"],
  MEZGABU: ["Mezgabu","mezgabu","Mazgabu","mazgabu","Misgabu","misgabu"],
  GETACHEW: ["Mr. Getachew","Mr Getachew","mr getachew","Getachew","getachew"],
  YOHANNES: ["Yohannes","yohannes"],
  EDGI: ["EdGi","edgi","EdGi"],
  ELHAM: ["Elham","elham"],
  GEBI: ["Gebi","gebi","Dr Gebi","Dr. Gebi","dr gebi"],
  TESAKA: ["Tesaka","tesaka","Dr Tesaka","Dr. Tesaka","dr tesaka"],
  ZELALEM: ["zelalem","Zelalem"],
  EXTERNAL: ["External","external","External examiner","external examiner"],
};

// Build a fast lookup from alias -> canonical
const aliasToCanonical = (() => {
  const map = new Map<string, string>();
  for (const [canonical, aliases] of Object.entries(RAW_ALIASES)) {
    const canon = canonical.trim().toUpperCase();
    for (const alias of aliases) {
      if (!alias) continue;
      const key = normalizeKey(alias);
      if (!map.has(key)) map.set(key, canon);
      else {
        // prefer existing but allow overwrite logically; no-op
      }
    }
  }
  return map;
})();

function normalizeKey(s: string): string {
  return String(s || '')
    .replace(/[.,]/g, ' ') // remove punctuation that often trails names
    .replace(/\s+&\s+/g, ' and ') // unify ampersand
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normalizeTeacher(input: string): string {
  const cleaned = normalizeKey(input);
  // Garbage/accidental labels -> treat as anonymous
  if (cleaned === 'tings' || cleaned === 'ehec virulence factor') {
    return 'ANONYMOUS';
  }
  const found = aliasToCanonical.get(cleaned);
  if (found) return found; // already in CAPITAL letters by design
  // If not found, return trimmed original with single spaces, and capitalize style: keep original casing? requirement says use actual name
  const original = String(input || '').replace(/\s+/g, ' ').trim();
  return original.length ? original : 'ANONYMOUS';
}

export function normalizeTeacherForDisplay(input: string): string {
  // Always show canonical if present, else show original trimmed
  return normalizeTeacher(input);
}
