module.exports = (d) =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  !isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
  