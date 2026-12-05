const DANCE_CLASS = /\b(?:dance|dancing|ballet|salsa|bachata|lindy hop|swing|tango|kizomba|two[- ]step|ballroom|hip[- ]hop dance)\s+(?:class(?:es)?|lessons?|workshops?|instruction)\b|\b(?:class(?:es)?|lessons?|workshops?|instruction)\s+(?:in|for)\s+(?:dance|dancing|ballet|salsa|bachata|lindy hop|swing|tango|ballroom)\b/i;
const COMEDY_SHOW = /\b(?:comedy|comedian|stand[- ]?up|improv)\b/i;
const COMEDY_DETAILS = /\b(?:comedy (?:and spoken[- ]word )?(?:show|night|event|showcase|set|special)|stand[- ]?up (?:comedy|show|comedian)|improv comedy)\b/i;
const NON_PUBLIC = /\b(?:private (?:event|party|class|lessons?|show)|closed for|cancelled|canceled|postponed)\b/i;

export function isNonPublicShow(title: string): boolean {
  return NON_PUBLIC.test(title);
}

export function getPublicShowFormat(title: string, description = ""): "Dance class" | "Comedy" | undefined {
  if (isNonPublicShow(title)) return undefined;
  if (DANCE_CLASS.test(title)) return "Dance class";
  if (COMEDY_SHOW.test(title) || COMEDY_DETAILS.test(description)) return "Comedy";
  return undefined;
}
