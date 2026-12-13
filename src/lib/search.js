// Profile search. Each word of the query must match: the start of a word in
// the profile's name, maker or aliases, or a whole descriptive keyword
// (dish shape, sculpted/uniform, low profile). Keywords need the whole word
// so a name search such as "cyl" doesn't list every cylindrical profile.

const words = (s) => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

export function matcher(query) {
  const terms = words(query);
  if (!terms.length) return () => true;
  return (p, dishLabel = p.dish) => {
    const fields = [p.id, p.name, p.maker, ...(p.aliases || [])];
    const names = words(fields.join(' '));
    // "sap" finds "SA-P", "gmkcyl" finds "GMK CYL"
    const squashed = fields.map((f) => words(f).join(''));
    const keys = new Set(
      words([p.dish, dishLabel, p.sculpted ? 'sculpted' : 'uniform', p.low ? 'low profile lp' : ''].join(' ')),
    );
    return terms.every((t) => keys.has(t) || names.some((w) => w.startsWith(t)) || squashed.some((f) => f.startsWith(t)));
  };
}
